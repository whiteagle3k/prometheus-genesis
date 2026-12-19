import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { match, fixture, lineup, commit, beforeHour, scoreHour } from '../src/race.js'

const world = (seed = 731) =>
  create(seed, 12, { climate: true, demography: true, audit: true, trace: true })
function play(seed, side, orders, boost) {
  const w = world(seed),
    game = match(w, fixture(w)[side])
  for (let i = 0; i < 3; i++) {
    const { ours, bot, triple } = lineup(w, game)
    assert.ok(ours.length === 3)
    const pick = ours[orders[i]]
    commit(w, game, pick.id, i === boost)
    const leg = game.rounds[i]
    assert.equal(leg.stars[1], bot.id)
    assert.equal(leg.mult[1], triple ? 3 : 2)
    for (let j = 0; j < 4; j++) {
      const before = beforeHour(w, game)
      tick(w)
      const events = scoreHour(w, game, before)
      for (const side of [0, 1]) {
        const ledger = w.tribes[game.camps[side]].ledger
        const delta = ['fruit', 'fish', 'meat'].reduce(
          (n, k) => n + (ledger[k] || 0) - (before[side].ledger[k] || 0),
          0,
        )
        const saved = events.filter((e) => e.side === side).reduce((n, e) => n + e.kept, 0)
        assert.equal(saved, delta)
      }
    }
  }
  assert.equal(w.time, 20)
  assert.equal(game.rounds.length, 3)
  for (const i of [0, 1]) {
    assert.equal(game.rounds.filter((r) => r.mult[i] === 3).length, 1)
    assert.equal(
      game.scores[i],
      game.rounds.reduce((n, r) => n + r.points[i], 0),
    )
  }
  return { w, game }
}
test('A one-point comeback can become a loss on the same island, without changing its history', () => {
  const win = play(731, 0, [0, 0, 0], 1)
  const loss = play(731, 0, [0, 0, 0], 0)
  assert.deepEqual(
    win.game.rounds.map((r) => r.points),
    [
      [0, 15],
      [28, 6],
      [10, 16],
    ],
  )
  assert.deepEqual(win.game.scores, [38, 37])
  assert.deepEqual(loss.game.scores, [31, 37])
  const control = world()
  for (let i = 0; i < 12; i++) tick(control)
  assert.deepEqual(win.w, control)
  assert.deepEqual(loss.w, control)
})
test('Choice lock, hour ownership, rival eligibility and one triple per match', () => {
  const w = world(),
    game = match(w, 2)
  const { ours, bot } = lineup(w, game)
  assert.throws(() => commit(w, game, bot.id, true))
  commit(w, game, ours[0].id, true)
  assert.throws(() => commit(w, game, ours[1].id, false))
  for (let i = 0; i < 4; i++) {
    const b = beforeHour(w, game)
    tick(w)
    scoreHour(w, game, b)
    assert.throws(() => scoreHour(w, game, b))
  }
  assert.throws(() => commit(w, game, lineup(w, game).ours[0].id, true))
})
test('Only kept portions count, even for simultaneous returns and a full store', () => {
  const w = world(),
    game = match(w, 2)
  const [p, q] = lineup(w, game).ours
  commit(w, game, p.id, true)
  for (const a of [p, q]) Object.assign(a, { action: 'home', cargo: 'meat', load: 5 })
  const before = beforeHour(w, game)
  for (const a of [p, q]) Object.assign(a, { load: 0, cargo: null })
  w.time++
  w.tribes[2].ledger.meat += 3
  scoreHour(w, game, before)
  assert.deepEqual(game.scores, [9, 0])
})
test('All deliveries match both ledgers on new islands and both sides of the tutorial', () => {
  for (const seed of [731, 1, 7, 41, 83, 601, 6908, 4294967295]) {
    for (const side of [0, 1]) play(seed, side, [2, 1, 0], 2)
  }
})
