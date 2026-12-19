import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, YEAR } from '../src/world.js'
import { fieldCost, feed, decay, growFromSoil } from '../src/field.js'
import { Timeline } from '../src/timeline.js'
import { decide } from '../src/mind.js'

test('Inspection records ranked scores without consuming extra draws or changing decisions', () => {
  const a = create(731),
    b = create(731, 12, { audit: true })
  for (let i = 0; i < 200; i++) {
    tick(a)
    tick(b)
  }
  assert.equal(a.seed, b.seed)
  for (const p of b.people) {
    const { decision, ...core } = p
    assert.deepEqual(core, a.people[p.id])
    if (decision) assert.ok(decision.options.every((o, i, arr) => !i || o.score <= arr[i - 1].score))
  }
  const p = b.people[0]
  const target = decide(b, p, [
    ['eat', 0, 'Low', 0],
    ['sleep', 2, 'Rest', 1],
  ])
  assert.equal(target, 1)
  assert.equal(p.decision.options[0].goal, p.action)
})
test('Matched weather has a separate random stream. A field replay restores local nutrients, costs and decisions', () => {
  const a = create(331, 12, { climate: true }),
    b = create(331, 12, { field: true, audit: true })
  const t = Timeline.fresh(b)
  for (let i = 0; i < YEAR; i++) {
    tick(a)
    t.advance()
    assert.equal(a.weather, b.weather)
    assert.equal(a.harvest, b.harvest)
  }
  assert.notEqual(a.seed, b.seed)
  const f = b.field
  assert.ok(f.uptake > 0 && f.travel > 0 && f.pregnancy > 0)
  assert.ok(
    Math.abs(
      f.initialSoil + f.weathering + f.decay - f.uptake - b.groves.reduce((s, g) => s + g.soil, 0),
    ) < 1e-6,
  )
  t.advance()
  const restored = Timeline.restore(t.snapshot())
  restored.seek(8 + YEAR)
  assert.ok(restored.rebuild(Infinity))
  tick(restored.current)
  assert.deepEqual(JSON.parse(JSON.stringify(restored.current)), JSON.parse(JSON.stringify(b)))
  restored.seek(8)
  restored.rebuild(Infinity)
  assert.ok(restored.current.audit && restored.current.field && restored.current.climate)
})
test('A depleted patch cannot grow without inputs and a local carcass can recycle only a fraction of its remaining food', () => {
  const w = create(321, 12, { field: true })
  const g = w.groves[0]
  g.amount = g.soil = 0
  growFromSoil(w, g, 10)
  assert.equal(g.amount, 0)
  decay(w, g, 5)
  assert.equal(g.soil, 0.5)
  growFromSoil(w, g, 500)
  assert.equal(g.amount, 2)
  assert.equal(g.soil, 0)
  assert.equal(w.field.uptake, w.field.decay)
})
test('Food demand follows the traveler, pregnancy and the actual caregiver', () => {
  const w = create(91, 12, { field: true })
  const [child, carer, p] = w.people
  p.lastX = p.x
  p.lastZ = p.z
  assert.equal(fieldCost(w, p, 0), 0)
  const free = fieldCost(w, p, 2)
  p.previousLoad = 12
  const loaded = fieldCost(w, p, 2)
  assert.ok(loaded > free && free > 0)
  p.due = w.time + 1
  assert.ok(fieldCost(w, p, 0) > 0)
  child.hunger = 39
  carer.hunger = 18
  feed(w, carer, child)
  assert.equal(child.hunger, 0)
  assert.equal(carer.hunger, 57)
  assert.equal(w.field.feeding, 39)
})
