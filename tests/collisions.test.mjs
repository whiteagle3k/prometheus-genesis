import { metre } from '../src/sceneScale.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { CollisionField, crosses, bodyBox, populate } from '../src/collisions.js'
import { create, tick } from '../src/world.js'
import { shelters, choreograph, between, settleAtBed } from '../src/staging.js'
import { height } from '../src/island.js'

const box = (owner, x, z, rx = 0.3, rz = rx) => ({ owner, x, z, rx, rz })
const metricBox = (owner, x, z, rx = 0.3, rz = rx) =>
  box(owner, x * metre, z * metre, rx * metre, rz * metre)
const open = () => new CollisionField(() => true)
const overlap = (a, b) =>
  Math.abs(a.x - b.x) < a.rx + b.rx - 1e-7 && Math.abs(a.z - b.z) < a.rz + b.rz - 1e-7

test('Sweeps catch high-speed tunneling, opposite motion and parallel slabs', () => {
  const wall = box('wall', 0, 0, 0.01, 2)
  assert.ok(crosses(box('runner', -6, 0), 6, 0, wall))
  assert.ok(!crosses(box('runner', -6, 2.3), 6, 2.3, wall))
  assert.ok(crosses(box(1, -2, 0), 2, 0, { ...box(2, -2, 0), fromX: 2, fromZ: 0 }))
  const field = open()
  field.add(wall, wall.rx, wall.rz, 1, true)
  const start = box('runner', -6, 0)
  field.solve([start], -1)
  const end = field.solve([box('runner', 6, 0)], 0.8).get('runner')
  assert.ok(!crosses(start, end.x, end.z, wall))
  assert.ok(!overlap(end, wall))
})

test('Two moving bodies pass without switching places through each other', () => {
  const f = open()
  for (let i = -30; i <= 30; i++) {
    const old = f.prior
    const next = f.solve([box('a', i / 10, 0), box('b', -i / 10, 0)], 0.025)
    const a = next.get('a'),
      b = next.get('b')
    assert.ok(!overlap(a, b))
    if (i > -30)
      assert.ok(
        !crosses(old.get('a'), a.x, a.z, { ...b, fromX: old.get('b').x, fromZ: old.get('b').z }),
      )
  }
  assert.ok(f.prior.get('a').x > 2 && f.prior.get('b').x < -2)
})

test('A crowd can start in one cell. A shelter only admits its own occupants', () => {
  const f = open(),
    hut = { x: 0, z: 0 }
  f.add(hut, 1.65, 1.65, 2)
  const guests = Array.from({ length: 28 }, (_, id) => box(id, 0, 0))
  guests[0].door = hut
  const result = [...f.solve(guests, -1).values()]
  assert.equal(result[0].x, 0)
  for (const [i, p] of result.entries()) {
    assert.ok(!p.blocked)
    if (i) assert.ok(!overlap(p, f.objects.entries[0]))
    assert.ok(!result.slice(i + 1).some((q) => overlap(p, q)))
  }
  const jump = f.solve([box(1, 18, 7)], -1).get(1)
  assert.deepEqual([jump.x, jump.z], [18, 7])
})

test('Whole-island frames respect props, rocks, trees and animals without mutating replay', () => {
  const w = create(6648, 12, { magic: true, nutrition: true })
  const field = new CollisionField()
  const layout = (c) => shelters(c, height)
  const tree = { x: 2, z: 5 }
  field.add(tree, 0.25, 0.25, 3, true)
  field.add({ x: -6, z: -1 }, 1.24, 1, 1, true)
  for (let frame = 0; frame < 6; frame++) {
    const before = JSON.stringify(w)
    const poses = choreograph(w, layout)
    populate(field, w, layout, new Set())
    const actors = w.people
      .filter((p) => !p.died)
      .map((p) => {
        const a = poses.get(p.id)
        return bodyBox(w, p, [a.x, a.z, 0, { ...between(a, a, 0), door: a.hut }])
      })
    for (const a of w.animals)
      if (!a.dead) actors.push(bodyBox(w, a, [a.x, a.z, 0, { facing: a.angle }]))
    const result = [...field.solve(actors, 1).values()]
    assert.equal(result.length, actors.length)
    for (const [i, b] of result.entries()) {
      assert.ok(!b.blocked && Number.isFinite(b.x + b.z + b.rx + b.rz))
      assert.ok(!result.slice(i + 1).some((t) => overlap(b, t)))
      assert.ok(!field.objects.entries.some((t) => t.owner !== b.door && overlap(b, t)))
      assert.ok(!field.terrain.entries.some((t) => overlap(b, t)))
    }
    assert.equal(JSON.stringify(w), before)
    tick(w)
  }
})

test('Elephants can spawn beyond the usual search radius in a crowded scene', () => {
  const field = open()
  const elephant = { kind: 9 }
  const obstacle = box('crowd', 0, 0, 13)
  field.add(obstacle, obstacle.rx, obstacle.rz, 3, true)
  const resolved = field.solve([box(elephant, 0, 0, 1.4, 2.4)], -1).get(elephant)
  assert.ok(!resolved.blocked && !overlap(resolved, obstacle))
})

test('A turning herd member waits for room instead of respawning a neighbour', () => {
  const f = open()
  const animal = angle => ({
    ...box('elk', 0, 0, angle ? 1 : .4, angle ? .4 : 1), angle, h: 1.5,
  })
  f.solve([animal(0), box('calf', .75, 0)], -1)
  for (let i = 0; i < 10; i++) {
    const next = f.solve([animal(1), box('calf', .75, 0)], 1 / 180)
    assert.equal(next.get('elk').angle, 0)
    assert.equal(next.get('calf').x, .75)
    assert.ok(!overlap(next.get('elk'), next.get('calf')))
  }
  assert.equal(f.solve([animal(1)], 1 / 180).get('elk').angle, 1)
})

test('A walker delayed in a doorway can finish exiting without a position jump', () => {
  const field = open(), hut = { x: 0, z: 0 }
  field.add(hut, 1.65 * metre, 1.65 * metre, 2 * metre)
  field.solve([{ ...metricBox('walker', 1.6, 0), door: hut }], -1)
  const next = field.solve([metricBox('walker', 1.61, 0)], .005).get('walker')
  assert.equal(next.x, 1.61 * metre)
  field.solve([metricBox('walker', 2, 0)], .1)
  assert.ok(field.solve([metricBox('walker', 1, 0)], .1).get('walker').x >= 1.95 * metre - 1e-8)
})

test('A delayed sleeper rounds the shelter, enters at the front and settles on the mat', () => {
  const field = open(), hut = { x: 0, z: 0, a: 0 }
  const bed = { x: 0, z: 0, asleep: true, hut }
  field.add(hut, 1.65 * metre, 1.65 * metre, 2 * metre)
  let prev = field.solve([metricBox('walker', 0, 5)], -1).get('walker')
  let entered = false, crouched = false, reclined = false
  for (let i = 0; i < 100; i++) {
    // The animation's requested position has already stopped moving.
    const frame = { ...between(bed, bed, 0), door: hut }
    const actor = { ...metricBox('walker', frame.x, frame.z), door: hut, goal: bed }
    const now = field.solve([actor], 1 / 30).get('walker')
    settleAtBed(now, prev, frame, 1 / 30)
    const step = Math.hypot(now.x - prev.x, now.z - prev.z)
    assert.ok(step <= (i ? 6 * metre : 22) / 30 + 1e-8)
    if (!now.door) {
      assert.ok(!crosses(prev, now.x, now.z, field.objects.entries[0]))
      assert.equal(frame.door, null)
    } else if (!entered) {
      assert.ok(prev.z <= -1.95 * metre + 1e-8 && Math.abs(prev.x) < 0.9 * metre)
      entered = true
    }
    if (Math.hypot(now.x, now.z) > 0.24 * metre) {
      assert.equal(frame.sleep, 0)
      assert.equal(frame.walk, 1)
      if (frame.duck > 0.5) crouched = true
    }
    if (frame.sleep > 0 && frame.sleep < 1) reclined = true
    if (prev.sleep === 1) assert.equal(step, 0)
    prev = now
  }
  assert.ok(entered && crouched && reclined)
  assert.equal(prev.sleep, 1)
  assert.ok(Math.hypot(prev.x, prev.z) <= 0.24 * metre)
})

test('Waking before reaching a mat never triggers a sleeping pose on the trail', () => {
  const hut = { x: 0, z: 0, a: 0 }, bed = { x: 0, z: 0, asleep: true, hut }
  const outdoor = { x: 0, z: -5 }
  const frame = { ...between(bed, outdoor, 0.05), door: hut }
  assert.ok(frame.sleep > 0.8)
  settleAtBed({ ...outdoor, door: hut }, { sleep: 0 }, frame, 0.05)
  assert.equal(frame.sleep, 0)
})

test('A woodpile hidden under a shelter does not block the mat or change stocks', () => {
  const field = open(), hut = { x: 0, z: 0, a: 0 }
  const wood = [{ x: -0.83 * metre, z: 0, available: 2 }, { x: 4, z: 0, available: 2 }]
  const world = { tribes: [{ x: 8, z: 0, size: 2 }], groves: [], wood, carcasses: [] }
  const before = structuredClone(world)
  populate(field, world, () => [hut], new Set([wood[0]]))
  assert.ok(field.open({ ...box('walker', 0, 0), door: hut }))
  assert.ok(!field.open(box('walker', 4 + 0.83 * metre, 0)))
  assert.deepEqual(world, before)
})

test('An hourly change of destination cannot move a walker several strides in one frame', () => {
  const field = open()
  field.solve([box('walker', 0, 0)], -1)
  const moved = field.solve([box('walker', 6, 0)], 1 / 180).get('walker')
  assert.ok(moved.x > 0 && moved.x < .13)
  assert.equal(field.solve([box('walker', 8, 0)], -1).get('walker').x, 8)
})

test('A newly appearing carcass displaces a bystander only to its nearest edge', () => {
  const field = open()
  field.solve([box('walker', .84, 0)], -1)
  field.add({x:0,z:0}, .56, 1.02, .85)
  const moved = field.solve([box('walker', .84, 0)], .005).get('walker')
  assert.ok(Math.abs(moved.x - .86) < 1e-8)
  assert.equal(moved.z, 0)
})

test('Displaced idle people and animals keep their footing when the crowd shifts', () => {
  for (const elapsed of [1 / 180, 1 / 216000]) {
    const field = open()
    const targets = Array.from({length: 12}, (_, id) => ({id, kind: id % 2 ? 7 : undefined}))
    const placed = field.solve(targets.map(p => box(p, 0, 0)), -1)
    // The central spot becomes free. A standing actor has no new route.
    const still = targets.filter(p => Math.hypot(placed.get(p).x, placed.get(p).z) > 0)
    for (let frame = 0; frame < 60; frame++) {
      const current = field.solve(still.map(p => box(p, 0, 0)), elapsed)
      for (const p of still) {
        assert.equal(current.get(p).x, placed.get(p).x)
        assert.equal(current.get(p).z, placed.get(p).z)
      }
    }
  }
})

test('A delayed butcher approaches an open edge and holds it between model ticks', () => {
  const field = open()
  const site = {x:0,z:0,kind:1}
  field.add(site,.56*metre,1.02*metre,.85*metre)
  const tree = {x:metre,z:-.5*metre}
  field.add(tree,.45*metre,1.3*metre,metre)
  const actor = {}
  let prev = field.solve([metricBox(actor,-.44,-2.47)],-1).get(actor)
  for (let i=0;i<100;i++) {
    const work = {...metricBox(actor,1.01,-.59), site, strideScale:metre}
    const now = field.solve([work],1/30).get(actor)
    assert.ok(Math.hypot(now.x-prev.x,now.z-prev.z) <= 4*metre/30 + 1e-8)
    assert.ok(!overlap(now,metricBox(site,0,0,.56,1.02)))
    assert.ok(!overlap(now,metricBox(tree,1,-.5,.45,1.3)))
    if (i>25) assert.deepEqual([now.x,now.z],[prev.x,prev.z])
    prev = now
  }
  assert.ok(Math.hypot(prev.x,prev.z)<1.5*metre)
  assert.deepEqual([prev.x,prev.z],[prev.stance.x,prev.stance.z])
})
