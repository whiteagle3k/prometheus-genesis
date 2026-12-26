import { metre } from '../src/sceneScale.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { activities, followJob, prepareJob, followResult } from '../src/storyline.js'
import { choreograph, shelters, between, sleeping, atBed, storeSite } from '../src/staging.js'
import { dist } from '../src/island.js'
import { pose } from '../src/motion.js'
import { nextSubject } from '../src/spotlight.js'

const world = () => create(731, 12, { climate: true, audit: true, trace: true, demography: true })
const layout = (c) => shelters(c, () => 1)
test('Expedition beds use the pitched hide and travelling camps leave no sleeping huts', () => {
  const w = world(), c = w.tribes[0]
  const hunters = w.people.filter(p => p.tribe === c.id && p.born < -18 * 1152).slice(0, 2)
  c.outpost = { x: c.x + 18, z: c.z, established: true, members: hunters.map(p => p.id) }
  const pitch = { x: c.outpost.x, z: c.z - 1, a: Math.PI }
  for (const [i, p] of hunters.entries()) {
    const bed = { x: c.outpost.x + (i ? 0.48 : -0.48), z: c.z }
    Object.assign(p, bed, { action: 'sleep', bed: c, expedition: { bed } })
  }
  const poses = choreograph(w, layout, () => pitch)
  for (const p of hunters) {
    const spot = poses.get(p.id)
    assert.ok(spot.asleep && spot.hut === pitch)
    assert.ok(Math.abs((spot.x - pitch.x) / metre - (p.x - c.outpost.x)) < 1e-6)
    assert.equal(spot.z, pitch.z)
    assert.equal(p.bed, c)
  }
  const p = hunters[0]
  p.z += 2
  assert.ok(!sleeping(p))
  c.relocation = { site: 2 }
  Object.assign(p, { x: c.x, z: c.z, expedition: null, bed: null, reason: 'Resting on the trail' })
  const rest = choreograph(w, layout).get(p.id)
  assert.ok(rest.asleep && !rest.hut && !rest.store)
})
test('Camera hands the exact boar over to its butcher and carrier, with no simulation changes', () => {
  const w = world(),
    control = world(),
    hunter = nextSubject(w, null)
  let job = followJob(w, hunter)
  const frames = []
  const prey = hunter.hunting
  assert.equal(w.animals.find((a) => a.uid === prey).kind, 1)
  for (let i = 8; i <= 16; i++) {
    const p = w.people[job.actor],
      spot = choreograph(w, layout).get(p.id)
    frames.push([w.time, p.name, job.stage, p.load])
    if (w.time === 9) assert.equal(w.carcasses.find((c) => c.source === prey).uid, job.carcass)
    if (w.time === 10) assert.equal(w.people[34].work.uid, job.carcass)
    if (w.time === 11) assert.equal(p.cargo, 'meat')
    if (w.time === 16) {
      assert.ok(spot.delivery)
      assert.ok(dist(spot, storeSite(w.tribes[p.tribe])) < 1.7)
    }
    prepareJob(w, job)
    tick(w)
    tick(control)
    job = followResult(w, job)
  }
  assert.equal(job, null)
  assert.deepEqual(frames, [
    [8, 'Ruta', 'hunt', 0],
    [9, 'Ruta', 'cut', 0],
    [10, 'Ruta', 'cut', 0],
    ...[11, 12, 13, 14, 15].map((t) => [t, 'Daam', 'carry', 7]),
    [16, 'Daam', 'done', 0],
  ])
  assert.deepEqual(w, control)
})
test('A missing target or a different carcass cannot manufacture a delivery', () => {
  const w = world(),
    hunter = nextSubject(w, null)
  const job = followJob(w, hunter)
  job.source = -1
  tick(w)
  assert.equal(followResult(w, job), null)
  const carrier = activities(w).delivery[0]
  const haul = followJob(w, carrier)
  carrier.load = 0
  carrier.action = 'flee'
  assert.equal(followResult(w, haul), null)
})
test('A journey to bed is distinct from sleeping, the entrance lies on the route in both directions', () => {
  const w = world(),
    p = w.people[29]
  while (w.time < 15) tick(w)
  assert.equal(p.action, 'sleep')
  assert.equal(sleeping(p), false)
  while (w.time < 19) tick(w)
  const origin = choreograph(w, layout).get(p.id)
  tick(w)
  assert.equal(sleeping(p), true)
  const bed = choreograph(w, layout).get(p.id)
  assert.ok(dist(bed, bed.hut) < 0.7)
  assert.ok(between(origin, bed, 0.53).duck > 0.9)
  assert.ok(between(origin, bed, 1).sleep > 0.99)
  for (const t of [0, 0.25, 0.5, 0.75, 1]) {
    const arrive = between(origin, bed, t),
      depart = between(bed, origin, 1 - t)
    assert.ok(dist(arrive, depart) < 0.001)
    assert.equal(arrive.sleep, depart.sleep)
  }
  while (w.time < 27) tick(w)
  const map = choreograph(w, layout),
    beds = new Set()
  for (const q of activities(w).camp) {
    const b = map.get(q.id)
    assert.ok(atBed(q) && b.asleep && b.hut)
    assert.ok(dist(b, b.hut) < 0.7)
    beds.add([q.tribe, b.x, b.z].join())
  }
  assert.ok(beds.size > 40)
  assert.equal(beds.size, activities(w).camp.length)
})
test('Carrying, setting down a load and thrusting a spear have distinct poses', () => {
  const p = { action: 'home', id: 29, load: 7, cargo: 'meat' }
  const walk = pose(p, 10, 1, 1, false)
  assert.ok(walk.handsFree && walk.left && walk.right)
  p.frame = { lower: 1 }
  assert.ok(pose(p, 10, 1, 0, false).bend > walk.bend)
  const hunter = world().people[29]
  hunter.frame = { thrust: 0 }
  const start = pose(hunter, 8, 1, 0, false)
  hunter.frame.thrust = 1
  const hit = pose(hunter, 8, 1, 0, false)
  assert.ok(hit.right > start.right + 1 && hit.spear > start.spear)
})
test('A carrier going straight to bed puts the load down before leaving the rack', () => {
  const w = world()
  while (w.time < 17) tick(w)
  const p = w.people.find((p) => p.name === 'Tara' && p.tribe === 4)
  const drop = choreograph(w, layout).get(p.id)
  assert.ok(drop.delivery)
  tick(w)
  const bed = choreograph(w, layout).get(p.id)
  assert.ok(bed.hut)
  assert.equal(dist(between(drop, bed, 0.5), drop), 0)
  assert.ok(between(drop, bed, 1).sleep > 0.99)
})
