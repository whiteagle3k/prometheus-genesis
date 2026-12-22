import test from 'node:test'
import assert from 'node:assert/strict'
import { dormantCrop, seasonalCrop, gatheringLimit, rankHarvest } from '../src/islandDiet.js'
import { annualIsland } from '../src/annualPersistence.js'
import { hydrate } from '../src/resources.js'
import { energyBalance } from '../src/nutrition.js'
import { tick } from '../src/world.js'

const world = day => ({
  time: day * 24, yearDays: 365, setup: { zone: 'temperate' }, frontier: { diet: true },
  households: { energy: true }, calibration: { forest: true },
})
const gatherer = { skills: { gather: 0.8 }, know: { sling: true } }

test('The three-year follow-up can isolate phenology and collection rates', () => {
  const patch = { kind: 0, amount: 6, available: 6, capacity: 9 }
  for (const [mode, seasonal, units] of [[false,false,7], ['calendar',true,7], ['rates',false,3], [true,true,3]]) {
    const w=world(300)
    w.frontier.diet=mode
    assert.equal(dormantCrop(w,0),seasonal)
    assert.equal(gatheringLimit(w,gatherer,patch,7),units)
  }
})

test('Only annual temperate treatment changes food patches and gathering', () => {
  for (const change of [{ frontier: undefined }, { frontier: { diet: false } },
    { yearDays: 48 }, { setup: { zone: 'tropics' } }]) {
    const w = { ...world(300), ...change }
    const g = { kind: 0, amount: 6, available: 6, capacity: 9 }
    assert.equal(seasonalCrop(w, g), false)
    assert.equal(g.amount, 6)
    assert.equal(gatheringLimit(w, gatherer, g, 7), 7)
  }
})

test('Berry and hazel seasons differ, underground foods and calibrated crops keep their own rules', () => {
  for (const offset of [0, 365]) {
    assert.equal(dormantCrop(world(offset + 91), 0), true)
    assert.equal(dormantCrop(world(offset + 92), 0), false)
    assert.equal(dormantCrop(world(offset + 183), 0), false)
    assert.equal(dormantCrop(world(offset + 184), 0), true)
    assert.equal(dormantCrop(world(offset + 184), 5), false)
    assert.equal(dormantCrop(world(offset + 245), 5), true)
    for (const kind of [3, 8, 10, 11, 12]) assert.equal(dormantCrop(world(offset + 300), kind), false)
  }
  const fruit = { kind: 1, amount: 9, capacity: 9 }
  const nuts = { kind: 14, amount: 5, capacity: 9 }
  for (let day = 275; day < 290; day++) seasonalCrop(world(day), fruit)
  assert.equal(fruit.amount, 0)
  assert.equal(seasonalCrop(world(275), nuts), true)
  assert.equal(nuts.amount, 4.988)
  for (let day = 365; day < 380; day++) seasonalCrop(world(day), nuts)
  assert.equal(nuts.amount, 0)
})

test('On-site returns cap the basket and leave depletion to the physical grove', () => {
  const w = world(184)
  const limit = (kind, available, capacity=7) => gatheringLimit(w, gatherer, { kind, available }, capacity)
  assert.equal(limit(8, 6), 3)
  assert.equal(limit(8, 3), 1)
  assert.equal(limit(0, 6), 3)
  assert.equal(limit(0, 6, 2), 2)
  assert.equal(limit(3, 6), 1)
  const run = annualIsland(731, 'closed')
  const g = run.groves.find(g => g.kind === 0)
  g.amount = g.capacity
  g.daily(run)
  assert.equal(g.amount, g.capacity - g.capacity / 14)
  g.amount = 2.5
  const allowed = gatheringLimit(run, gatherer, g, 7)
  assert.equal(g.amount, 2.5)
  assert.equal(g.harvest(run, allowed), 1)
  assert.equal(g.harvest(run, 7), 1)
  assert.equal(g.harvest(run, 7), 0)
  assert.equal(g.amount, 0.5)
})

test('Foragers revalue only a choice between food tasks, and finish work on site', () => {
  const patch = ['forage', 1, '', { kind: 0, available: 6 }]
  const options = [patch, ['explore', 0.2]]
  const rank = p => rankHarvest(world(100), p, { diet: {} }, options)
  rank(gatherer)
  assert.equal(patch[1], 1)
  options.push(['fish', 0.78])
  rank({ ...gatherer, work: { action: 'forage' } })
  assert.equal(patch[1], 1)
  rank(gatherer)
  assert.equal(patch[1], Math.sqrt(0.5))
  assert.equal(options[2][1], 0.78)
})

test('JSON replay preserves actual decisions, grove balances and camp diet', () => {
  const w = annualIsland(731, 'closed')
  const replay = hydrate(JSON.parse(JSON.stringify(w)))
  for (let h=0; h<48; h++) {
    tick(w)
    tick(replay)
  }
  const snapshot = run => [run.seed, run.groves.map(g => g.amount), run.tribes.map(c => c.diet),
    run.people.map(p => [p.action, p.load])]
  assert.deepEqual(snapshot(replay), snapshot(w))
  assert.equal(energyBalance(w), 0)
  assert.equal(energyBalance(replay), 0)
})
