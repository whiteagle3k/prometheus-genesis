// Observe the no-people runs without consuming random draws or changing decisions.
import { create, tick, YEAR, DAY } from '../src/world.js'
import { dist } from '../src/island.js'
import { month, breedingYear, species } from '../src/species.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const controls = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const kind = 7
assert.equal(species[kind].name, 'Gray wolf')
const results = []
for (const { seed, start, history } of controls.results) {
  if (!start) continue
  const w = create(seed, 12, { climate: true, demography: true })
  w.people = []
  for (const c of w.tribes) c.fire = c.size = c.water = c.food = c.wood = 0
  const retained = [0, 0]
  w.animals = w.animals.filter((a) => a.kind !== kind || retained[a.sex]++ < start / 2)
  w.wildlife[kind].initial = start
  const group = () => w.animals.filter((a) => a.kind === kind && !a.dead)
  const losses = [],
    seasons = []
  const totals = {},
    blocked = {}
  const births = []
  function availability(pack, at, ignorePrey = false) {
    const n = w.animals.filter((a) => !a.dead && a.kind < 6 && a.kind !== 3).length
    if (pack.length === 0) return 'empty'
    if (pack.some((a) => a.pregnancy || a.cycle === breedingYear(at))) return 'alreadyBred'
    if (pack.length >= species[kind].capacity) return 'capacity'
    if (!ignorePrey && n <= pack.length * 22) return 'preyThreshold'
    const f = pack.filter((a) => a.sex && a.canMate(at)),
      m = pack.filter((a) => !a.sex && a.canMate(at))
    if (!f.length || !m.length) return 'missingEligibleSex'
    const pairs = f.flatMap((a) => m.filter((b) => a.accepts({ time: at }, b)).map((b) => dist(a, b)))
    if (!pairs.length) return 'kinship'
    if (Math.min(...pairs) >= 48) return 'beyondRange'
    return 'candidate'
  }
  for (let y = 1; y < history.length; y++) {
    const reasons = {}
    for (let i = 0; i < YEAR; i++) {
      const pack = group()
      const at = w.time + 1
      if (at % DAY === 0 && month(at) <= 3 && pack.length) {
        const reason = availability(pack, at)
        if (reason === 'preyThreshold') {
          const secondary = availability(pack, at, true)
          blocked[secondary] = (blocked[secondary] ?? 0) + 1
        }
        reasons[reason] = (reasons[reason] ?? 0) + 1
        totals[reason] = (totals[reason] ?? 0) + 1
      }
      tick(w)
      for (const a of pack) {
        if (a.dead) {
          assert.ok(w.time >= a.end || a.condition <= 0)
          losses.push({
            id: a.uid,
            generation: a.generation,
            born: a.born,
            died: w.time,
            cause: a.condition <= 0 ? 'condition' : 'age',
            adult: a.adult(w.time),
          })
        }
        if (a.pregnancy && a.pregnancy.due - Math.round((YEAR * a.pregnancy.days) / 365) === w.time)
          births.push({
            dam: a.uid,
            sire: a.pregnancy.sire.uid,
            at: w.time,
            due: a.pregnancy.due,
            count: a.pregnancy.count,
          })
      }
    }
    const pack = group()
    assert.equal(pack.length, history[y][kind])
    seasons.push({
      year: y,
      alive: pack.length,
      adult: pack.filter((a) => a.adult(w.time)).length,
      born: w.wildlife[kind].born,
      reasons,
    })
    if (pack.length === 0) break
  }
  assert.equal(losses.length, w.wildlife[kind].lost)
  assert.equal(
    Object.values(blocked).reduce((a, b) => a + b, 0),
    totals.preyThreshold ?? 0,
  )
  results.push({ seed, start, totals, blocked, seasons, losses, conceptions: births })
  console.error(
    seed,
    start,
    'litters',
    births.length,
    'deaths',
    losses.length,
    'low condition',
    losses.filter((a) => a.cause === 'condition').length,
    'mature offspring',
    losses.filter((a) => a.generation > 1 && a.adult).length,
    JSON.stringify(totals),
  )
}
console.log(JSON.stringify(results))
