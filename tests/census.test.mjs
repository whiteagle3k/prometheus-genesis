import test from 'node:test'
import assert from 'node:assert/strict'
import { create, YEAR, DAY } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { groups, reference } from '../experiments/census.mjs'

test('The aggregate Onge age and sex counts hold in every starting population', () => {
  for (const seed of [21001, 28920, 36839]) {
    const w = reference('andaman', seed)
    assert.equal(w.people.length, 105)
    const bins = groups.map(() => [0, 0])
    for (const p of w.people) bins[Math.floor((w.time - p.born) / YEAR / 5)][1 - p.sex]++
    assert.deepEqual(bins, groups)
    assert.equal(w.people.filter((p) => p.sex === 1).length, 48)
    assert.equal(w.coast, undefined)
    assert.throws(() => create(seed, 12, { setup: w.setup, census: w.census.slice(1) }), /census/)
    assert.throws(() => create(seed, 12, { setup: w.setup, census: w.census, shoreRate: 3 }), /shore/)
    assert.throws(() => create(seed, 12, { setup: w.setup }))
  }
})
test('Limited coastal catches require delivery and survive save and replay', () => {
  const t = Timeline.fresh(reference('thule', 21001, true, 2))
  const w = t.current
  assert.equal(w.people.length, 256)
  assert.equal(w.tribes.length, 12)
  const states = new Map()
  for (let i = 0; i < DAY * 4; i++) {
    t.advance()
    const { attempts, catches, sites } = w.coast
    assert.ok(attempts >= catches)
    assert.ok(sites.every((s) => s.available >= 0 && s.available <= s.capacity))
    const delivered = w.tribes.reduce((sum, c) => sum + (c.ledger.marine || 0), 0)
    assert.ok(
      delivered + w.people.filter((p) => p.cargo === 'marine').reduce((s, p) => s + p.load, 0) <=
        catches * 6,
    )
    if (i === 21 || i === 56) states.set(w.time, JSON.stringify([w.coast, w.counts, w.seed, w.census]))
  }
  assert.ok(w.coast.catches > 0)
  const replay = Timeline.restore(t.snapshot())
  for (const [hour, state] of states) {
    replay.seek(hour)
    while (replay.pending) replay.rebuild()
    const v = replay.current
    assert.equal(JSON.stringify([v.coast, v.counts, v.seed, v.census]), state)
  }
})
