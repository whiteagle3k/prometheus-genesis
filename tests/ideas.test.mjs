import test from 'node:test'
import assert from 'node:assert/strict'
import { create } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { moments, preview } from '../src/ideas.js'

test('First word, adoption, discovery and use follow actual people and rewind with them', () => {
  const t = Timeline.fresh(
    create(6648, 12, {
      climate: true,
      audit: true,
      trace: true,
      demography: true,
      specialize: true,
      innovation: true,
    }),
  )
  const step = (at) => {
    while (t.current.time < at) t.advance()
    const w = t.current
    const event = moments(w).at(-1)
    assert.equal(event.at, at)
    return preview(w, event)
  }
  assert.deepEqual(moments(t.current), [])
  const signal = step(15)
  assert.equal(signal.actor.name, 'Tasha')
  assert.match(signal.subject, /arta/)
  assert.match(signal.effect, /2 speakers/)
  const shared = step(40)
  assert.equal(shared.actor.name, 'Maan')
  assert.match(shared.effect, /3 speakers/)
  assert.match(step(60).detail,/Miden.*Tasha.*5 → 7/)
  assert.equal(step(607).actor.name, 'Erai')
  assert.match(step(784).effect, /Collected 1\./)
  const replay = Timeline.restore(t.snapshot())
  for (const [hour, events] of [
    [8, []],
    [40, ['signal', 'shared']],
    [607, ['signal', 'shared', 'recognition', 'invent']],
    [784, ['signal', 'shared', 'recognition', 'invent', 'use']],
  ]) {
    replay.seek(hour)
    while (replay.pending) replay.rebuild()
    assert.deepEqual(
      moments(replay.current).map((e) => e.type),
      events,
    )
  }
  assert.deepEqual(moments(replay.current), moments(t.current))
})
