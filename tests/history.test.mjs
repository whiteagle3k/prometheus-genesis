import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, YEAR, discharge, familyStats, foragingChoice } from '../src/world.js'
import { predatorStep } from '../src/predators.js'
import { regionalRun, scenarios } from '../src/region.js'
import { Timeline } from '../src/timeline.js'
import { camps, returnSteps, dist } from '../src/island.js'

test('Default island cannot charge or activate minerals. Exchanging labels at equal travel cost preserves local results', () => {
  const a = create(731, 15, { equalCosts: true }),
    b = create(731, 15, { equalCosts: true, swap: true })
  assert.equal(a.magic, false)
  assert.deepEqual(a.deposits, [])
  assert.equal(discharge(a, 0, 2), false)
  assert.equal(a.tribes[0].ancestry, b.tribes[1].ancestry)
  for (let i = 0; i < 200; i++) {
    tick(a)
    tick(b)
  }
  assert.equal(a.seed, b.seed)
  assert.deepEqual(a.counts, b.counts)
  assert.deepEqual(
    a.tribes.map((c) => c.ledger),
    b.tribes.map((c) => c.ledger),
  )
  assert.ok(a.people.every((p) => !p.methods.length && p.action !== 'study'))
  const timeline = Timeline.fresh(create(331, 15, { swap: true }))
  timeline.advance()
  const restored = Timeline.restore(timeline.snapshot())
  restored.seek(8)
  restored.rebuild(Infinity)
  assert.equal(restored.current.people[0].ancestry, 1)
})

test('Seasonal depletion, partner restrictions and round-trip foraging', () => {
  const w = create(),
    g = w.groves[0]
  w.time = YEAR * 0.75
  const amount = g.amount
  g.daily(w)
  assert.ok(g.amount < amount)
  const [p, q] = w.people
  w.people = [p, q]
  p.born = q.born = -22 * YEAR
  assert.equal(familyStats(w, 0).pairs, 1)
  p.parents = q.parents = [20, 21]
  assert.equal(familyStats(w, 0).pairs, 0)
  const c = camps[0],
    poor = { x: c.x + 1, z: c.z, available: 1 },
    rich = { x: c.x + 2, z: c.z, available: 6 }
  assert.equal(foragingChoice({ ...p, x: c.x, z: c.z }, c, [poor, rich], 10), rich)
  assert.ok(returnSteps(c, camps[1]) > dist(c, camps[1]))
})

test('A hungry wolf pursues a lone person. A fire repels it and a strike can be fatal', () => {
  const w = create(),
    a = w.animals.find((b) => b.kind === 7),
    p = w.people[6],
    c = w.tribes[0]
  Object.assign(p, { x: c.x, z: c.z, energy: 0, hp: 1 })
  Object.assign(a, { x: c.x + 6, z: c.z, condition: 0.1, flee: 0 })
  const log = () => {}
  assert.ok(predatorStep(w, a, [p], log))
  assert.equal(c.ledger.pursuits, 0)
  c.fire = 0
  Object.assign(a, { x: c.x + 6, z: c.z, flee: 0 })
  w.seed = 1
  assert.ok(predatorStep(w, a, [p], log))
  assert.equal(c.ledger.pursuits, 1)
  assert.equal(a.pursuit.id, p.id)
  assert.equal(c.ledger.attacks, 0)
  for (let i = 0; i < 4 && !p.fatal; i++) {
    w.time++
    predatorStep(w, a, [p], log)
  }
  assert.equal(c.ledger.attacks, 1)
  assert.equal(c.ledger.predatorDeaths, 1)
  assert.equal(p.fatal, 'Gray wolf attack')
})

test('Regional controls share arrival draws. Mixing affects ancestry, not turnover', () => {
  for (const seed of [1, 331, 731]) {
    const global = regionalRun(seed, scenarios[0])
    const ring = regionalRun(seed, { ...scenarios[0], local: true })
    const closed = regionalRun(seed, scenarios[1])
    const pure = regionalRun(seed, { ...scenarios[0], mixing: 0 })
    assert.equal(global.length, 201)
    assert.equal(global.at(-1).year, 5000)
    assert.equal(closed.at(-1).arrivals, 0)
    assert.equal(global[0].boundaries, 2)
    assert.notDeepEqual(global, ring)
    global.forEach((g, i) => {
      assert.equal(g.arrivals, ring[i].arrivals)
      assert.equal(g.n, pure[i].n)
      assert.equal(pure[i].n, pure[i].ancestry)
      assert.ok(g.ancestry >= 0 && g.ancestry <= 100)
    })
  }
})
test('Matched founder configurations keep local resource placements and isolate five families per camp', () => {
  const families = create(331, 15, { founders: 'families' })
  const adults = create(331, 15, { founders: 'adults' })
  assert.deepEqual(
    families.groves.map((g) => [g.x, g.z]),
    adults.groves.map((g) => [g.x, g.z]),
  )
  assert.equal(families.people.filter((p) => p.parents.length === 2).length, 10)
  for (const p of families.people)
    if (p.parents.length) {
      const [mother, father] = p.parents.map((i) => families.people[i])
      assert.equal(mother.sex, 1)
      assert.equal(father.sex, 0)
      assert.equal(mother.tribe, p.tribe)
      assert.equal(father.tribe, p.tribe)
    }
  assert.equal(familyStats(families, 0).pairs, 25)
  assert.equal(familyStats(adults, 0).pairs, 56)
})
