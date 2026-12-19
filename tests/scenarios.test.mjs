import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, YEAR } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { defaultSetup, geographies, supplies, zones } from '../src/scenarios.js'
import { activate, dist, land, returnSteps, clearPath, height } from '../src/island.js'

test('All 27 combinations have dry connected founding sites, reachable freshwater and bounded initial food', () => {
  const counts = new Set()
  for (const geo of Object.keys(geographies)) {
    let area = 0
    activate(geo)
    for (let z = -104; z <= 104; z++) for (let x = -140; x <= 140; x++) if (land(x, z)) area++
    counts.add(area)
    for (const zone of Object.keys(zones))
      for (const supply of Object.keys(supplies)) {
        const w = create(731, 12, { setup: { ...defaultSetup(), geo, zone, supply } })
        for (const c of w.tribes) {
          assert.ok(land(c.x, c.z) && clearPath(c, c.spring))
          assert.ok(Number.isFinite(returnSteps(c, w.tribes[0])))
          assert.ok(w.springs.some((s) => !dist(c.spring, s)))
        }
        assert.ok(w.groves.every((g) => g.available <= g.capacity && land(g.x, g.z)))
        assert.equal(w.groves.length, Math.round(1020 * supplies[supply][1]))
        for (let i = 0; i < 24; i++) tick(w)
      }
  }
  assert.equal(counts.size, 3)
})
test('Starting sizes, membership, scores, terrain and stream survive interleaving, reload and rewind', () => {
  const setup = {
    ...defaultSetup(),
    geo: 'inlets',
    supply: 'scarce',
    zone: 'tropics',
    bands: [
      { kind: 1, size: 9 },
      { kind: 0, size: 15 },
      { kind: 1, size: 4 },
    ],
  }
  const a = create(913, 12, { setup, field: true }),
    t = Timeline.fresh(a)
  assert.deepEqual(
    a.tribes.map((c) => c.size),
    [9, 15, 4],
  )
  assert.equal(a.people.filter((p) => p.ancestry === 1).length, 13)
  assert.equal(a.people.length, 28)
  assert.equal(a.tribes[0].food, 18)
  const b = create(331, 12, { setup: { ...defaultSetup(), geo: 'ridge' } })
  const compare = structuredClone(a)
  for (let i = 0; i < 60; i++) {
    tick(b)
    t.advance()
  }
  const restored = Timeline.restore(t.snapshot())
  restored.seek(8)
  restored.rebuild(Infinity)
  assert.deepEqual(restored.current.setup, setup)
  for (let i = 0; i < 60; i++) tick(compare)
  assert.deepEqual(JSON.parse(JSON.stringify(compare)), JSON.parse(JSON.stringify(a)))
  assert.equal(height(104, -12), height(104, -12, 'inlets'))
})
test('A tropical dry season can grow food while winter stops it at higher latitudes', () => {
  const values = Object.keys(zones).map((zone) => {
    const w = create(231, 12, { setup: { ...defaultSetup(), zone } })
    w.time = YEAR * 0.8
    const g = w.groves[0]
    g.amount = 2
    g.daily(w)
    return g.amount
  })
  assert.ok(values[0] > 2 && values[1] < 2 && values[2] < 2)
})
test('Invalid founders and layouts cannot create a partial world', () => {
  for (const delta of [
    { geo: 'missing' },
    { supply: 'unknown' },
    { zone: 'arctic' },
    { bands: [] },
    { bands: [{ kind: 0, size: 0 }] },
    { bands: [{ kind: 2, size: 11 }] },
  ]) {
    assert.throws(
      () => create(10, 12, { setup: { ...defaultSetup(), ...delta } }),
      /Invalid world settings/,
    )
  }
})
