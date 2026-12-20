import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { hydrate } from '../src/resources.js'
import { Timeline } from '../src/timeline.js'
import { dist, clearPath, returnSteps } from '../src/island.js'
import { expenditure, energyBalance, plantKcal } from '../src/nutrition.js'
import { residual } from '../src/reserves.js'
import {
  fieldRates,
  footCost,
  patchChoice,
  tripRate,
  revisit,
  strikeChance,
  wolfStride,
} from '../src/access.js'
const island = (connections = 'spatial') =>
  create(731, 12, {
    connections,
    cycle: 'full',
    adaptation: 'regional',
    demography: true,
    climate: true,
    specialize: true,
    innovation: true,
  })

test('Paired islands preserve founders and resources. Historical presets stay opt-in', () => {
  const old = island('linked'),
    w = island()
  assert.equal(old.access, undefined)
  assert.deepEqual(w.tribes, old.tribes)
  assert.deepEqual(w.animals, old.animals)
  assert.deepEqual(w.groves, old.groves)
  assert.equal(Timeline.restore(Timeline.fresh(w).snapshot()).origin.rules.connections, 'spatial')
  assert.equal(island('range').access.people, false)
  assert.equal(island('paths').access.packs, false)
  assert.deepEqual(fieldRates(w), {
    wolfKmDay: null,
    huntSuccess: null,
    wolfSuccess: null,
    patchMiss: null,
  })
})
test('Travel costs scale with actual kilometres and load. A long return can exhaust a small yield', () => {
  const w = island(),
    p = w.people[0],
    c = w.tribes[p.tribe]
  w.weather = 0
  p.body.mass = 60
  p.born = w.time - 23 * 8760
  p.load = 0
  assert.equal(footCost(w, p, 1 / w.region.km), 30)
  const walk = () => expenditure(w, p, 1 / w.region.km, 1) - expenditure(w, p, 0, 1)
  assert.equal(walk(), 30)
  p.load = 8
  assert.ok(walk() > 30)
  const far = w.groves.find((g) => returnSteps(g, c) > 40 && Number.isFinite(returnSteps(g, c)))
  assert.ok(tripRate(w, p, c, c, 1200, 2) > tripRate(w, p, c, far, 1200, 2))
  assert.equal(tripRate(w, p, c, far, 25, 2), 0)
})
test('A remembered patch can be empty, expire, or be replaced without a remote update', () => {
  const w = island(),
    p = w.people[0],
    c = w.tribes[p.tribe]
  const g = w.groves.find((g) => dist(g, c) > 2 && dist(g, c) < 10 && clearPath(c, g))
  Object.assign(p, { x: c.x, z: c.z })
  g.amount = 5
  const choose = (r) => patchChoice(w, p, c, [g], r, plantKcal)
  assert.equal(choose(12), g)
  g.amount = 0
  w.time++
  const note = choose(1)
  assert.equal(note.available, 5)
  assert.notEqual(note, g)
  assert.equal(note.harvest, undefined)
  p.recall = note.uid
  assert.equal(choose(12), null)
  assert.equal(w.access.patchVisits, 1)
  assert.equal(w.access.misses, 1)
  g.amount = 5
  choose(12)
  w.time += 100
  assert.equal(choose(1), null)
})
test('An expired kill leaves no free meal. A pack travels to the last observed position', () => {
  const w = island(),
    a = w.animals.find((b) => b.kind === 7),
    r = w.ranges.packs[a.pack]
  const goal = w.groves.find((g) => dist(a, g) > 6 && dist(a, g) < 16 && clearPath(a, g))
  r.kill = { x: goal.x, z: goal.z, expires: w.time + 2 }
  const before = dist(a, goal)
  assert.ok(revisit(w, a, true, () => null))
  assert.ok(dist(a, goal) < before)
  assert.ok(before - dist(a, goal) <= wolfStride(w, a) + 1e-8)
  assert.equal(w.links.wolves.eaten, 0)
  w.time += 2
  assert.equal(
    revisit(w, a, true, () => null),
    false,
  )
  assert.equal(r.kill, undefined)
  assert.equal(strikeChance(1), 0.13)
  assert.equal(strikeChance(4), strikeChance(20))
})
test('A resumed spatial world preserves food, travel, hunt counters and personal memories', () => {
  const w = island()
  for (let i = 0; i < 80; i++) tick(w)
  const copy = hydrate(JSON.parse(JSON.stringify(w)))
  for (let i = 0; i < 80; i++) {
    tick(w)
    tick(copy)
  }
  assert.ok(w.access.walkHours > 0 && w.access.pathKm > 0)
  assert.deepEqual(w.access, copy.access)
  assert.deepEqual(
    w.people.map((p) => p.places),
    copy.people.map((p) => p.places),
  )
  assert.deepEqual(w.packs, copy.packs)
  assert.equal(energyBalance(w), 0)
  assert.ok(Math.abs(residual(w)) < 0.1)
})
