import test from 'node:test'
import assert from 'node:assert/strict'
import { shares, dominant, mixed, average, denisovanShare } from '../src/ancestry.js'
import { create } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { labSetup, labSeed, evidence } from '../src/fieldLab.js'

const world = () => create(labSeed, 12, { avoidCamps: true, cooperation: true, exchange: true, trace: true, audit: true, setup: labSetup() })
test('Camp origin and the three family shares are distinct', () => {
  const w = world()
  const [n, d, s] = [0, 12, 24].map((id) => w.people[id])
  assert.deepEqual([n, d, s].map(dominant), [1, 2, 0])
  assert.deepEqual(average(w.people), [1 / 3, 1 / 3, 1 / 3])
  const child = { ancestry: 0.5, ...denisovanShare(n, d) }
  assert.ok(mixed(child))
  assert.deepEqual(shares({ ancestry: 0.25, ...denisovanShare(child, s) }), [0.5, 0.25, 0.25])
  assert.deepEqual(shares({ ancestry: 0.5 }), [0.5, 0.5, 0])
})
test('Field lab finds a real migration and birth in an unmodified replay', () => {
  const t = Timeline.fresh(world())
  while (t.current.time < 2136) t.advance()
  const w = t.current
  assert.deepEqual(evidence(w, 0), { id: 2, at: 683 })
  assert.deepEqual(evidence(w, 1), { id: 39, at: 2136 })
  assert.deepEqual(shares(w.people[39]), [0, 0.5, 0.5])
  assert.deepEqual(w.people[39].parents, [19, 2])
  const restored = Timeline.restore(t.snapshot())
  restored.seek(683)
  while (restored.pending) restored.rebuild()
  assert.deepEqual(evidence(restored.current, 0), evidence(w, 0))
  assert.equal(evidence(restored.current, 1), null)
  assert.equal(restored.current.people[2].tribe, 1)
  assert.equal(dominant(restored.current.people[2]), 1)
})
