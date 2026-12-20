import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const seeds = [731, 331, 6908, 19, 41, 83, 157, 307, 601]
const modes = ['regional', 'full', 'compact', 'settled', 'fresh', 'hostile', 'wild']
const input = process.argv[2]
const out = new URL('../docs/seasons/', import.meta.url)
mkdirSync(out, { recursive: true })
const raw = new URL('observations.ndjson', out)
const parse = (file) =>
  readFileSync(file, 'utf8')
    .trim()
    .split('\n')
    .map((s) => JSON.parse(s))
const rows = input
  ? modes.flatMap((mode) => seeds.flatMap((seed) => parse(join(input, mode + '-' + seed + '.ndjson'))))
  : parse(raw)
const archive = parse(new URL('../docs/annual/observations.ndjson', import.meta.url)).filter(
  (r) => r.mode === 'full' && r.day <= 1825,
)
const climate = new Map()
let index = 0,
  years = 0
for (const mode of modes)
  for (const seed of seeds) {
    const length = mode === 'regional' ? (seed === 731 ? 100 : 10) : 5
    years += length
    for (const day of [30, 92, 184, 275, 330, ...Array.from({ length }, (_, i) => (i + 1) * 365)]) {
      const r = rows[index++]
      assert.deepEqual([r.mode, r.seed, r.day], [mode, seed, day])
      if (mode === 'full')
        assert.deepEqual(
          r,
          archive.find((a) => a.seed === seed && a.day === day),
        )
      const key = seed + '-' + day
      if (climate.has(key)) assert.equal(r.weather, climate.get(key))
      climate.set(key, r.weather)
      assert.equal(
        r.pop + Object.values(r.deaths).reduce((a, b) => a + b, 0),
        (mode === 'wild' ? 0 : 72) + r.births,
      )
      assert.equal(r.cut, r.carried + r.deliveredKg + r.stranded + r.transitLoss)
      if (mode !== 'full') {
        const f = r.region
        assert.equal(f.saved, f.cached + f.retrieved + f.rot)
        assert.equal(
          f.moves,
          f.moveDays.reduce((a, b) => a + b, 0),
        )
        assert.equal(f.mode, mode === 'wild' ? 'regional' : mode)
        assert.ok(f.disputes >= f.defused)
        if (mode === 'settled') assert.equal(f.moves, 0)
        if (mode === 'fresh') assert.equal(f.saved, 0)
      }
    }
  }
assert.equal(index, rows.length)
const slim = rows.map(
  ({ mode, seed, day, pop, animals, camps, births, deaths, region: f, innovations, lessons }) => ({
    mode,
    seed,
    day,
    people: pop,
    wolves: animals[7],
    deer: animals[0],
    boar: animals[1],
    camps,
    births,
    hunger: deaths.Hunger || 0,
    clash: deaths.Clash || 0,
    moves: f?.moves || 0,
    saved: f?.saved || 0,
    retrieved: f?.retrieved || 0,
    rot: f?.rot || 0,
    cached: f?.cached || 0,
    innovations,
    lessons,
  }),
)
const marker = '/*CENSUS*/ null'
const template = readFileSync(new URL('./seasons-report.html', import.meta.url), 'utf8')
assert.ok(template.includes(marker))
if (input) writeFileSync(raw, rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
writeFileSync(new URL('index.html', out), template.replace(marker, JSON.stringify(slim)))
console.log(
  seeds.length * modes.length,
  'runs,',
  years,
  'island-years,',
  rows.length,
  'records. All 90 baseline observations match the archive.',
)
