import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, DAY, YEAR } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { unload } from '../src/harvest.js'
import { feed } from '../src/field.js'
import { census, beginGame, commitDecision } from '../src/experiments.js'
import { travel, depart } from '../src/encounters.js'
import { Carcass } from '../src/resources.js'
import { balance, feedPack } from '../src/wolves.js'
import {
  dayFood,
  energyBalance,
  totalKcal,
  withdraw,
  learnDiet,
  eat,
  prefer,
  divideFood,
  spoil,
  expenditure,
  abandonFood,
  plantKcal,
  meatKcal,
} from '../src/nutrition.js'
import {
  markRange,
  rivalScent,
  rangeMove,
  rememberKill,
  scentLife,
  wolfHours,
} from '../src/territory.js'
import { dist, spot } from '../src/island.js'

const world = () =>
  create(731, 12, {
    climate: true,
    demography: true,
    nutrition: true,
    specialize: true,
    innovation: true,
  })
const copy = (a) => JSON.parse(JSON.stringify(a))
const wolf = (w) => w.animals.find((a) => a.kind === 7)

test('Human demand accounts for mass, pregnancy, activity, winter, travel and carried weight', () => {
  const w = world(),
    p = w.people.find((a) => a.sex && w.time - a.born >= 18 * YEAR)
  p.action = 'sleep'
  const base = expenditure(w, p, 0, 1)
  assert.ok(expenditure(w, p, 2, 1) > base)
  assert.ok(expenditure(w, p, 0, 1.08) > base)
  p.due = w.time + 1
  assert.ok(expenditure(w, p, 0, 1) > base)
  p.due = null
  p.action = 'hunt'
  assert.ok(expenditure(w, p, 0, 1) > base)
  const walk = expenditure(w, p, 2, 1)
  p.load = 5
  assert.ok(expenditure(w, p, 2, 1) > walk)
  assert.ok(
    expenditure(w, { ...p, body: { ...p.body, mass: p.body.mass + 10 } }, 2, 1) >
      expenditure(w, p, 2, 1),
  )
  const child = { hunger: 40 }
  p.hunger = 32
  feed(w, p, child)
  assert.equal(child.hunger, 0)
  assert.equal(p.hunger, 72)
})

test('Different foods, storage overflow and fractional meals preserve source and energy', () => {
  const w = world(),
    c = w.tribes[0],
    p = w.people[0]
  assert.equal(census(w).food, 72 * 2 * dayFood)
  assert.ok(plantKcal(14) > plantKcal(0))
  for (const cargo of ['fruit', 'meat', 'fish']) unload(c, { cargo, plant: 0, load: 2 })
  assert.deepEqual(c.diet.delivered, [2 * plantKcal(0), 2 * meatKcal, 3100])
  assert.equal(census(w).meat, 2 * meatKcal)
  p.hunger = 20
  eat(c, p)
  assert.equal(p.hunger, 0)
  assert.equal(totalKcal(c.diet.eaten), 960)
  assert.ok(c.diet.eaten.every((n) => n > 0))
  unload(c, { cargo: 'fruit', plant: 14, load: 200 })
  assert.equal(c.food, 180)
  assert.ok(c.diet.spill > 0)
  spoil(c, 179.75)
  p.hunger = 100
  eat(c, p)
  assert.equal(totalKcal(c.diet.stock), 0)
  assert.equal(p.hunger, 87.5)
  assert.equal(energyBalance(w), 0)
})

test('Ashfall removes half the actual stock even when only a partial ration remains', () => {
  const t = Timeline.fresh(world())
  const w = t.latest
  const c = w.tribes[0]
  spoil(c, (totalKcal(c.diet.stock) - 751) / dayFood)
  const mem = new Map()
  const storage = { getItem: (k) => mem.get(k), setItem: (k, v) => mem.set(k, v) }
  beginGame(t, 'calories', storage)
  commitDecision(t, 'ashfall', storage, 0)
  assert.equal(c.ashLost, 376)
  assert.equal(totalKcal(c.diet.stock), 375)
  assert.equal(energyBalance(w), 0)
})

test('Plant yield sensitivity passes to new camps without rescaling meat or existing stock', () => {
  const w = world()
  const c = w.tribes[0]
  c.diet.plantYield = 0.8
  const dest = {}
  divideFood(c, dest, 0.5)
  w.tribes.push(dest)
  assert.equal(totalKcal(dest.diet.stock), 12 * dayFood)
  dest.ledger = {}
  unload(dest, { cargo: 'fruit', plant: 0, load: 3 })
  unload(dest, { cargo: 'meat', load: 1 })
  assert.deepEqual(dest.diet.delivered, [Math.round(0.8 * 3 * plantKcal(0)), meatKcal, 0])
  assert.equal(energyBalance(w), 0)
})

test('Scouts, stolen stores and camp splits cannot duplicate calories', () => {
  const w = world(),
    c = w.tribes[0],
    q = w.tribes[1],
    p = w.people[0]
  p.sawCamp = true
  depart(w, p, c, q, true)
  assert.equal(energyBalance(w), 0)
  Object.assign(p, { x: q.x, z: q.z, hunger: 60 })
  travel(w, p, c, false, () => {})
  w.time += 2
  travel(w, p, c, false, () => {})
  assert.equal(p.cargo, 'stolen')
  assert.equal(totalKcal(p.loot), 5 * dayFood)
  assert.equal(energyBalance(w), 0)
  travel(w, p, c, true, () => {})
  unload(c, p)
  assert.equal(totalKcal(c.diet.delivered), 0)
  assert.equal(energyBalance(w), 0)
  const dest = {}
  c.diet.weights[1] = 1.25
  divideFood(c, dest, 0.3)
  w.tribes.push(dest)
  assert.equal(dest.diet.weights[1], 1.15)
  assert.equal(totalKcal(dest.diet.eaten), 0)
  assert.equal(energyBalance(w), 0)
  p.loot = withdraw(c, 100)
  abandonFood(c, p)
  assert.equal(energyBalance(w), 0)
})

test('Same founders learn different task preferences, and unsuccessful work can reverse them', () => {
  const w = world(),
    a = w.tribes[0],
    b = w.tribes[1]
  const train = (c, task) => {
    for (let d = 0; d < 32; d++) {
      c.diet.returns[task] += 24000
      for (let i = 0; i < 3; i++) c.diet.hours[i] += 12
      learnDiet(c)
    }
  }
  train(a, 2)
  train(b, 1)
  assert.equal(a.diet.focus, 2)
  assert.equal(b.diet.focus, 1)
  const options = [
    ['fish', 1],
    ['hunt', 1],
    ['drink', 1],
  ]
  prefer(a, options)
  assert.ok(options[0][1] > options[1][1])
  assert.equal(options[2][1], 1)
  train(a, 0)
  assert.equal(a.diet.focus, 0)
  assert.equal(b.diet.focus, 1)
})

test('Only a rival scent causes a retreat. Marks fade, and hunger permits crossing', () => {
  const w = world(),
    a = wolf(w),
    r = w.ranges.packs[a.pack]
  const origin = spot(w, a, 20, 10)
  r.center = origin
  markRange(w, a)
  assert.equal(rivalScent(w, a.pack, a), 0)
  markRange(w, { ...a, pack: 1 })
  assert.equal(rivalScent(w, a.pack, a), 1)
  a.condition = 0.3
  rangeMove(w, a, true)
  assert.equal(w.ranges.turns, 0)
  a.condition = 1
  assert.ok(rangeMove(w, a, false))
  assert.equal(w.ranges.turns, 1)
  const mark = w.ranges.packs[1].trail[0]
  w.time += scentLife / 2
  assert.equal(rivalScent(w, a.pack, mark), 0.5)
  w.time += scentLife / 2
  assert.equal(rivalScent(w, a.pack, mark), 0)
  r.center = { x: a.x, z: a.z }
  const next = { ...a, x: a.x + 0.1 }
  rememberKill(w, next)
  assert.ok(dist(r.center, next) < 0.1)
})

test('Wolves take finite meat and gain time proportional to the energy of their share', () => {
  const w = world(),
    a = wolf(w),
    carcass = new Carcass(w, w.animals[0], 2, 'wolf')
  w.carcasses.push(carcass)
  feedPack(w, [a], carcass)
  assert.equal(carcass.available, 0)
  assert.ok(Math.abs(a.fedUntil - w.time - 2 * wolfHours(w, a)) < 1e-8)
  assert.equal(balance(w, 'wolf'), 0)
  assert.equal(w.packs.meat.wolf.wolf, 2)
  assert.equal(wolfHours({ time: w.time }, a), DAY)
})

test('Hourly energy, food learning and scent trails replay exactly, including after reload', () => {
  const history = Timeline.fresh(world())
  while (history.current.time < 201) history.advance()
  const point = copy(history.current)
  assert.equal(point.tribes[3].diet.focus, 1)
  assert.equal(energyBalance(point), 0)
  while (history.current.time < 300) history.advance()
  const save = copy(history.snapshot())
  const t = Timeline.restore(save)
  t.seek(201)
  while (!t.rebuild(100)) {}
  assert.deepEqual(copy(t.current), point)
  const resumed = Timeline.restore(save)
  for (let i = 0; i < 32; i++) {
    history.advance()
    resumed.advance()
  }
  assert.deepEqual(copy(resumed.current), copy(history.current))
  assert.equal(energyBalance(resumed.current), 0)
  const legacy = create(731, 12, { foodWeb: 'seasonal' })
  tick(legacy)
  assert.ok(!legacy.nutrition && !legacy.ranges && !legacy.tribes[0].diet)
})
