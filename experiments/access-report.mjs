import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { hydrate } from '../src/resources.js'
import { energyBalance } from '../src/nutrition.js'
import { residual } from '../src/reserves.js'

const base = fileURLToPath(new URL('../docs/access/', import.meta.url))
const input = process.argv[2]
const read = (f) => readFileSync(f, 'utf8').trim().split('\n').map(JSON.parse)
const seeds = [731, 331, 6908, 19, 41, 83, 157, 307, 601]
const small = seeds.slice(0, 3)
const design = {
  control: 10,
  spatial: 10,
  range: 2,
  paths: 2,
  controlWild: 5,
  spatialWild: 5,
  winterPathsWild: 5,
  woodlandWild: 10,
  basin: 5,
  basinWild: 5,
}
const checks = ['spatial', 'woodland', 'basin', 'winterPaths']
const keys = Object.keys(design).flatMap((mode) =>
  (mode.startsWith('basin') ? small : seeds).map((seed) => [mode, seed]),
)
const rows = input
  ? keys.flatMap(([m, s]) => read(join(input, 'final', m + '-' + s + '.ndjson')))
  : read(join(base, 'census.ndjson'))
const browse = input
  ? checks.flatMap((m) => small.flatMap((s) => read(join(input, 'browse', m + '-' + s))))
  : read(join(base, 'browse.ndjson'))
const legacy = read(join(base, '../networks/islands.ndjson'))
let index = 0
for (const [mode, seed] of keys) {
  const years = mode === 'spatial' && seed === 731 ? 25 : design[mode]
  let extinct = false
  for (let y = 1; y <= years; y++) {
    const r = rows[index++]
    const wild = mode.endsWith('Wild')
    const ref = legacy.find((t) => t.mode === 'linked' && t.seed === seed && t.y === y)
    assert.deepEqual([r.mode, r.seed, r.y, r.weather], [mode, seed, y, ref.weather])
    assert.equal(r.pop + r.deaths - r.births, wild ? 0 : 72)
    assert.ok(r.wolfKills <= r.wolfAttempts && r.kills <= r.attempts && r.hunger <= r.deaths)
    assert.ok(r.nearHours <= r.packHours && r.starved <= 8 + r.pups && r.wolves <= 8 + r.pups)
    if (extinct) assert.equal(r.wolves, 0)
    extinct = !r.wolves
    if (r.people) assert.ok(r.misses <= r.patchVisits)
    if (mode === 'control' || mode === 'controlWild') {
      const c = wild ? legacy.find((t) => t.mode === 'wild' && t.seed === seed && t.y === y) : ref
      assert.deepEqual(
        [r.pop, r.hunger, r.wolves, r.prey, r.kg],
        [c.pop, c.hunger, c.wolves, c.deer + c.boar, c.kg],
      )
    }
  }
}
assert.equal(index, rows.length)
index = 0
for (const mode of checks)
  for (const seed of small) {
    const row = rows.find((t) => t.mode === mode + 'Wild' && t.seed === seed && t.y === 1)
    for (let day = 0; day <= 375; day += 15) {
      const b = browse[index++]
      assert.deepEqual([b.mode, b.seed, b.day], [mode, seed, Math.min(day, 365)])
      assert.ok(b.near <= b.independent && b.independent <= b.prey)
      if (day === 375)
        assert.deepEqual(
          [b.prey, b.other, b.births],
          [row.prey, row.otherLoss, row.deerBorn + row.boarBorn],
        )
    }
  }
assert.equal(index, browse.length)
const rawSave = readFileSync(join(input || base, 'year25.json'))
const w = hydrate(JSON.parse(rawSave))
const last = rows.find((r) => r.y === 25)
assert.equal(w.time, 25 * 8760 + 8)
assert.equal(w.origin, 731)
assert.equal(w.people.filter((p) => !p.died).length, last.pop)
assert.equal(energyBalance(w), 0)
assert.ok(Math.abs(residual(w)) < 0.1)
const continuation = read(join(input || base, 'continued.ndjson'))
const endSave = readFileSync(join(input || base, 'year50.json'))
const end = hydrate(JSON.parse(endSave))
assert.equal(end.origin, 731)
assert.equal(end.links.mode, 'spatial')
assert.equal(end.time, 50 * 8760 + 8)
assert.equal(continuation.length, 25)
assert.equal(energyBalance(end), 0)
assert.ok(Math.abs(residual(end)) < 0.1)
// The CLI exports annual group counts and species. The final pedigree
// retains dates and causes, so it also yields the age and death series.
const extra = continuation.map((r, j) => {
  const y = 26 + j,
    at = y * 8760 + 8
  assert.equal(r.year, y)
  const alive = end.people.filter((p) => p.born <= at && (!p.died || p.died > at))
  const lost = end.people.filter((p) => p.died && p.died <= at)
  assert.equal(alive.length, 72 + r.births - r.deaths)
  assert.equal(lost.length, r.deaths)
  assert.equal(
    alive.length,
    r.groups.reduce((a, b) => a + b, 0),
  )
  assert.equal(r.species[7], 0)
  return {
    mode: 'spatial',
    seed: 731,
    y,
    pop: alive.length,
    children: alive.filter((p) => at - p.born < 15 * 8760).length,
    hunger: lost.filter((p) => p.reason === 'Hunger').length,
    prey: r.species[0] + r.species[1],
    wolves: r.species[7],
  }
})
if (input) {
  const lines = (data) => data.map((r) => JSON.stringify(r)).join('\n') + '\n'
  writeFileSync(join(base, 'year25.json'), rawSave)
  writeFileSync(join(base, 'year50.json'), endSave)
  writeFileSync(join(base, 'continued.ndjson'), lines(continuation))
  writeFileSync(join(base, 'census.ndjson'), lines(rows))
  writeFileSync(join(base, 'browse.ndjson'), lines(browse))
}
const template = readFileSync(new URL('access-report.html', import.meta.url), 'utf8')
assert.ok(template.includes('/*DATA*/ null'))
const slim = rows.map(
  ({
    mode,
    seed,
    y,
    pop,
    children,
    hunger,
    prey,
    wolves,
    adultHours,
    humanKm,
    wolfHours,
    wolfKm,
    packHours,
    wolfKills,
    wolfAttempts,
    kills,
    attempts,
    expense,
    personHours,
    meat,
    fish,
    plant,
    patchVisits,
    misses,
  }) => ({
    mode,
    seed,
    y,
    pop,
    children,
    hunger,
    prey,
    wolves,
    adultHours,
    humanKm,
    wolfHours,
    wolfKm,
    packHours,
    wolfKills,
    wolfAttempts,
    kills,
    attempts,
    expense,
    personHours,
    meat,
    fish,
    plant,
    patchVisits,
    misses,
  }),
)
writeFileSync(
  join(base, 'index.html'),
  template.replace('/*DATA*/ null', JSON.stringify({ rows: slim.concat(extra), browse })),
)
console.log(
  keys.length,
  'histories,',
  rows.length + extra.length,
  'years,',
  browse.length,
  'forage snapshots',
)
