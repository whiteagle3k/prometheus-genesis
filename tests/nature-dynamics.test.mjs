import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tick } from '../src/world.js'
import { hydrate } from '../src/resources.js'
import { land, dist } from '../src/island.js'
import { opening, scenes } from '../src/natureWeather.js'
import { applyNature } from '../src/natureDynamics.js'

const first = [...scenes(opening(6648), false)].at(-1)
const copy = (w = first) => hydrate(structuredClone(w))
const event = (kind, delay = false) => ({ kind, delay, start: first.time + 1 })
const total = (a) => a.reduce((s, x) => s + x.amount, 0)

test('Vanilla hours are unmodified. A shifted event gets exactly one day', () => {
  const ordinary = copy(),
    untouched = copy(),
    delayed = copy()
  const cold = event('cold', true)
  for (let i = 0; i < 24; i++) {
    applyNature(untouched, null, tick)
    applyNature(delayed, cold, tick)
    tick(ordinary)
  }
  assert.deepEqual(untouched, ordinary)
  const { natureDynamics, ...world } = delayed
  assert.equal(natureDynamics.active, false)
  assert.deepEqual(world, ordinary)
  for (let i = 0; i < 24; i++) {
    applyNature(delayed, cold, tick)
    assert.equal(natureDynamics.active, true)
  }
  assert.ok(natureDynamics.stats.fireLoss > 0 && natureDynamics.stats.coldHours > 0)
  assert.ok(natureDynamics.stats.downhill > 0)
  const stats = { ...natureDynamics.stats }
  applyNature(delayed, null, tick)
  assert.equal(natureDynamics.active, false)
  assert.deepEqual(natureDynamics.stats, stats)
  assert.equal(delayed.time, first.time + 49)
})

test('Climate overlays preserve separate experiments, also on an exceptional tick', () => {
  const w = copy()
  const original = (w.conditions = { id: 'control', until: 500, growth: 0.5 })
  assert.throws(
    () =>
      applyNature(w, event('drought'), (x) => {
        assert.equal(x.conditions.growth, 0.36)
        assert.equal(x.conditions.water, 0.62)
        throw Error('interrupted')
      }),
    /interrupted/,
  )
  assert.equal(w.conditions, original)
  const base = copy()
  for (const world of [w, base]) for (const s of world.springs) s.amount = 0
  base.conditions = structuredClone(original)
  applyNature(w, event('drought'), tick)
  tick(base)
  assert.equal(w.conditions, original)
  assert.ok(total(w.springs) < total(base.springs))
  assert.ok(w.natureDynamics.stats.extraThirst > 0)
  const expired = copy()
  expired.conditions = { until: expired.time, spoil: 0 }
  applyNature(expired, event('spring'), tick)
  assert.equal(expired.conditions, undefined)
})

test('Thaw respects capacity, maturity and post-harvest rest', () => {
  const w = copy()
  const [resting, immature, full] = w.groves
  resting.amount = immature.amount = 0
  resting.rest = immature.mature = w.time + 50
  full.amount = full.capacity
  applyNature(w, event('spring'), (x) => x.time++)
  assert.equal(resting.amount, 0)
  assert.equal(immature.amount, 0)
  assert.equal(full.amount, full.capacity)
  assert.ok(w.natureDynamics.stats.newGrowth > 0)
  assert.ok(w.groves.every((g) => g.amount <= g.capacity))
})

test('High water redistributes existing trout in each basin and costs exertion', () => {
  const w = copy()
  const fish = () => [0, 1, 2].map((b) => total(w.fish.filter((s) => s.river === b)))
  const stocks = fish()
  const p = w.people[0]
  Object.assign(p, { ...w.tribes[0].spring, action: 'fish', energy: 50 })
  applyNature(w, event('river'), (x) => x.time++)
  assert.deepEqual(fish(), stocks)
  assert.ok(w.natureDynamics.stats.fishMoved > 0)
  assert.ok(w.fish.every((r) => r.amount <= r.capacity && r.amount >= 0))
  assert.ok(p.energy < 50)
})

test('Wind changes spread, never the ignition site. Smoke makes wildlife seek safe ground', () => {
  const w = copy(),
    delayed = copy()
  const wind = event('wind'),
    later = event('wind', true)
  applyNature(w, wind, tick)
  applyNature(delayed, later, tick)
  const fire = w.natureDynamics.fire
  assert.deepEqual(fire.scar, delayed.natureDynamics.fire.scar)
  assert.equal(fire.cells.length, 1)
  assert.ok(fire.animals.length > 0)
  for (const uid of fire.animals) {
    const a = w.animals.find((b) => b.uid === uid)
    assert.ok(a.flee > w.time && land(a.dest.x, a.dest.z))
  }
  const smokeTrial = copy(w)
  const [p, upwind] = smokeTrial.people
  p.x = fire.x + 5 * fire.windX
  p.z = fire.z + 5 * fire.windZ
  upwind.x = fire.x - 5 * fire.windX
  upwind.z = fire.z - 5 * fire.windZ
  const health = p.hp
  applyNature(smokeTrial, wind, (x) => x.time++)
  assert.ok(p.retreat > smokeTrial.time && p.mood.arousal === 1)
  assert.equal(p.hp, health)
  assert.ok(smokeTrial.natureDynamics.fire.people.includes(p.id))
  assert.ok(!smokeTrial.natureDynamics.fire.people.includes(upwind.id))
  while (w.time < 335) applyNature(w, wind, tick)
  while (delayed.time < 335) applyNature(delayed, later, tick)
  const other = delayed.natureDynamics.fire
  assert.ok(fire.scar.length > other.scar.length)
  assert.ok(fire.out && other.out)
  assert.ok(fire.scar.length <= 12)
  assert.equal(new Set(fire.scar.map((c) => c.x + ',' + c.z)).size, fire.scar.length)
})

test('Burnout debits finite fuel, rain suppresses spread and regrowth follows normal daily rules', () => {
  const empty = copy()
  for (const t of empty.wood) t.amount = 0
  applyNature(empty, event('wind'), tick)
  assert.equal(empty.natureDynamics.fire, null)
  const cells = []
  for (const weather of [0, 1]) {
    const w = copy()
    const before = [total(w.wood), total(w.groves)]
    const wind = event('wind', true)
    const advance = (x) => {
      x.weather = weather
      x.time++
    }
    for (let i = 0; i < 48; i++) applyNature(w, wind, advance)
    const { fire, stats } = w.natureDynamics
    cells.push(stats.burned)
    assert.ok(Math.abs(total(w.wood) + stats.woodLost - before[0]) < 1e-8)
    assert.ok(Math.abs(total(w.groves) + stats.plantsLost - before[1]) < 1e-8)
    const g = w.groves.find((g) => !dist(g, fire))
    const amount = g.amount
    g.daily(w)
    assert.equal(g.amount, amount)
    for (let i = 0; i < 4 * 24; i++) applyNature(w, null, advance)
    assert.equal(w.natureDynamics.fire, undefined)
    g.daily(w)
    assert.ok(g.amount > amount)
  }
  assert.ok(cells[0] > cells[1])
})

test('The fire front, smoke and aggregate history survive a JSON checkpoint', () => {
  const w = copy()
  const wind = event('wind')
  for (let i = 0; i < 10; i++) applyNature(w, wind, tick)
  const resumed = hydrate(JSON.parse(JSON.stringify(w)))
  for (let i = 0; i < 40; i++) {
    applyNature(w, wind, tick)
    applyNature(resumed, wind, tick)
  }
  assert.equal(JSON.stringify(w) === JSON.stringify(resumed), true)
})

test('High water cannot turn trout into grayling in recovery worlds',()=>{
  const w=copy()
  w.riverRecovery=true
  w.fish=w.fish.slice(0,2)
  const [donor,receiver]=w.fish
  donor.amount=donor.capacity
  Object.assign(receiver,{amount:0,river:donor.river,x:donor.x+1,z:donor.z,grayling:true})
  applyNature(w,event('river'),x=>x.time++)
  assert.equal(receiver.available,0)
})
