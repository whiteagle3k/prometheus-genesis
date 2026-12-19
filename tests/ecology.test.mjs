import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, YEAR } from '../src/world.js'
import { species, daysToHours, month } from '../src/species.js'
import { Resource, LivingResource, Grove, Animal, Carcass, hydrate, breed } from '../src/resources.js'
import { hunt, tendFire } from '../src/harvest.js'
import { camps } from '../src/island.js'

function pair(kind) {
  const w = { lastResource: 0, time: (((species[kind].from + 9) % 12) * YEAR) / 12, seed: 1234 }
  const dam = new Animal(w, camps[0], kind, [], 1),
    sire = new Animal(w, camps[0], kind, [], 0)
  return { w, dam, sire }
}
for (const [kind, s] of species.entries())
  test(s.name + ' · mating, gestation, litter and inheritance', () => {
    const { w, dam, sire } = pair(kind)
    assert.equal(month(w.time), s.from)
    if (s.from !== 1 || s.to !== 12) assert.equal(dam.canMate(w.time - 1), false)
    assert.ok(dam.conceive(w, sire))
    const { days, count, due } = dam.pregnancy
    assert.ok(days >= s.minDays && days <= s.maxDays)
    assert.ok(count >= s.minYoung && count <= s.maxYoung)
    assert.equal(due - w.time, daysToHours(days))
    assert.equal(dam.conceive(w, sire), false)
    if (kind === 9) {
      assert.equal(due - w.time, daysToHours(670))
      assert.ok(dam.cooldown - w.time >= 3 * YEAR && dam.cooldown - w.time <= 9 * YEAR)
    }
    if (kind === 8) assert.ok([1, 2].includes(month(due)))
    sire.take(1)
    w.time = due - 1
    assert.deepEqual(dam.deliver(w), [])
    w.time++
    const litter = dam.deliver(w)
    assert.equal(litter.length, count)
    assert.deepEqual(dam.deliver(w), [])
    assert.equal(dam.canMate(w.time), false)
    for (const a of litter) {
      assert.deepEqual(a.parents, [dam.uid, sire.uid])
      assert.equal(a.generation, 2)
      assert.ok(a.dependent(w.time) && !a.canMate(w.time))
      assert.ok(!a.adult(w.time + a.maturity - 1) && a.adult(w.time + a.maturity))
      for (const k in a.genes)
        assert.ok(Math.abs(a.genes[k] - (dam.genes[k] + sire.genes[k]) / 2) <= 0.071)
    }
  })
test('Mating requires healthy mature nonrelatives in range. A dead mother cannot give birth', () => {
  const { w, dam, sire } = pair(0)
  const born = sire.born
  sire.born = w.time
  assert.equal(dam.conceive(w, sire), false)
  sire.born = born
  sire.x += 10
  assert.equal(dam.conceive(w, sire), false)
  sire.x -= 10
  dam.parents = [sire.uid]
  assert.equal(dam.conceive(w, sire), false)
  dam.parents = []
  assert.equal(dam.conceive(w, pair(1).sire), false)
  dam.condition = 0.25
  assert.equal(dam.conceive(w, sire), false)
  dam.condition = 1
  assert.ok(dam.conceive(w, sire))
  dam.take(1)
  w.time = dam.pregnancy.due
  assert.deepEqual(dam.deliver(w), [])
})
test('Hares can have a second litter but no third in the same year', () => {
  const { w, dam, sire } = pair(2)
  for (let i = 0; i < 2; i++) {
    assert.ok(dam.conceive(w, sire))
    w.time = dam.cooldown
    assert.ok(dam.deliver(w).length)
  }
  assert.equal(dam.canMate(w.time), false)
})
test('Stocks cannot go negative or generate free fuel. Meat expires and mineral depletion persists', () => {
  const w = create(731, 15, { magic: true }),
    c = w.tribes[0]
  for (const r of [...w.springs, ...w.wood, ...w.groves]) {
    assert.ok(r instanceof Resource)
    const n = r.available
    assert.equal(r.take(-1), 0)
    assert.equal(r.take(500), n)
    assert.equal(r.take(1), 0)
    r.replenish(500)
    assert.equal(r.available, r.capacity)
  }
  assert.ok(w.groves[0] instanceof LivingResource)
  const seed = new Grove(w, c, 1, 0, [w.groves[0]])
  seed.daily(w)
  assert.equal(seed.available, 0)
  c.fire = c.wood = 0
  assert.equal(tendFire(c, w.people[5]), false)
  c.wood = 1
  assert.ok(tendFire(c, w.people[5]))
  assert.equal(c.wood, 0)
  const ore = w.deposits[0]
  ore.amount = 1
  assert.ok(ore.release(w, 2))
  w.charge[0] = 1
  assert.equal(ore.release(w, 2), false)
  const meat = new Carcass(w, w.animals[0], 10)
  meat.expires = w.time + 1
  w.carcasses.push(meat)
  tick(w)
  assert.equal(w.charge[0], 0)
  assert.equal(w.carcasses.length, 0)
})
test('One hunter cannot bring down an elephant. Large game requires a sustained joint stalk', () => {
  const w = create(),
    a = w.animals.find((b) => b.kind === 9),
    p = w.people[6]
  Object.assign(p, { x: a.x, z: a.z, action: 'hunt', hunting: a.uid, load: 0 })
  for (let i = 0; i < 5; i++) {
    hunt(w, p, a, [p], () => {})
    w.time++
  }
  assert.equal(w.tribes[0].ledger.attempts, 0)
  const group = w.people.slice(5, 10)
  for (const member of group)
    Object.assign(member, { x: a.x, z: a.z, action: 'hunt', hunting: a.uid, load: 0 })
  for (let i = 0; i < 3; i++) {
    assert.equal(w.tribes[0].ledger.attempts, 0)
    hunt(w, p, a, group, () => {})
    w.time++
  }
  assert.equal(w.tribes[0].ledger.attempts, 1)
})
test('JSON restores pregnancy and resource methods. Extinction persists after reloading', () => {
  const w = create(),
    [sire, dam] = w.animals.filter((a) => a.kind === 9)
  Object.assign(sire, { x: dam.x, z: dam.z })
  assert.ok(dam.conceive(w, sire))
  w.animals = w.animals.filter((a) => a.kind !== 2)
  const copy = hydrate(JSON.parse(JSON.stringify(w)))
  const mother = copy.animals.find((a) => a.uid === dam.uid)
  assert.deepEqual(mother.pregnancy, dam.pregnancy)
  assert.ok(mother instanceof Animal)
  assert.ok(copy.groves[0] instanceof Grove)
  for (let i = 0; i < 365; i++) {
    copy.time += 24
    breed(copy)
  }
  assert.ok(!copy.animals.some((a) => a.kind === 2))
})
test('A legacy snapshot upgrades once without replacing missing original species', () => {
  const w = create()
  delete w.ecologyVersion
  w.animals = [{ ...camps[0], kind: 0 }]
  const copy = hydrate(JSON.parse(JSON.stringify(w)))
  const id = copy.lastResource
  hydrate(copy)
  assert.equal(copy.lastResource, id)
  assert.deepEqual(
    copy.wildlife.map((s) => s.initial),
    [1, 0, 0, 0, 0, 0, 0, 0, 6, 10],
  )
  tick(copy)
})
test('Population and hunting accounts balance after a year', () => {
  const w = create()
  for (let n = 0; n < YEAR; n++) tick(w)
  for (const [kind, s] of w.wildlife.entries())
    assert.equal(
      s.initial + s.born - s.hunted - s.lost,
      w.animals.filter((a) => a.kind === kind && !a.dead).length,
    )
  for (const { ledger: l } of w.tribes) assert.equal(l.attempts, l.escapes + l.kills)
  assert.equal(
    w.counts.hunts,
    w.wildlife.reduce((n, s) => n + s.hunted, 0),
  )
})
