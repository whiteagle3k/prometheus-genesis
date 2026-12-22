import test from 'node:test'
import assert from 'node:assert/strict'
import { annualIsland } from '../src/annualPersistence.js'
import { seedIslandHerds, herdCapacity, herdOpportunity } from '../src/islandHerds.js'
import { DAY, month, yearHours } from '../src/species.js'
import { hydrate } from '../src/resources.js'
import { dist } from '../src/island.js'

test('prior mating is opt-in and does not change opening counts or the simulation RNG', () => {
  const w = annualIsland(6648, 'combined')
  const seed = w.seed
  const ids = w.animals.map(a => a.uid)
  seedIslandHerds(w)
  assert.equal(w.frontier?.herdState, undefined)
  assert.ok(!w.animals.some(a => a.pregnancy))
  w.frontier = { herds: true }
  seedIslandHerds(w)
  assert.equal(w.seed, seed)
  assert.deepEqual(w.animals.map(a => a.uid), ids)
  assert.deepEqual(w.frontier.herdState.winterStock, [517, 275])
  assert.equal(herdCapacity(w, 0, 0), 517)
  assert.equal(herdCapacity(w, 1, 1), 275 * 1.8)
  const pregnancies = [0, 0]
  for (const dam of w.animals.filter(a => a.pregnancy)) {
    const { due, days, sire } = dam.pregnancy
    const time = due - days * DAY
    const male = w.animals.find(a => a.uid === sire.uid)
    assert.ok(time < 0 && due > 0)
    assert.ok((dam.kind === 0 ? [9, 10] : [11, 12]).includes(month(time, w)))
    assert.equal(dam.kind, male.kind)
    assert.ok(dam.sex && !male.sex && dist(dam, male) <= dam.pairRange)
    assert.ok(dam.adult(time) && male.adult(time))
    pregnancies[dam.kind]++
  }
  assert.ok(pregnancies.every(n => n > 0))
  assert.deepEqual(pregnancies, w.frontier.herdState.initialPregnancies)
  const repeat = annualIsland(6648, 'closed')
  assert.deepEqual(repeat.frontier.herdState, w.frontier.herdState)
  assert.deepEqual(repeat.animals.map(a => a.pregnancy), w.animals.map(a => a.pregnancy))
  const restored = hydrate(JSON.parse(JSON.stringify(w)))
  seedIslandHerds(restored)
  assert.deepEqual(restored.frontier.herdState, w.frontier.herdState)
  assert.deepEqual(restored.animals.map(a => a.pregnancy), w.animals.map(a => a.pregnancy))
  const dam = restored.animals.find(a => a.pregnancy)
  const { due, count, sire } = dam.pregnancy
  assert.deepEqual(dam.deliver(restored), [])
  restored.time = due
  const litter = dam.deliver(restored)
  assert.equal(litter.length, count)
  for (const calf of litter) assert.deepEqual(calf.parents, [dam.uid, sire.uid])
  assert.deepEqual(dam.deliver(restored), [])
  const lost = restored.animals.find(a => a.pregnancy)
  lost.amount = 0
  restored.time = lost.pregnancy.due
  assert.deepEqual(lost.deliver(restored), [])
})

test('no prior conceptions without sires and no replacement of extinct herds', () => {
  const w = annualIsland(731, 'combined')
  w.frontier = { herds: true }
  w.animals = w.animals.filter(a => a.kind > 1 || a.sex)
  seedIslandHerds(w)
  assert.deepEqual(w.frontier.herdState.initialPregnancies, [0, 0])
  w.animals = w.animals.filter(a => a.kind > 1)
  seedIslandHerds(w)
  assert.ok(w.animals.every(a => a.kind > 1))
})

test('365-day opportunity hazards respect reproductive ages, seasons and crowding', () => {
  const w = annualIsland(731, 'combined')
  const deer = w.animals.find(a => a.kind === 0 && a.sex)
  const sow = w.animals.find(a => a.kind === 1 && a.sex)
  deer.condition = sow.condition = 1
  const check = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10)
  w.time = 184 * DAY
  for (const [age, rate] of [[1, 0], [1.5, 0.417], [3, 0.725]]) {
    deer.born = w.time - age * yearHours(w)
    check(1 - (1 - herdOpportunity(w, deer, 0)) ** 61, rate)
  }
  assert.equal(herdOpportunity(w, deer, 1), 0)
  assert.ok(herdOpportunity(w, deer, 0.7) < herdOpportunity(w, deer, 0))
  w.time = 306 * DAY
  assert.equal(herdOpportunity(w, deer, 0), 0)
  for (const [age, rate] of [[0.9, 0.40], [1.5, 0.85], [3, 0.90]]) {
    w.time = 214 * DAY
    sow.born = w.time - age * yearHours(w)
    const autumn = herdOpportunity(w, sow, 0)
    w.time -= DAY
    const summer = herdOpportunity(w, sow, 0)
    assert.ok(autumn > summer)
    check(1 - (1 - autumn) ** 123 * (1 - summer) ** 242, rate)
  }
})
