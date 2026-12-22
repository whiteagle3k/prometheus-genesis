import test from 'node:test'
import assert from 'node:assert/strict'
import { applyEpoch } from '../src/epochs.js'
import { DAY } from '../src/species.js'
import { annualIsland } from '../src/annualPersistence.js'
import { hydrate } from '../src/resources.js'
import { tick } from '../src/world.js'

const world = epoch => ({
  time: 8, yearDays: 365, setup: { zone: 'temperate' }, foraging: { epoch },
  climate: { seed: 678 }, seed: 123, harvest: 1.15, conditions: { growth: 0.8, until: 96 },
})
const close = (x,y) => assert.ok(Math.abs(x-y) < 1e-10, x + ' vs ' + y)

test('mild preserves growth and unsupported calendars or regions retain the original rules', () => {
  const w = world('mild')
  assert.deepEqual(applyEpoch(w), { ka:75, coldFraction:0, growth:1 })
  assert.equal(w.climate.seed, 678)
  assert.equal(w.seed, 123)
  assert.equal(w.harvest, 1.15)
  assert.deepEqual(w.conditions, { growth:0.8, until:96 })
  for (const change of [{ foraging:undefined }, { yearDays:48 }, { setup:{ zone:'tropics' } }]) {
    const other = { ...world('cold'), ...change }
    assert.equal(applyEpoch(other), undefined)
    assert.equal(other.foraging?.climate, undefined)
  }
  assert.throws(() => applyEpoch(world('unknown')), /epoch/)
})

test('the 65 ka sensitivity removes five equivalent spring days and two autumn days', () => {
  const w = world('cold')
  let spring = 0, autumn = 0
  for (let d=0; d<365; d++) {
    w.time = d * DAY
    const { growth, ka } = applyEpoch(w)
    assert.equal(ka, 65)
    assert.ok(growth > 0 && growth <= 1)
    if (d < 10) spring += 1 - growth
    else if (d >= 271 && d < 275) autumn += 1 - growth
    else assert.equal(growth, 1)
  }
  close(spring, 5)
  close(autumn, 2)
  w.time = 365 * DAY
  close(applyEpoch(w).growth, 0.05)
})

test('transition takes 5,000 uncompressed years and replay never compounds it', () => {
  const w = world('transition')
  for (const [year, ka, fraction] of [[0,75,0],[200,74.8,0.04],[2500,72.5,0.5],[5000,70,1],[6000,70,1]]) {
    w.time = year * 365 * DAY + 8
    const climate = applyEpoch(w)
    close(climate.ka, ka)
    close(climate.coldFraction, fraction)
    close(climate.growth, 1 - 0.95 * fraction)
    assert.deepEqual(applyEpoch(JSON.parse(JSON.stringify(w))), climate)
    assert.deepEqual(applyEpoch(w), climate)
  }
  delete w.foraging.epoch
  applyEpoch(w)
  assert.equal(w.foraging.climate, undefined)
})

test('climate scales new growth alongside local weather and leaves existing stock intact', () => {
  const w = annualIsland(6648, 'closed')
  const sample = (epoch, day, weather) => {
    const a = hydrate(JSON.parse(JSON.stringify(w)))
    a.time = day * DAY
    a.foraging = { epoch }
    a.conditions = { growth:weather, until:a.time+24 }
    a.calibration.mast = true
    const factor = applyEpoch(a).growth
    const output = []
    for (const kind of [3,10,12,8,11]) {
      const g = a.groves.find(g => g.kind === kind)
      g.amount = 2
      g.browse = g.dormant = 0
      g.daily(a)
      output.push(g.amount - 2, g.browse, g.dormant)
    }
    return { factor, output }
  }
  for (const day of [4,274]) {
    const base = sample('mild', day, 1)
    const cold = sample('cold', day, 0.8)
    assert.ok(base.output[0] > 0 && base.output[1] > 0 && base.output[2] > 0)
    if (day === 274) assert.ok(base.output[9] > 0 && base.output[12] > 0)
    base.output.forEach((value,i) => close(cold.output[i], value * 0.8 * cold.factor))
  }
})

test('a daily tick updates growth while preserving the paired weather stream', () => {
  const w = annualIsland(6648, 'closed')
  const cold = hydrate(JSON.parse(JSON.stringify(w)))
  cold.foraging = { epoch:'cold' }
  while (w.time < DAY) {
    tick(w)
    tick(cold)
  }
  close(cold.foraging.climate.growth, 0.15)
  assert.equal(cold.climate.seed, w.climate.seed)
  assert.equal(cold.weather, w.weather)
  assert.equal(cold.harvest, w.harvest)
})
