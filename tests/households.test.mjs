import test from 'node:test'
import assert from 'node:assert/strict'
import { create, outsideContact, tick } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { defaultSetup } from '../src/scenarios.js'
import { yearHours } from '../src/species.js'
import { meet, relatives } from '../src/networks.js'
import { shareMeal } from '../src/provisioning.js'
import { energyBalance, expenditure, hungerKcal, totalKcal, withdraw } from '../src/nutrition.js'
import {
  grandmother,
  supervise,
  fosterCarer,
  fosterMeal,
  childrenFirst,
  emergencyMeal,
  milkTarget,
  nurse,
  packMeal,
  trailMeal,
} from '../src/households.js'
const launch = (households) =>
  create(731, 12, {
    setup: defaultSetup(),
    households,
    cooperation: true,
    nutrition: true,
    specialize: true,
  })
function fixture(profile = 'packed') {
  const w = launch(profile),
    c = w.tribes[0],
    [p, , , m] = w.people
  for (const a of [p, m]) Object.assign(a, { x: c.x, z: c.z, hunger: 0 })
  p.parents = [m.id, 2]
  return { w, c, p, m }
}
test('Growth, weaning and milk production share one maternal budget', () => {
  const { w, c, p, m } = fixture()
  const y = yearHours(w)
  assert.deepEqual([0.5, 0.75, 1, 2, 2.5, 3].map(milkTarget), [413, 379, 346, 346, 173, 0])
  for (const [a, d] of [
    [0, 500],
    [0.5, 615],
    [0.75, 686],
    [1, 894],
  ]) {
    p.born = w.time - y * a
    assert.equal(expenditure(w, p, 10, 1), Math.round(d / 24))
  }
  p.born = w.time
  p.hunger = 99
  const stock = c.food
  childrenFirst(w, [p, m])
  emergencyMeal(w, p, c, [p, m])
  assert.equal(c.food, stock)
  const twin = { ...p }
  nurse(w, p, [m])
  nurse(w, twin, [m])
  assert.equal(twin.hunger, 99)
  assert.equal(m.hunger * hungerKcal, 37.5)
  assert.equal(w.households.stats.milk, 30)
  m.hunger = 90
  w.time++
  w.households.family = false
  nurse(w, p, [m])
  assert.equal(w.households.stats.milk, 30)
  m.died = w.time
  const foster = { ...m, died: null, hunger: 0, lactatingUntil: w.time + 3 }
  nurse(w, p, [foster])
  assert.equal(w.households.stats.cost, 75)
  assert.equal(energyBalance(w), 0)
})
test('Priority covers a finite pantry before adults and requires a keeper for cached food', () => {
  const { w, p, c, m } = fixture()
  const stock = withdraw(c, totalKcal(c.diet.stock) - 960)
  w.provisioning.caches.push({ owner: c.id, x: c.x, z: c.z, stock })
  p.hunger = m.hunger = 98
  shareMeal(w, c, [p])
  assert.equal(c.food, 0)
  assert.equal(p.hunger, 78)
  assert.equal(m.hunger, 98)
  assert.equal(w.provisioning.retrieved, 0)
  p.hunger = 105
  p.x += 7
  emergencyMeal(w, p, c, [m])
  assert.equal(p.hunger, 105)
  p.x = c.x
  emergencyMeal(w, p, c, [m])
  assert.equal(p.hunger, 55)
  assert.equal(w.provisioning.retrieved, 2400)
  assert.equal(energyBalance(w), 0)
})
test('No hunger death under a persistent accessible surplus at home', () => {
  const { w, p, c } = fixture()
  for (let i = 0; i < 48; i++) {
    p.x = c.x
    p.z = c.z
    p.hunger = 99
    p.hp = 0.3
    p.thirst = 0
    p.ill = 0
    c.diet.stock[0] += 10000
    w.nutrition.initial += 10000
    c.food = totalKcal(c.diet.stock) / 2400
    tick(w)
    assert.ok(p.hp > 0 && !p.died && p.hunger <= 95)
    assert.equal(energyBalance(w), 0)
  }
})
test('Travel meals come from carried food and return unused calories', () => {
  const { w, p, c, m } = fixture()
  p.born = w.time - yearHours(w)
  packMeal(w, p, c)
  assert.equal(totalKcal(p.provisions), 550)
  p.x += 10
  p.hunger = 25
  packMeal(w, p, c)
  assert.equal(p.rations, 0)
  m.provisions = withdraw(c, 1000)
  trailMeal(w, p, m)
  assert.equal(totalKcal(m.provisions), 1000)
  m.x = p.x
  trailMeal(w, p, m)
  assert.equal(totalKcal(m.provisions), 350)
  p.x = c.x
  packMeal(w, p, c)
  p.born = w.time - 3 * yearHours(w)
  packMeal(w, p, c)
  assert.equal(p.provisions, null)
  assert.equal(energyBalance(w), 0)
})
test('Arrival opportunities are bounded, require hosts and do not fabricate births or kin', () => {
  for (const profile of ['local', 'open']) {
    const w = launch(profile)
    for (const p of w.people) {
      const c = w.tribes[p.tribe]
      Object.assign(p, { born: -19 * yearHours(w), x: c.x, z: c.z })
    }
    w.time = 5 * yearHours(w)
    assert.equal(outsideContact(w, []), undefined)
    w.time += 5 * yearHours(w)
    const guest = outsideContact(w, w.people)
    assert.equal(outsideContact(w, w.people), undefined)
    assert.equal(w.counts.births, 0)
    assert.equal(w.people.length, profile === 'open' ? 73 : 72)
    if (guest) {
      assert.ok(guest.birthCamp < 0 && guest.external && !guest.due)
      assert.equal(guest.parents.length, 0)
      assert.ok(!relatives(w.people, guest, w.people[0]))
      w.households.stats.arrivals = 6
      w.time += 5 * yearHours(w)
      assert.equal(outsideContact(w, w.people), undefined)
    }
  }
})
test('Visiting relatives never become preferred potential partners', () => {
  const w = launch('local'),
    p = w.people[3],
    q = w.people[12],
    c = w.tribes[q.tribe]
  for (const a of [p, q])
    Object.assign(a, { x: c.x, z: c.z, born: -20 * yearHours(w), parents: [4, 5] })
  meet(w, p, q)
  assert.ok(!p.lastContact)
  q.parents = []
  meet(w, p, q)
  assert.equal(p.lastContact.camp, q.tribe)
})
test('Saved household runs reproduce after rewind and legacy runs retain original rules', () => {
  assert.throws(() => create(1, 12, { households: 'packed' }))
  assert.throws(() => launch('bad profile'))
  assert.equal(launch(false).households, undefined)
  const w = launch('packed'),
    t = Timeline.fresh(w)
  for (let i = 0; i < 150; i++) t.advance()
  const restored = Timeline.restore(JSON.parse(JSON.stringify(t.snapshot())))
  restored.seek(24)
  restored.rebuild(Infinity)
  while (restored.current.time < w.time) restored.advance()
  assert.deepEqual(JSON.parse(JSON.stringify(restored.current)), JSON.parse(JSON.stringify(w)))
  assert.equal(energyBalance(w), 0)
})

test('A nearby guardian can share real host food without changing the pedigree', () => {
  const { w, p, c, m } = fixture('foster')
  const host = w.tribes[1],
    adult = w.people[15]
  m.died = w.time
  p.born = w.time - yearHours(w)
  p.hunger = 48
  Object.assign(p, { x: host.x, z: host.z })
  Object.assign(adult, { born: -25 * yearHours(w), x: host.x, z: host.z })
  const before = host.food,
    home = c.food,
    parents = [...p.parents]
  assert.equal(fosterCarer(w, p, [adult]), adult)
  assert.equal(fosterCarer(w, p, [adult]), adult)
  fosterMeal(w, p, [adult])
  assert.equal(p.hunger, 0)
  assert.equal(c.food, home)
  assert.equal(Math.round((before - host.food) * 2400), 2304)
  assert.deepEqual(p.parents, parents)
  assert.equal(energyBalance(w), 0)
  adult.x += 10
  assert.equal(fosterCarer(w, p, [adult]), undefined)
})

test('An older sibling with complementary food cannot take the last milk before an infant', () => {
  for (const order of ['older', 'infant']) {
    const { w, p, m } = fixture('protected')
    const older = w.people[1]
    Object.assign(older, {
      born: w.time - yearHours(w),
      parents: [m.id, 2],
      hunger: 40,
      x: m.x,
      z: m.z,
    })
    p.born = w.time - 24
    p.hunger = 26 / hungerKcal
    m.youngest = p.id
    for (const child of order === 'older' ? [older, p] : [p, older]) nurse(w, child, [m])
    assert.equal(p.hunger, 0)
    assert.ok(m.milkUsed >= 26 && m.milkUsed <= 30)
    assert.equal(m.hunger * hungerKcal, m.milkUsed / 0.8)
    assert.equal(energyBalance(w), 0)
  }
})

test('A lactating neighbour tops up milk with the mother present, with no free energy', () => {
  const { w, p, m } = fixture('shared')
  p.born = w.time - 24
  p.hunger = 26 / hungerKcal
  m.milkAt = w.time
  m.milkUsed = 20
  const helper = w.people[5]
  Object.assign(helper, { x: p.x, z: p.z, hunger: 0 })
  nurse(w, p, [m, helper])
  assert.equal(w.households.care.otherMilk, 0)
  assert.equal(m.milkUsed, 30)
  helper.lactatingUntil = w.time + 24
  nurse(w, p, [m, helper])
  assert.equal(w.households.care.otherMilk, 16)
  assert.equal(w.households.care.withMother, 16)
  assert.equal(p.hunger, 0)
  assert.equal(p.lastNurse, helper.id)
  assert.equal(helper.hunger * hungerKcal, 20)
  assert.equal(w.households.stats.cost, 32.5)
  assert.equal(energyBalance(w), 0)
})
test('Both grandmothers are traced and can supervise, teach and give real water', () => {
  for (const parent of [2, 3]) {
    const { w, p, c } = fixture('shared')
    w.time = 13
    const gran = w.people[5],
      other = w.people[7]
    w.people[parent].parents = [gran.id, 6]
    for (const a of [other, gran])
      Object.assign(a, {
        born: -55 * yearHours(w),
        energy: 50,
        hunger: 0,
        thirst: 0,
        x: p.x,
        z: p.z,
        action: 'play',
      })
    p.action = 'play'
    p.thirst = 51
    gran.skills.gather = 0.9
    const water = c.water
    assert.ok(grandmother(w, p, gran) && !grandmother(w, p, other))
    supervise(w, [p, other, gran])
    assert.equal(p.lastHelper, gran.id)
    assert.equal(w.households.care.grandLessons, 1)
    assert.equal(gran.energy, 49)
    assert.equal(c.water, water - 1)
    w.time++
    gran.died = w.time
    supervise(w, [p, gran, other])
    assert.equal(p.lastHelper, other.id)
    assert.equal(w.households.care.grandmothers, 1)
  }
})
