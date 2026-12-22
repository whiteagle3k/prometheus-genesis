import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { expenditure } from '../src/nutrition.js'
import { Carcass } from '../src/resources.js'
import { clearPath, dist } from '../src/island.js'

// A single carrier on a clear path. Keep the usual decisions, work and unloading.
function route(avoidCamps = true) {
  const w = create(731, 12, { cycle: 'full', avoidCamps })
  const p = w.people[2], c = w.tribes[0]
  for (const q of w.people) if (q !== p) q.died = w.time
  w.animals = []
  w.carcasses = []
  Object.assign(p, {
    x: c.x + 1.5, z: c.z, bed: { x: c.x, z: c.z }, energy: 90,
    hunger: 20, thirst: 20, peace: 100, path: null, work: null, trek: null,
    patch: null, action: 'butcher', load: 8, cargo: 'meat', freshUntil: w.time + 24,
  })
  p.skills.spear = 0
  p.genes.curious = 0
  assert.ok(clearPath(c, { x: c.x + 4, z: c.z }))
  return { w, p, c }
}

test('Approach empty, then charge the final loaded step even after saving at delivery', () => {
  const { w, p, c } = route()
  const site = new Carcass(w, { kind: 2, x: p.x, z: p.z, uid: 1 }, 2)
  w.carcasses.push(site)
  Object.assign(p, { x: c.x + 4, load: 0, cargo: null })
  c.food = 0
  c.diet.stock.fill(0)
  const approach = expenditure(w, p, dist(p, site), 1)
  tick(w)
  assert.equal(p.cargo, 'meat')
  assert.equal(p.load, 2)
  assert.equal(w.fieldwork.carryDistance, 0)
  assert.equal(c.diet.delivered[1], 0)
  const cost = expenditure(w, { ...p, action: 'home' }, dist(p, c), 1)
  const before = p.energy
  tick(w)
  assert.equal(p.lastKcal, approach)
  assert.equal(p.energy, before - p.body.fatigue * 3.2)
  assert.equal(p.load, 0)
  assert.equal(p.cargo, null)
  assert.equal(w.fieldwork.carryDistance, 1.5)
  assert.equal(w.fieldwork.carryHours, 1)
  assert.equal(w.fieldwork.deliveredKg, 2)
  assert.ok(cost > expenditure(w, p, 1.5, 1))
  const resumed = JSON.parse(JSON.stringify(w))
  const hours = c.diet.hours[1]
  const atHome = p.energy
  for (const world of [w, resumed]) {
    tick(world)
    const carrier = world.people[p.id]
    assert.equal(carrier.lastKcal, cost)
    assert.equal(carrier.energy, atHome - carrier.body.fatigue * 4.1)
    assert.equal(world.tribes[0].diet.hours[1], hours + 1)
    assert.equal(world.fieldwork.carryDistance, 1.5)
  }
})

test('An encounter can interrupt a delivery without dropping the load or inventing distance', () => {
  const { w, p } = route()
  w.time = 12 // person 2 meets a visitor at hour 13
  Object.assign(p, { peace: 0, fear: 1, lastX: p.x, lastZ: p.z, lastHaul: null })
  Object.assign(w.people[14], { died: null, x: p.x, z: p.z, hunger: 0, thirst: 0 })
  tick(w)
  assert.equal(p.action, 'withdraw')
  assert.equal(w.fieldwork.carryDistance, 0)
  const before = p.energy
  tick(w)
  assert.equal(p.energy, before - p.body.fatigue * 4.1)
  assert.equal(w.fieldwork.carryDistance, 1.5)
  assert.equal(w.fieldwork.carryHours, 2)
})

test('Meat spoils before the next step without erasing the cost of the previous leg', () => {
  const { w, p, c } = route()
  p.freshUntil = w.time + 2
  const start = { x: c.x + 4, z: c.z }
  Object.assign(p, start)
  tick(w)
  const walked = dist(start, p)
  const cost = expenditure(w, p, walked, 1)
  assert.ok(walked > 0 && p.load === 8)
  p.retreat = w.time + 3
  tick(w)
  assert.equal(p.lastKcal, cost)
  assert.equal(dist(p, c), 0)
  assert.equal(w.fieldwork.transitLoss, 8)
  assert.equal(w.fieldwork.deliveredKg, 0)
  assert.equal(w.fieldwork.carryHours, 1)
  assert.equal(w.fieldwork.carryDistance, walked)
})

test('A checkpoint without a departure record still counts the first loaded trip', () => {
  const { w, p } = route()
  assert.equal(p.lastX, null)
  tick(w)
  assert.ok(Number.isFinite(p.lastKcal))
  assert.equal(w.fieldwork.carryDistance, 1.5)
  assert.equal(w.fieldwork.trips, 1)
})

test('Historic rules keep the original unloaded arrival costs and counters', () => {
  const { w, p, c } = route(false)
  tick(w)
  const hours = c.diet.hours[1]
  const cost = expenditure(w, p, 1.5, 1)
  tick(w)
  assert.equal(p.lastKcal, cost)
  assert.equal(c.diet.hours[1], hours)
  assert.equal(w.fieldwork.carryDistance, 0)
  assert.equal(w.fieldwork.trips, 1)
  assert.ok(!('lastHaul' in p))
})
