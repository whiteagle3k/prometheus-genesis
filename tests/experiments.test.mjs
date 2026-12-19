import test from 'node:test'
import assert from 'node:assert/strict'
import { create, DAY, YEAR } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { compare, commitDecision, beginGame, balance, reconnect } from '../src/experiments.js'
import { appearance, physique } from '../src/appearance.js'
const fresh = () => Timeline.fresh(create(731))
const copy = (x) => JSON.parse(JSON.stringify(x))
function seek(t, at) {
  t.seek(at)
  while (t.pending) t.rebuild()
}
function storage() {
  const data = new Map()
  return { setItem: (k, v) => data.set(k, v), getItem: (k) => data.get(k) }
}
test('Comparing from a past hour keeps the old future and isolates all three worlds', () => {
  const t = fresh()
  for (let i = 0; i < 38; i++) t.advance()
  t.rename(0, 'The future')
  seek(t, 15)
  const before = JSON.stringify(t.snapshot()),
    shown = JSON.stringify(t.current)
  const pair = compare(t, 'lean', DAY)
  pair.step(0)
  assert.equal(pair.elapsed, 1)
  pair.step(Infinity)
  const [a, b] = pair.branches
  assert.equal(pair.samples.length, 25)
  assert.equal(a.current.time, 39)
  assert.equal(b.current.time, 39)
  assert.equal(a.current.conditions, undefined)
  assert.equal(b.current.conditions.growth, 0.5)
  assert.notEqual(a.current.tribes[0].name, 'The future')
  assert.notDeepEqual(a.current.groves, b.current.groves)
  assert.equal(JSON.stringify(t.snapshot()), before)
  assert.equal(JSON.stringify(t.current), shown)
  const saved = Timeline.restore(copy(b.snapshot()))
  seek(saved, 14)
  assert.equal(saved.current.conditions, undefined)
  saved.advance()
  assert.deepEqual(saved.current.conditions, b.current.conditions)
  while (saved.current.time < 38) saved.advance()
  const last = copy(saved.current)
  const check = fresh()
  while (check.current.time < 15) check.advance()
  check.choose(b.current.conditions)
  while (check.current.time < 38) check.advance()
  assert.deepEqual(last, copy(check.current))
})
test('Paired control matches uninterrupted simulation including weather and reproduction', () => {
  const t = fresh()
  for (let i = 0; i < 23; i++) t.advance()
  const pair = compare(t, 'identical', DAY)
  pair.step(Infinity)
  for (let i = 0; i < DAY; i++) t.advance()
  for (const b of pair.branches) assert.deepEqual(copy(b.current), copy(t.current))
})
test('Challenge spends only on commit. Rewind, old saves and branching cannot undo decisions', () => {
  const t = fresh(),
    s = storage()
  beginGame(t, 'one', s)
  const before = copy(t.snapshot())
  assert.equal(balance(t), 10)
  assert.throws(() => compare(t, 'lean', DAY))
  assert.throws(() => Timeline.restore(before, 42))
  assert.throws(() => commitDecision(t, 'rich', s))
  assert.equal(balance(t), 10)
  for (let i = 0; i < 10; i++) {
    t.advance()
    commitDecision(t, i % 2 ? 'water' : 'dry', s)
    assert.equal(balance(t), 9 - i)
    assert.throws(() => commitDecision(t, 'fruit', s))
  }
  t.advance()
  assert.throws(() => commitDecision(t, 'fruit', s))
  const older = Timeline.restore(before)
  reconnect(older, s)
  assert.equal(balance(older), 0)
  assert.equal(older.current.conditions, undefined)
  while (older.latest.time < t.latest.time) older.advance()
  assert.deepEqual(copy(older.current), copy(t.current))
  seek(t, 10)
  assert.equal(t.current.conditions.id, 'water')
  assert.equal(balance(t), 0)
  const separate = fresh()
  beginGame(separate, 'two', s)
  assert.equal(balance(separate), 10)
})
test('Storage failures and out-of-date sessions cannot spend or grant a free change', () => {
  const t = fresh(),
    s = storage()
  beginGame(t, 'one', s)
  const other = Timeline.restore(t.snapshot())
  assert.throws(() =>
    commitDecision(t, 'water', {
      ...s,
      setItem() {
        throw Error('Storage full')
      },
    }),
  )
  assert.equal(t.current.conditions, undefined)
  assert.equal(balance(t), 10)
  commitDecision(t, 'water', s)
  assert.throws(() => commitDecision(other, 'fruit', s))
  reconnect(other, s)
  assert.equal(balance(other), 9)
  assert.equal(other.current.conditions.id, 'water')
  for (let i = 0; i <= YEAR; i++) t.advance()
  assert.equal(t.current.conditions, undefined)
})
test('Cosmetic identity survives replay and changing camp without consuming random draws', () => {
  const w = create(731),
    before = JSON.stringify(w)
  const looks = w.people.map((p) => appearance(p, 26))
  assert.equal(new Set(looks.map((a) => a.style)).size, 6)
  assert.equal(new Set(looks.map((a) => a.tunic)).size, 9)
  for (const [index, p] of w.people.entries()) {
    assert.deepEqual(appearance({ ...copy(p), tribe: 2 }, 26), looks[index])
    assert.ok(physique(p, 6).head > physique(p, 25).head)
    assert.notEqual(appearance(p, 63).hair, looks[index].hair)
  }
  const male = { ...w.people[0], sex: 0 },
    female = { ...male, sex: 1 }
  assert.deepEqual(physique(male, 12), physique(female, 12))
  assert.ok(physique(male, 26).shoulders > physique(female, 26).shoulders)
  assert.ok(physique(male, 26).hips < physique(female, 26).hips)
  assert.equal(appearance(female, 17).woman, false)
  assert.equal(appearance(female, 18).woman, true)
  assert.equal(JSON.stringify(w), before)
})
