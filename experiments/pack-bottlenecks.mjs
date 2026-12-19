// Observe loss of all possible breeding pairs without consuming any random draws.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { create, tick, YEAR, DAY } from '../src/world.js'
import { species } from '../src/species.js'
import { WOLF } from '../src/wolves.js'

const trials = readFileSync('docs/wolf-trials.ndjson', 'utf8').trim().split('\n').map(JSON.parse)
const mode = process.argv[2]
assert.ok(['packs', 'inhabited', 'prey-capacity'].includes(mode))
const prey = (k) => k < 6 && k !== 3
if (mode === 'prey-capacity') for (const [k, s] of species.entries()) if (prey(k)) s.capacity *= 2

// Include pups of both sexes. Ignore distance, social rules, condition and age.
// A pregnancy can introduce a future partner, so wait for the outcome.
function constraint(group) {
  if (group.some((a) => a.pregnancy)) return null
  if (!group.length) return 'none left'
  if (group.length === 1) return 'one left'
  const dams = group.filter((a) => a.sex),
    sires = group.filter((a) => !a.sex)
  if (!dams.length || !sires.length) return 'one sex'
  if (
    dams.every((a) =>
      sires.every(
        (b) =>
          a.parents.includes(b.uid) ||
          b.parents.includes(a.uid) ||
          a.parents.some((id) => b.parents.includes(id)),
      ),
    )
  )
    return 'close kin'
  return null
}
for (const { seed, history } of trials.filter((r) => r.mode === mode)) {
  const w = create(seed, 12, { climate: true, demography: true, packs: true })
  if (mode !== 'inhabited') {
    w.people = []
    for (const c of w.tribes) c.fire = c.size = c.water = c.food = c.wood = 0
  }
  const pack = () => w.animals.filter((a) => !a.dead && a.kind === WOLF)
  const state = (group) => ({
    hour: w.time - 8,
    wolves: group.length,
    females: group.filter((a) => a.sex).length,
    births: w.wildlife[WOLF].born,
    prey: w.animals.filter((a) => !a.dead && prey(a.kind)).length,
    members: group.map((a) => [a.uid, a.sex, ...a.parents]),
  })
  let stranded = null,
    empty = null,
    latestLitter = null
  let births = 0
  for (const y of history) {
    if (y.year)
      for (let h = 0; h < YEAR; h++) {
        tick(w)
        if (w.wildlife[WOLF].born !== births) {
          assert.ok(!stranded)
          latestLitter = state(pack())
          births = w.wildlife[WOLF].born
        }
        if (w.time % DAY || empty) continue
        const group = pack()
        const reason = constraint(group)
        if (reason && !stranded) stranded = { reason, ...state(group) }
        if (!group.length) empty = state(group)
      }
    assert.equal(w.climate.seed, y.weather)
    assert.deepEqual(
      w.wildlife.map((s) => s.initial + s.born - s.hunted - s.lost),
      y.counts,
    )
    assert.deepEqual(w.packs.kills, y.kills)
    assert.deepEqual(w.packs.meat, y.meat)
    assert.equal(w.wildlife[WOLF].born, y.born)
    if (empty) break
  }
  console.error(
    mode,
    seed,
    stranded?.reason,
    stranded?.wolves,
    empty ? ((empty.hour - stranded.hour) / YEAR).toFixed(2) : 'still alive',
  )
  console.log(JSON.stringify({ mode, seed, latestLitter, stranded, empty }))
}
