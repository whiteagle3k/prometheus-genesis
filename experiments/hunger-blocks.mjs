// Sample three daily censuses together so that consecutive hunger is observable.
import assert from 'node:assert/strict'
import { create, DAY, YEAR, tick, season } from '../src/world.js'
import { defaultSetup } from '../src/scenarios.js'

const sets = {
  fit: [731, 331, 6908, 19, 41, 83, 157, 307, 601, 112, 262, 402, 568, 772, 844, 944, 1146, 1252],
  test: [3801, 3802, 3803, 3804, 3805, 3806, 3807, 3808, 3809],
}
assert.equal(new Set(Object.values(sets).flat()).size, 27)
const part = process.argv[2]
assert.ok(sets[part], 'Choose fit or test')
const runs = []
for (const seed of sets[part]) {
  const w = create(seed, 12, {
    setup: defaultSetup(),
    climate: true,
    demography: true,
    innovation: true,
    specialize: true,
  })
  const history = new Map(),
    rows = []
  let incomplete = 0
  for (let block = 0; block < (5 * YEAR) / (3 * DAY); block++) {
    const camps = w.tribes
      .filter((c) => c.size && c.closed == null)
      .map((c) => ({
        c,
        size: c.size,
        food: c.food,
        before: c.ledger.hungryDays,
        days: c.ledger.monitored,
        previous: history.get(c.id) ?? -1,
        quarter: season(w),
      }))
    for (let i = 0; i < 3 * DAY; i++) tick(w)
    for (const { c, size, food, before, days, previous, quarter } of camps) {
      if (c.ledger.monitored - days !== 3) {
        incomplete++
        history.delete(c.id)
        continue
      }
      const count = c.ledger.hungryDays - before
      assert.ok(count >= 0 && count <= 3)
      rows.push([block, c.id, size, food, previous, quarter, count])
      history.set(c.id, count)
    }
  }
  runs.push({ seed, incomplete, rows })
}
console.log(
  JSON.stringify({
    part,
    columns: ['block', 'camp', 'size', 'food', 'previous', 'season', 'hungryDays'],
    runs,
  }),
)
