import { metre } from '../src/sceneScale.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { dist, clearPath, land } from '../src/island.js'
import { choreograph, shelters } from '../src/staging.js'
import { forecast } from '../src/observation.js'
import { pose } from '../src/motion.js'
import { locomotion } from '../src/pursuit.js'

const layout = (c) => shelters(c, () => 1)
const island = (seed = 6648, foodWeb = false) =>
  create(seed, 12, {
    climate: true,
    audit: true,
    trace: true,
    demography: true,
    foodWeb,
    innovation: true,
    specialize: true,
  })

test('Opening boar hunt has a head start, pursuit, planted thrust and exact carcass location', () => {
  const w = island(),
    hunter = w.people[68],
    prey = w.animals.find((a) => a.uid === hunter.hunting)
  const before = JSON.stringify(w)
  const scene = choreograph(w, layout),
    f = forecast(w, layout)
  const h = scene.get(hunter.id),
    b = scene.wild.get(prey.uid)
  assert.ok(h.rush && b.rush && land(h.x, h.z) && land(b.x, b.z) && clearPath(h, b))
  assert.equal(h.quarry, prey)
  const runner = (t) => locomotion(h, f.poses.get(hunter.id), t)
  const animal = (t) => locomotion(b, f.get(prey), t)
  assert.ok(animal(0.39).run > 0.8)
  assert.equal(runner(0.39).run, 0)
  assert.ok(runner(0.54).run > 0.9 && animal(0.54).run > 0.9)
  assert.ok(dist(runner(0.5), animal(0.5)) > dist(runner(0.92), animal(0.92)))
  for (let i = 0; i <= 100; i++) {
    const t = i / 100,
      person = runner(t)
    assert.ok(dist(person, animal(t)) > 1.8 * metre)
    if (person.thrust > 0.7) assert.equal(person.run, 0)
  }
  assert.ok(runner(0.94).thrust > 0.99)
  assert.deepEqual(runner(0.5), runner(0.5))
  assert.equal(JSON.stringify(w), before)
  tick(w)
  const carcass = w.carcasses.find((c) => c.source === prey.uid)
  assert.ok(carcass && dist(carcass, animal(1)) < 1e-8)
  assert.ok(dist(choreograph(w, layout).get(hunter.id), runner(1)) < 1e-8)
})

test('A missed hunt keeps the hare alive and running without a second thrust', () => {
  const w = island()
  tick(w)
  tick(w)
  const hunter = w.people[29],
    id = hunter.hunting
  assert.equal(choreograph(w, layout).get(hunter.id).rush, true)
  tick(w)
  const hare = w.animals.find((a) => a.uid === id),
    scene = choreograph(w, layout)
  assert.ok(hare.flee > w.time && !hare.dead)
  assert.equal(scene.get(hunter.id).rush, undefined)
  const from = scene.wild.get(id),
    end = forecast(w, layout).get(hare)
  assert.equal(from.mode, 'escape')
  assert.ok(locomotion(from, end, 0.3).run > 0.9)
  assert.equal(locomotion(from, end, 0.94).thrust, 0)
})

test('Pack members share a moving deer and do not give chase on a stale target', () => {
  const w = island(732, 'seasonal')
  tick(w)
  const scene = choreograph(w, layout),
    deer = w.animals.find((a) => a.uid === 1304)
  for (const id of [1519, 1520, 1521]) {
    const wolf = scene.wild.get(id)
    assert.equal(wolf.other, deer)
    assert.equal(wolf.mode, 'chase')
  }
  assert.equal(scene.wild.get(deer.uid).mode, 'escape')
  const pack = [1519, 1520, 1521].map((id) => scene.wild.get(id))
  for (const [i, wolf] of pack.entries()) {
    assert.ok(land(wolf.x, wolf.z))
    for (const mate of pack.slice(i + 1)) assert.ok(dist(wolf, mate) >= 1.28 * metre)
  }
  const next = forecast(w, layout).poses.wild
  for (let step = 0; step <= 20; step++) {
    const runners = pack.map((p, i) => locomotion(p, next.get(1519 + i), step / 20))
    for (const [i, wolf] of runners.entries())
      for (const mate of runners.slice(i + 1)) assert.ok(dist(wolf, mate) > metre)
  }
  deer.evade = w.time + 4
  assert.equal(choreograph(w, layout).wild.get(1519)?.other, undefined)
})

test('A fleeing person and pursuing predator run, stop and never perform a spear strike', () => {
  const w = island()
  const p = w.people[1],
    wolf = w.animals.find((a) => a.kind === 7)
  p.action = 'flee'
  wolf.pursuit = { id: p.id, until: w.time + 2 }
  wolf.flee = 0
  const scene = choreograph(w, layout),
    actor = scene.get(p.id),
    predator = scene.wild.get(wolf.uid)
  assert.equal(actor.threat, wolf)
  assert.equal(predator.other, p)
  for (const from of [actor, predator]) {
    const end = { x: from.x + 3, z: from.z }
    const run = locomotion(from, end, 0.4)
    assert.ok(run.run > 0.9)
    assert.equal(run.thrust, 0)
    assert.equal(locomotion(from, end, 1).walk, 0)
    assert.equal(locomotion(from, from, 0.4).run, 0)
    assert.equal(locomotion(from, from, 0.4).walk, 0)
    assert.ok(Math.abs(run.facing - Math.PI / 2) < 1e-6)
  }
  const frame = locomotion(actor, { x: actor.x + 3, z: actor.z }, 0.4)
  const g = pose({ ...p, frame, strideSpeed: frame.walk }, w.time, 1, 0.7, false)
  assert.ok(g.run > 0.9 && g.fear > 0.8 && !g.task)
})

test('A trail without visible prey and a carrier never start a coordinated rush', () => {
  const w = island(),
    p = w.people[68]
  const uid = p.hunting
  p.hunting = null
  assert.equal(choreograph(w, layout).get(p.id).mode, undefined)
  p.hunting = uid
  p.load = 1
  assert.equal(choreograph(w, layout).get(p.id).mode, undefined)
})
