import { metre } from '../src/sceneScale.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { CollisionField, bodyBox, crosses, populate } from '../src/collisions.js'
import { create, tick } from '../src/world.js'
import { dist, height } from '../src/island.js'
import { choreograph, shelters } from '../src/staging.js'
import { forecast } from '../src/observation.js'
import { locomotion } from '../src/pursuit.js'

const animal = (kind, scale = 1) => ({
  type: 'animal',
  kind,
  profile: { scale },
  born: 0,
  maturity: 1,
  body: 1,
})

function traverse(field, actor, frames = 90) {
  const goal = { x: 3, z: 0 }
  let previous,
    rise = 0,
    offset = 0
  for (let i = 0; i <= frames; i++) {
    const x = -3 + (6 * i) / frames
    const box = bodyBox({ time: 100 }, actor, [x, 0, 1, { run: 1, facing: Math.PI / 2 }])
    box.goal = goal
    const actual = field.solve([box], i ? 1 / frames : -1).get(actor)
    assert.ok(field.walkable(actual.x, actual.z))
    for (const prop of field.terrain.entries) {
      if (!previous || (prop.step && prop.h <= actual.stepHeight)) continue
      assert.ok(!crosses(previous, actual.x, actual.z, prop), 'cut through an obstacle')
    }
    rise = Math.max(rise, field.rise(actual))
    offset = Math.max(offset, Math.abs(actual.z))
    previous = actual
  }
  assert.ok(Math.hypot(previous.x - goal.x, previous.z - goal.z) < 0.1, 'missed destination')
  return { rise, offset }
}

test('Step height depends on species and size. Larger rocks remain solid', () => {
  const rock = (k, kind, scale) => {
    const field = new CollisionField(() => true)
    field.addRock({ x: 0, z: 0, k })
    return traverse(field, animal(kind, scale))
  }
  for (const kind of [7, 4]) {
    const small = rock(0.58, kind)
    assert.equal(small.offset, 0)
    assert.ok(small.rise > 0.39 * metre && small.rise < 0.41 * metre)
    assert.ok(rock(1.1, kind).offset > metre)
  }
  assert.ok(rock(0.58, 7, 0.5).offset > 0.5 * metre)
  assert.ok(rock(0.82, 7).offset > 0.9 * metre)
  assert.equal(rock(0.82, 4).offset, 0)
})

test('A runner takes the open side around a trunk and impassable ground at different frame rates', () => {
  for (const frames of [30, 180]) {
    const field = new CollisionField((x, z) => Math.abs(x) > 0.4 || z > 1.3)
    field.add({ x: 0, z: 0.7 }, 0.15, 0.35, 3, true)
    assert.ok(traverse(field, animal(7), frames).offset > 1.3)
  }
})

test('Changing direction in a narrow gap does not inflate the footprint', () => {
  const field = new CollisionField(() => true)
  for (const z of [-0.5, 0.5]) field.add({ x: 0, z }, 1, 0.14, 3, true)
  const wolf = animal(7)
  for (let i = 0; i < 80; i++) {
    const box = bodyBox({ time: 100 }, wolf, [0, 0, 0, { facing: i / 10 }])
    const result = field.solve([box], 0.01).get(wolf)
    assert.deepEqual([result.x, result.z], [0, 0])
  }
  assert.equal(traverse(field, wolf).offset, 0)
})

test('A continuous chase has no artificial idle interval at hourly boundaries', () => {
  for (const mode of ['chase', 'escape']) {
    const start = { x: 0, z: 0, mode }
    const end = { x: 2, z: 0, mode }
    for (const t of [0.01, 0.5, 0.99]) {
      const pose = locomotion(start, end, t)
      assert.equal(pose.x, 2 * t)
      assert.equal(pose.run, 1)
    }
  }
})

test('Wolves guide: the wolf closes the gap through the grove and the ibex gets away', () => {
  const w = create(731, 12, {
    audit: true,
    trace: true,
    cooperation: true,
    exchange: true,
    alliances: true,
    cycle: 'full',
    calibration: 'combined',
    nutrition: true,
    foodWeb: 'seasonal',
    demography: true,
    specialize: true,
    innovation: true,
    climate: true,
  })
  while (w.time < 158) tick(w)
  const wolf = w.animals.find((a) => a.uid === 1518)
  const layout = (c) => shelters(c, height)
  const prey = choreograph(w, layout).wild.get(wolf.uid).other
  assert.equal(prey.kind, 4)
  // The decorative props along the guide approach, in addition to the
  // live grove. The guide can still show a result if both actors stall.
  const field = new CollisionField()
  field.addRock({ x: 54.11, z: 46.43, k: 0.43 })
  field.addRock({ x: 56.26, z: 47.14, k: 0.14 })
  field.add({ x: 58.34, z: 51.02 }, 0.14, 0.14, 1.28, true)
  const gaps = []
  while (w.time < 162) {
    const scene = choreograph(w, layout)
    const tracks = forecast(w, layout)
    populate(field, w, layout, new Set())
    for (let frame = 0; frame < 30; frame++) {
      const pair = [wolf, prey].map((a) => {
        const from = scene.wild.get(a.uid) || a
        const goal = tracks.poses.wild.get(a.uid) || tracks.get(a) || a
        const pose = locomotion(from, goal, frame / 30)
        const box = bodyBox(w, a, [pose.x, pose.z, pose.walk, pose])
        box.goal = goal
        return box
      })
      const resolved = field.solve(pair, 1 / 30)
      gaps.push(dist(resolved.get(wolf), resolved.get(prey)))
    }
    tick(w)
  }
  assert.ok(gaps[0] > 5)
  assert.ok(gaps[29] < 3.5)
  assert.ok(gaps[59] < 1.5)
  assert.ok(gaps.at(-1) > 3)
})
