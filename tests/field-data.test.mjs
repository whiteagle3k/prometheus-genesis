import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, DAY, YEAR } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import {
  fieldData,
  preyWeight,
  cropUnits,
  growCrop,
  edibleKg,
  fieldMeatKcal,
  wolfMean,
  wolfRequirement,
  winterStock,
} from '../src/calibration.js'
import { energyBalance, plantKcal, pantry, gameKcal, deliver } from '../src/nutrition.js'
import { wolfHours } from '../src/territory.js'
import { Carcass, Resource } from '../src/resources.js'
import { balance, feedPack, takeMeat } from '../src/wolves.js'
const base = { climate: true, demography: true, nutrition: true, specialize: true, innovation: true }
const world = () => create(731, 12, { ...base, calibration: 'combined' })
test('local prey selection changes relative scores only for the temperate sensitivity run', () => {
  const w = { calibration: fieldData(731, 'selection', 'temperate') }
  assert.ok(Math.abs(preyWeight(w, 0) / preyWeight(w, 1) - (63 / 28) * (37.8 / 35.4)) < 1e-8)
  assert.equal(preyWeight(w, 2), 1)
  assert.equal(preyWeight({ calibration: fieldData(731, 'combined') }, 0), 1)
  assert.equal(preyWeight({ calibration: fieldData(731, 'selection', 'tropics') }, 1), 1)
})

test('annual harvest respects stand, failed fruit years, habitat and finite space', () => {
  for (const profile of ['combined', 'low', 'high']) {
    for (const mast of [false, true]) {
      const f = fieldData(41, profile, 'temperate')
      f.mast = mast
      const w = { lastResource: 0, calibration: f }
      const patches = [11, 11, 8].map((kind) =>
        Object.assign(new Resource(w, 'grove', {}, 5, 0), { kind, rest: 0, mature: 0 }),
      )
      assert.equal(cropUnits(f, patches[0]), 8 * f.habitat)
      assert.equal(cropUnits(f, patches[1]), 20 * f.habitat)
      for (w.time = DAY; w.time <= YEAR; w.time += DAY) for (const g of patches) growCrop(w, g)
      assert.ok(Math.abs(f.offered[0] - 28 * f.habitat) < 1e-8)
      assert.ok(Math.abs(f.offered[1] - (mast ? 22.785 * f.habitat : 0)) < 1e-8)
      assert.ok(Math.abs(f.grown[0] - 10) < 1e-8 && Math.abs(f.grown[1] - (mast ? 5 : 0)) < 1e-8)
    }
  }
})
test('temperate forest assumptions stay regional and old saves keep their units', () => {
  assert.throws(() => fieldData(1, 'unknown'))
  assert.throws(() => create(1, 12, { nutrition: false, calibration: 'combined' }))
  for (const zone of ['tropics', 'subarctic']) {
    const f = fieldData(41, 'combined', zone)
    assert.ok(!f.forest && !f.prey && f.meals && f.packs)
  }
  const prev = create(731, 12, base)
  const w = world()
  assert.equal(gameKcal(prev), 2200)
  assert.equal(plantKcal(11, prev.tribes[0].diet), 1320)
  assert.deepEqual(
    prev.wildlife.slice(0, 2).map((s) => s.initial),
    [39, 28],
  )
  assert.deepEqual(winterStock, [166, 178])
  assert.deepEqual(
    w.wildlife.slice(0, 2).map((s) => s.initial),
    winterStock,
  )
  assert.deepEqual(
    prev.people.map((p) => p.name),
    w.people.map((p) => p.name),
  )
  const diet = pantry(w.tribes[0].diet)
  assert.equal(plantKcal(11, diet), 1275)
  assert.equal(plantKcal(8, diet), 3096)
  assert.equal(gameKcal(w), 1540)
  assert.ok(diet.kg && diet.learnedRates)
})
test('carcass yields use age, sex, species and edible fractions', () => {
  const w = { time: 0, calibration: fieldData(731, 'combined') }
  const kg = (kind, age, sex = 0) =>
    edibleKg(w, { kind, sex, born: -age * YEAR, body: 1, maturity: 2 * YEAR })
  assert.equal(kg(0, 0), 7.2)
  assert.equal(kg(0, 1), 67 * 0.65)
  assert.equal(kg(0, 4), 185 * 0.65)
  assert.equal(kg(0, 4, 1), 117 * 0.65)
  assert.equal(kg(1, 1), 15)
  assert.equal(kg(1, 2), 30)
  assert.equal(kg(1, 3), 52)
})
test('the same finite kilograms feed wolves and people, with seasonal wolf costs', () => {
  const w = world(),
    a = w.animals.find((b) => b.kind === 7)
  const adult = { body: 1, born: -2 * YEAR }
  const seasons = [0, 1, 2, 3].map((i) => wolfRequirement({ time: (i * YEAR) / 4 }, adult))
  assert.ok(Math.abs(seasons.reduce((s, n) => s + n, 0) / 4 - wolfMean) < 1)
  assert.equal(wolfMean, 5210)
  assert.equal(fieldMeatKcal, 1540)
  assert.ok(seasons[1] > seasons[2] && seasons[2] > seasons[0])
  const food = new Carcass(
    w,
    w.animals.find((b) => b.kind === 0),
    4,
    'wolf',
  )
  const load = takeMeat(w, food, 2, 'human')
  feedPack(w, [a], food)
  assert.equal(food.available, 0)
  assert.ok(Math.abs(a.fedUntil - w.time - 2 * wolfHours(w, a)) < 1e-8)
  assert.equal(balance(w, 'wolf'), 0)
  const c = w.tribes[0]
  deliver(c, { load, cargo: 'meat' })
  assert.equal(c.diet.delivered[1], 3080)
  assert.equal(energyBalance(w), 0)
})
test('replay regenerates the same herds, harvest and calorie counters', () => {
  const t = Timeline.fresh(world())
  for (let i = 0; i < 48; i++) t.advance()
  const s = t.snapshot()
  const restored = Timeline.restore(s)
  assert.equal(s.replay.rules.calibration, 'combined')
  restored.seek(8)
  assert.ok(restored.rebuild())
  assert.equal(restored.current.time, 8)
  assert.equal(restored.current.calibration.wolfHours, 0)
  const copy = restored.current
  for (let i = 0; i < 48; i++) tick(copy)
  assert.deepEqual(copy.calibration, t.latest.calibration)
  assert.equal(copy.seed, t.latest.seed)
  assert.equal(energyBalance(copy), 0)
  assert.ok(copy.calibration.wolfHours > 0)
})
