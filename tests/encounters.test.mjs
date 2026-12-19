import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, YEAR } from '../src/world.js'
import { encounter, grievance, depart, travel, feelings } from '../src/encounters.js'
import { unload } from '../src/harvest.js'

function setup(tribe = 1) {
  const w = create()
  const p = w.people[6],
    q = w.people[tribe * w.initialSize + 7],
    c = w.tribes[0]
  for (const a of [p, q])
    Object.assign(a, {
      x: c.x,
      z: c.z,
      born: -20 * YEAR,
      load: 0,
      energy: 95,
      hp: 100,
      hunger: 0,
      thirst: 0,
    })
  return { w, p, q, c }
}
const log = () => {}
test('No fighting across distance or with children. Mere contact does not force violence', () => {
  const { w, p, q } = setup()
  q.x += 6
  assert.equal(encounter(w, p, q, log), false)
  assert.equal(w.contact, false)
  q.x = p.x
  p.genes.empathy = 1
  assert.equal(encounter(w, p, q, log), false)
  assert.equal(w.contact, true)
  q.born = w.time - 10 * YEAR
  q.raiding = true
  assert.equal(encounter(w, p, q, log), false)
  assert.equal(w.relations.external, 0)
})
for (const i of [0, 1])
  test(
    (i ? 'Intergroup' : 'Internal') + ' clashes leave injuries and fading personal grievances',
    () => {
      const { w, p, q, c } = setup(i)
      p.genes.strength = 1
      p.genes.empathy = 0.05
      p.hunger = 99
      p.anger = 1
      c.food = 0
      assert.ok(encounter(w, p, q, log))
      assert.equal(w.relations[i ? 'external' : 'internal'], 1)
      assert.equal(w.relations[i ? 'internal' : 'external'], 0)
      assert.ok(p.hp + q.hp < 200)
      assert.equal(grievance(w, q, p), 1)
      assert.ok(q.bonds[p.id] < 0)
      assert.equal(encounter(w, q, p, log), false)
      const fear = q.fear
      feelings(q)
      assert.ok(q.fear < fear)
      w.time += YEAR
      assert.equal(grievance(w, q, p), 0)
    },
  )
test('An offer consumes a real portion and repairs the guest’s trust', () => {
  const { w, p, q, c } = setup()
  p.genes.empathy = 1
  q.thirst = 90
  const before = c.water
  assert.ok(encounter(w, p, q, log))
  assert.equal(c.water, before - 1)
  assert.equal(q.thirst, 0)
  assert.equal(w.relations.aid, 1)
  assert.ok(q.bonds[p.id] > 0)
})
test('A raid requires first-hand knowledge, travel, time on site and a return with finite cargo', () => {
  const { w, p, c } = setup()
  const other = w.tribes[1]
  depart(w, p, c, other, true)
  assert.ok(!p.raiding)
  p.sawCamp = true
  const stock = c.food,
    water = c.water
  depart(w, p, c, other, true)
  assert.equal(c.food, stock - 2)
  assert.equal(c.water, water - 3)
  other.food = 3
  travel(w, p, c, true, log)
  assert.equal(other.food, 3)
  p.x = other.x
  p.z = other.z
  travel(w, p, c, false, log)
  assert.equal(other.food, 3)
  w.time += 2
  travel(w, p, c, false, log)
  assert.equal(other.food, 0)
  assert.equal(p.load, 3)
  assert.equal(w.relations.raids, 1)
  assert.equal(w.relations.taken, 3)
  p.x = c.x
  p.z = c.z
  travel(w, p, c, true, log)
  unload(c, p)
  assert.equal(c.food, stock + 3)
  assert.equal(c.ledger.stolen, 3)
  assert.equal(c.water, water)
})
