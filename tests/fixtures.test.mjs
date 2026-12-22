import test from 'node:test'
import assert from 'node:assert/strict'
import { tutorial, schedule, rematches } from '../src/fixtures.js'
import { matchWorld, distanceHome, fixture, lineup, match } from '../src/race.js'
import { playable, rateMatch } from '../experiments/race-catalog.mjs'
test('Every real match offers winning and losing choices in the last round, for either side', () => {
  assert.equal(matchWorld(tutorial).avoidCamps, true)
  assert.equal(rematches.length, 27)
  assert.equal(new Set([tutorial, ...rematches]).size, 28)
  for (const seed of [tutorial, ...rematches]) {
    const scores = rateMatch(seed)
    assert.ok(playable(scores), String(seed))
    for (const side of scores) assert.equal(side.wins + side.losses + side.ties, 108)
  }
  assert.equal(playable(rateMatch(2922)), false)
})
test('In the tutorial the short fish run can turn a loss into a win before dusk', () => {
  const [{ rounds, bot }] = rateMatch(tutorial)
  const base = rounds.reduce((sum, r) => sum + r.base, 0)
  // Double the first runner in the first two legs, save the triple for the last.
  const score = base + rounds[0].options[0] + rounds[1].options[0]
  assert.deepEqual(rounds[2].options.map(kept => score + 2 * kept - bot), [-2, -2, 2])
})
test('A rematch uses a fresh draw until the full selection is exhausted', () => {
  const next = schedule(),
    a = rematches.map(next),
    b = rematches.map(next)
  for (const values of [a, b]) assert.deepEqual(new Set(values), new Set(rematches))
  assert.notEqual(a.at(-1), b[0])
})
test('A candidate with no assigned bed still has a destination', () => {
  const w = matchWorld(tutorial)
  for (const p of w.people) p.bed = null
  const { ours } = lineup(w, match(w, fixture(w)[0]))
  for (const p of ours) assert.ok(Number.isFinite(distanceHome(w, p)))
})
