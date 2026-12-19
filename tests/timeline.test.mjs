import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, YEAR } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { Animal } from '../src/resources.js'
const copy = (w) => JSON.parse(JSON.stringify(w))
function advance(t, n) {
  for (let i = 0; i < n; i++) t.advance()
}
function go(t, hour) {
  t.seek(hour)
  assert.ok(t.rebuild(Infinity))
  return t.current
}
test('An accelerated run replays all world state including the random stream, wildlife and memories', () => {
  const t = Timeline.fresh(create(331))
  const snapshots = new Map()
  for (let i = 0; i < YEAR + 5; i++) {
    if (i === 1 || i % 237 === 0) snapshots.set(t.current.time, copy(t.current))
    t.advance()
  }
  const end = copy(t.latest)
  for (const [hour, state] of [...snapshots].reverse()) {
    assert.deepEqual(copy(go(t, hour)), state)
    assert.ok(t.current.animals[0] instanceof Animal)
    assert.deepEqual(copy(t.latest), end)
  }
  assert.equal(go(t, -5).time, 8)
  advance(t, end.time - 9)
  const before = copy(t.current)
  tick(before)
  assert.deepEqual(copy(before), end)
  assert.ok(t.advance())
  assert.equal(t.current, t.latest)
  assert.deepEqual(copy(t.current), end)
  assert.equal(t.advance(), false)
  assert.equal(t.latest.time, end.time + 1)
})
test('Pausing a long seek, redirecting and returning to latest never mutates the head', () => {
  const t = Timeline.fresh(create())
  advance(t, 103)
  const original = copy(t.latest)
  t.seek(86)
  assert.equal(t.rebuild(0), false)
  assert.equal(t.current, t.latest)
  t.seek(91)
  t.rebuild(Infinity)
  assert.equal(t.current.time, 91)
  t.seek(37)
  assert.equal(t.rebuild(0), false)
  assert.equal(t.current.time, 91)
  assert.equal(go(t, 1e9), t.latest)
  assert.deepEqual(copy(t.latest), original)
  assert.equal(t.pending, null)
})
test('Autosave retains latest while a manual slot captures the reviewed hour. Both can rewind after restore', () => {
  const t = Timeline.fresh(create(331))
  advance(t, 128)
  const hour = copy(go(t, 49))
  const manual = Timeline.restore(copy(t.snapshot(true)))
  const auto = Timeline.restore(copy(t.snapshot()))
  assert.equal(auto.current.time, 136)
  assert.deepEqual(copy(manual.current), hour)
  assert.deepEqual(copy(go(auto, 49)), hour)
  assert.deepEqual(copy(go(manual, 10)), copy(go(auto, 10)))
  assert.deepEqual(copy(go(manual, 8)), copy(create(331)))
})
test('Branches and pre-timeline saves start their own independent histories', () => {
  const t = Timeline.fresh(create())
  advance(t, 60)
  const branch = Timeline.restore(t.snapshot(), 1234)
  const older = Timeline.restore(copy(t.latest))
  for (const h of [branch, older]) {
    assert.equal(h.start, 68)
    const start = copy(h.current)
    advance(h, 51)
    const restored = Timeline.restore(copy(h.snapshot()))
    assert.deepEqual(copy(go(restored, 0)), start)
  }
  assert.notEqual(branch.latest.seed, older.latest.seed)
  assert.equal(t.latest.time, 68)
})
