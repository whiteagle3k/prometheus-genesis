import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create } from '../src/world.js'
import { defaultSetup } from '../src/scenarios.js'
import { relatives } from '../src/networks.js'
import { yearHours } from '../src/species.js'
import { energyBalance } from '../src/nutrition.js'
import { grandmother, supervise } from '../src/households.js'
import { Timeline } from '../src/timeline.js'

function start(households = 'generations', seed = 307, sizes, extra = {}) {
  const setup = defaultSetup()
  if (sizes) setup.bands = sizes.map((size, i) => ({ kind: i % 3, size }))
  return create(seed, 12, {
    setup,
    cooperation: true,
    nutrition: true,
    households,
    trace: true,
    specialize: true,
    demography: true,
    ...extra,
  })
}

test('Both descent lines exist. Founding kin do not count as simulated births', () => {
  const w = start(),
    y = yearHours(w)
  assert.equal(w.counts.births, 0)
  assert.equal(w.counts.deaths, 0)
  const children = w.people.filter((p) => w.time - p.born < 15 * y)
  const babiesAtStart = children.filter((p) => w.time - p.born < 3 * y)
  assert.equal(new Set(babiesAtStart.map((p) => p.sex)).size, 2)
  assert.equal(babiesAtStart.filter((p) => p.generation === 3).length, 3)
  assert.equal(children.filter((p) => w.people[p.parents[0]].parents.length).length, 10)
  assert.equal(children.filter((p) => w.people[p.parents[1]].parents.length).length, 4)
  for (const [i, c] of w.tribes.entries()) {
    const people = w.people.filter((p) => p.tribe === i)
    assert.equal(c.size, people.length)
    assert.equal(people.filter((p) => w.time - p.born < 15 * y).length, 5)
    assert.equal(people.filter((p) => w.time - p.born >= 46 * y).length, 2)
    assert.ok(people.some((p) => p.generation === 3))
    const babies = people.filter((p) => w.time - p.born < 3 * y)
    assert.equal(babies.length, 1)
    const baby = babies[0],
      m = w.people[baby.parents[0]]
    assert.equal(m.youngest, baby.id)
    assert.equal(m.lactatingUntil, baby.born + 3 * y)
    assert.equal(m.nextChild, Math.max(0, baby.born + 2 * y))
    assert.equal(
      people.filter((q) => grandmother(w, baby, q)).length,
      Number(baby.generation === 3),
    )
    assert.ok(baby.body.mass < m.body.mass)
    const child = people.find((p) => p.generation === 3)
    const sibling = people.find((p) => p !== child && p.generation === 3)
    const unrelated = people.find((p) => p.generation === 2 && w.time - p.born < 15 * y)
    assert.ok(relatives(w.people, child, people[0]))
    assert.ok(relatives(w.people, child, sibling))
    assert.equal(relatives(w.people, child, unrelated), false)
  }
})

test('All camp sizes keep plausible ordering, local parents and Mendelian copies across odd offsets', () => {
  for (let n = 5; n <= 30; n += 5) {
    const sizes = Array.from({ length: Math.min(5, 31 - n) }, (_, i) => n + i)
    const w = start('generations', 100 + n, sizes, { yearDays: n % 2 ? 48 : 365 }),
      y = yearHours(w)
    assert.equal(
      w.people.length,
      sizes.reduce((a, b) => a + b, 0),
    )
    for (const [i, size] of sizes.entries()) {
      const people = w.people.filter((p) => p.tribe === i)
      assert.equal(people.length, size)
      assert.ok(people.some((p) => p.generation === 3))
    }
    for (const p of w.people) {
      const age = (w.time - p.born) / y
      assert.equal(p.skills.spear > 0, age >= 14)
      assert.equal(p.mutations.length, 0)
      if (age < 18) assert.ok(age < 15 && p.parents.length === 2)
      if (!p.parents.length) continue
      const [m, f] = p.parents.map((id) => w.people[id])
      assert.equal(m.sex, 1)
      assert.equal(f.sex, 0)
      assert.ok(!relatives(w.people, m, f))
      for (const q of [m, f]) {
        assert.equal(q.birthCamp, p.tribe)
        assert.ok(p.born - q.born >= 18 * y)
        assert.ok(p.bonds[q.id] && q.bonds[p.id])
      }
      for (let j = 0; j < p.alleles.length; j++) {
        const a = [m, f][j % 2].alleles
        assert.ok(p.alleles[j] === a[j - (j % 2)] || p.alleles[j] === a[j - (j % 2) + 1])
      }
    }
  }
  assert.throws(() => start('generations', 1, [4]), /five people/)
  assert.equal(start('shared', 1, [4]).people.length, 4)
  assert.throws(() => start('generations', 2, [12], { extended: false }), /inherited traits/)
})

test('Matched starting conditions, including a separate priority comparison', () => {
  const g = start(),
    n = start('nuclear'),
    a = start('shared'),
    b = start('neutral')
  // create runs the first action. Inherited pace can change positions by then.
  const rows = (w) => w.people.map((p) => [p.id, p.tribe, p.born, p.sex, p.skills])
  assert.deepEqual(rows(g), rows(n))
  assert.deepEqual(g.people, b.people)
  // Claims made in that action belong to the simulation, not island generation.
  const habitat = (w) =>
    [...w.groves, ...w.animals].map((q) => [q.x, q.z, q.kind, q.genes, q.capacity])
  for (const w of [n, b, a]) assert.deepEqual(habitat(g), habitat(w))
  assert.equal(a.people.filter((p) => p.parents.length).length, 0)
  assert.ok(n.people.every((p) => p.generation <= 2))
  for (const w of [g, b]) {
    const p = w.people.find((p) => p.generation === 3),
      dad = w.people[p.parents[1]],
      gran = w.people.find((q) => grandmother(w, p, q)),
      c = w.tribes[0]
    for (const q of [p, dad, gran])
      Object.assign(q, {
        x: c.x,
        z: c.z,
        action: 'rest',
        energy: 80,
        hunger: 0,
        thirst: 0,
        bonds: {},
      })
    supervise(w, [p, dad, gran])
    assert.equal(p.lastHelper, w === g ? gran.id : dad.id)
    assert.equal(w.households.care.grandmothers, Number(w === g))
  }
})

test('Full calendar, magic, budget and family history survive regeneration from a save', () => {
  const w = start('generations', 731, undefined, {
    cycle: 'full',
    connections: 'wildlands',
    adaptation: 'regional',
    magic: true,
    crystalCulture: true,
    exchange: true,
    alliances: true,
    climate: true,
    innovation: true,
    audit: true,
  })
  const t = Timeline.fresh(w)
  for (let i = 0; i < 200; i++) t.advance()
  assert.ok(w.households.stats.milk > 0)
  assert.equal(w.households.stats.cost, w.households.stats.milk * 1.25)
  assert.equal(energyBalance(w), 0)
  const saved = JSON.parse(JSON.stringify(t.snapshot()))
  assert.equal(saved.replay.rules.households, 'generations')
  const restored = Timeline.restore(saved)
  restored.seek(8)
  restored.rebuild(Infinity)
  while (restored.current.time < w.time) restored.advance()
  assert.deepEqual(JSON.parse(JSON.stringify(restored.current)), JSON.parse(JSON.stringify(w)))
})
