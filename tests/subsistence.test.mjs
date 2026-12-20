import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, YEAR } from '../src/world.js'
import { species } from '../src/species.js'
import { careLoad, huntWeight, thrust } from '../src/subsistence.js'
import { Timeline } from '../src/timeline.js'
import { subjects } from '../src/spotlight.js'

const flags = { specialize: true, climate: true, demography: true, audit: true, trace: true }
const copy = (w) => JSON.parse(JSON.stringify(w))
test('Spear force has overlapping distributions and a gradual age effect, with identical inheritance', () => {
  const w = create(731, 12, flags)
  const base = create(731, 12, { ...flags, specialize: false })
  for (const p of w.people) {
    const original = base.people[p.id]
    assert.deepEqual(p.alleles, original.alleles)
    assert.equal(p.body.mass, original.body.mass)
  }
  const p = { ...w.people[5], born: w.time - 24 * YEAR, body: { power: 0.5 } }
  const q = { ...p, sex: 0 }
  assert.ok(thrust(w, p) < thrust(w, q))
  assert.ok(thrust(w, { ...p, body: { power: 0.85 } }) > thrust(w, q))
  p.born = q.born = w.time - 10 * YEAR
  assert.equal(thrust(w, p), thrust(w, q))
})
test('Dependent infant and pregnancy affect dangerous prey more than a hare, and care ends', () => {
  const w = create(6648, 12, flags)
  const p = { ...w.people[68], sex: 1 }
  const risk = () => huntWeight(w, p, species[1])
  const baseline = risk()
  p.due = w.time + 0.75 * YEAR
  const early = risk()
  p.due = w.time + 1
  assert.ok(risk() < early && early < baseline)
  p.due = null
  const child = { born: w.time }
  p.youngest = w.people.push(child) - 1
  assert.equal(careLoad(w, p), 1)
  assert.ok(risk() < early)
  assert.ok(huntWeight(w, p, species[2]) > risk())
  child.died = w.time
  assert.equal(risk(), baseline)
  child.died = null
  w.time += 3 * YEAR
  assert.equal(careLoad(w, p), 0)
})
test('New and original rules replay from a save without crossing versions', () => {
  for (const specialize of [true, false]) {
    const w = create(6648, 12, { ...flags, specialize })
    const t = Timeline.fresh(w)
    const expected = copy(w)
    for (let i = 0; i < 32; i++) t.advance()
    const restored = Timeline.restore(copy(t.snapshot()))
    restored.seek(8)
    while (restored.pending) restored.rebuild(Infinity)
    assert.deepEqual(copy(restored.current), expected)
    for (let i = 0; i < 12; i++) {
      tick(expected)
      restored.advance()
    }
    assert.deepEqual(copy(restored.current), copy(expected))
  }
})
test('The opening hunt and later injury really occur in the Fate world', () => {
  const w = create(6648, 12, { ...flags, innovation: true })
  const actor = subjects(w)[0]
  assert.equal(actor.name, 'Meiron')
  assert.equal(actor.sex, 0)
  assert.equal(actor.action, 'hunt')
  assert.deepEqual(
    w.people.filter((p) => p.hunting === actor.hunting).map((p) => p.name),
    ['Meiron', 'Yaram'],
  )
  tick(w)
  assert.equal(actor.memory[0].text, 'Successful hunt · Wild boar')
  while (w.time < 37) tick(w)
  assert.ok(actor.wound > w.time)
  assert.equal(actor.memory[0].text, 'Wild boar strike')
})
