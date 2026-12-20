import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, DAY, YEAR } from '../src/world.js'
import { browseIndex, graze, growBrowse, migrate, ripening, yieldOf, quarry } from '../src/foodWeb.js'
import { balance, chased } from '../src/wolves.js'
import { height, dist } from '../src/island.js'
import { Timeline } from '../src/timeline.js'
import { defaultSetup } from '../src/scenarios.js'

const world = (foodWeb = 'seasonal', setup = null) =>
  create(731, 12, {
    climate: true,
    demography: true,
    specialize: true,
    innovation: true,
    packs: true,
    foodWeb,
    setup,
  })
const deer = (w) => w.animals.find((a) => a.range)
const copy = (a) => JSON.parse(JSON.stringify(a))

test('Seasonal and resident herds begin on the same island. Only a subset migrates outside the tropics', () => {
  const w = world(),
    fixed = world('resident'),
    legacy = world(false)
  assert.ok(deer(w))
  assert.ok(w.animals.some((a) => a.kind === 0 && !a.range))
  assert.equal(deer(fixed), undefined)
  assert.deepEqual(
    w.animals.map(({ range, ...a }) => a),
    fixed.animals.map((a) => ({ ...a })),
  )
  assert.deepEqual(fixed.animals, legacy.animals)
  assert.equal(w.seed, fixed.seed)
  assert.equal(w.seed, legacy.seed)
  assert.ok(!legacy.foodWeb && !('browse' in legacy.groves[0]))
  assert.throws(() => world('invalid'), /Invalid food web/)
  assert.equal(deer(world('seasonal', { ...defaultSetup(), zone: 'tropics' })), undefined)
})

test('Ranges are reached on foot, interrupted by flight and revisited in autumn', () => {
  const w = world(),
    a = deer(w)
  const h = (p) => height(p.x, p.z)
  assert.ok(h(a.range.summer) > h(a.range.winter))
  w.time = DAY * 2
  a.flee = w.time + 2
  const before = copy(a)
  assert.equal(migrate(w, a), false)
  assert.equal(dist(a, before), 0)
  for (const [name, day] of [
    ['summer', 3],
    ['winter', 32],
  ]) {
    w.time = DAY * day
    for (let i = 0; i < 120 && a.rangeName !== name; i++, w.time++) {
      const p = { ...a }
      assert.ok(migrate(w, a))
      assert.ok(dist(p, a) <= a.pace * 0.8 + 1e-8)
    }
    assert.deepEqual(a.home, a.range[name])
    assert.ok(dist(a, a.home) <= 4)
    assert.equal(migrate(w, a), false)
  }
  assert.equal(w.foodWeb.trips, 2)
  assert.equal(w.foodWeb.arrivals, 2)
})

test('Calves follow a maternal range and have less edible mass than adults', () => {
  const w = world(),
    dam = w.animals.find((a) => a.range && a.sex),
    sire = w.animals.find((a) => a.range && !a.sex)
  dam.rangeName = 'summer'
  dam.home = { ...dam.range.summer }
  dam.pregnancy = { count: 1, due: w.time + 1, sire }
  tick(w)
  const calf = w.animals.find((a) => a.parents[0] === dam.uid)
  assert.deepEqual(calf.range, dam.range)
  assert.equal(calf.rangeName, 'summer')
  assert.ok(yieldOf(w, calf) < yieldOf(w, dam) * 0.25)
  assert.equal(migrate(w, calf), false)
  w.time += calf.maturity
  assert.equal(yieldOf(w, calf), 48 * calf.body)
})

test('Foliage is finite, seasonal, inaccessible at a distance and separate from delivered food', () => {
  const w = world(),
    a = deer(w),
    g = w.groves[0],
    stock = g.amount
  assert.equal(browseIndex(w), 0.5)
  assert.equal(graze(w, { ...a, x: g.x + 9, z: g.z }, [g]), 0)
  Object.assign(a, { x: g.x, z: g.z })
  g.browse = 0.25
  assert.equal(graze(w, a, [g]), 0.25)
  assert.equal(graze(w, a, [g]), 0)
  assert.equal(g.amount, stock)
  w.time = (YEAR * 3) / 4
  growBrowse(w, g)
  assert.equal(g.browse, 0)
  w.time = YEAR / 4
  assert.ok(ripening(w, { kind: 0 }) > ripening(w, { kind: 8 }))
  growBrowse(w, g)
  assert.ok(g.browse > 0)
  for (let i = 0; i < 80; i++) growBrowse(w, g)
  assert.equal(g.browse, 7)
})

test('Packs can pass a hare for more food and leave an escaping animal alone', () => {
  const w = world(),
    a = deer(w),
    hare = w.animals.find((b) => b.kind === 2)
  const leader = { x: a.x, z: a.z }
  Object.assign(hare, leader)
  w.animals = [hare, a]
  assert.equal(quarry(w, leader, 3), a)
  a.evade = w.time + 1
  assert.equal(quarry(w, leader, 3), hare)
  hare.take(1)
  assert.equal(quarry(w, leader, 3), undefined)
})

test('Observed chases, deliveries, camera cues and food balances survive reload, branching and replay', () => {
  const t = Timeline.fresh(world())
  while (t.current.time < 70) t.advance()
  const w = t.current
  assert.ok(
    chased(
      w,
      w.animals.find((a) => a.uid === 1521),
    ),
  )
  const point = copy(w)
  while (w.time < 175) t.advance()
  assert.ok(w.foodWeb.flights && w.foodWeb.arrivals && w.foodWeb.outcomes)
  for (const key in w.packs.meat) assert.equal(balance(w, key), 0)
  const snapshot = copy(t.snapshot())
  const replay = Timeline.restore(snapshot)
  replay.seek(70)
  while (!replay.rebuild(100)) {}
  assert.deepEqual(copy(replay.current), point)
  const branch = Timeline.restore(snapshot, 517)
  assert.deepEqual(copy(branch.current.foodWeb), copy(w.foodWeb))
  assert.notEqual(branch.current.packs.seed, w.packs.seed)
  const saved = Timeline.restore(snapshot)
  for (let i = 0; i < 32; i++) {
    saved.advance()
    t.advance()
  }
  assert.deepEqual(copy(saved.current), copy(t.current))
})
