import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { fieldMeatKcal } from '../src/calibration.js'

const base = new URL('../docs/networks/', import.meta.url)
const file = (name) => new URL(name, base)
const read = (f) => readFileSync(f, 'utf8').trim().split('\n').map(JSON.parse)
const seeds = [731, 331, 6908, 19, 41, 83, 157, 307, 601]
const models = {
  linked: 10,
  packs: 10,
  valley: 5,
  wild: 5,
  graze: 5,
  reserve: 5,
  valleys: 10,
  growthWild: 10,
  priorityWild: 10,
}
const raw = file('islands.ndjson')
const root = process.argv[2]
const data = root
  ? Object.keys(models).flatMap((mode) =>
      seeds.flatMap((seed) => read(join(root, mode + '-' + seed + '.ndjson'))),
    )
  : read(raw)
const archive = read(new URL('../docs/seasons/observations.ndjson', import.meta.url))
const weather = new Map(
  archive
    .filter((r) => r.mode === 'regional' && r.day % 365 === 0)
    .map((r) => [r.seed + '-' + r.day / 365, r.weather]),
)
let i = 0
for (const [mode, years] of Object.entries(models))
  for (const seed of seeds) {
    const length = mode === 'linked' && seed === 731 ? 50 : years
    let extinct = false
    for (let y = 1; y <= length; y++) {
      const r = data[i++]
      assert.deepEqual(
        [r.mode, r.seed, r.y, r.weather],
        [mode, seed, y, weather.get(seed + '-' + y)],
      )
      assert.equal(
        r.pop + r.deaths - r.births,
        ['linked', 'packs', 'valley'].includes(mode) ? 72 : 0,
      )
      assert.ok(r.cross <= r.births && r.settled <= r.trips)
      const b = r.budget
      assert.equal(r.kg * fieldMeatKcal, b.eaten)
      assert.equal(r.wolves + b.early + b.age + b.starved + b.orphaned, 8 + r.pups)
      if (extinct) assert.equal(r.wolves, 0)
      extinct = r.wolves === 0
    }
  }
assert.equal(i, data.length)
const traces = read(file('last-packs.ndjson'))
const endings = {}
for (const name of ['wild', 'growthWild']) {
  const finals = traces.filter((t) => t.name === name && t.last)
  assert.equal(finals.length, seeds.length)
  for (const seed of seeds) {
    const t = finals.find((t) => t.seed === seed)
    assert.equal(t.trail.length, 14)
    assert.equal(t.total, data.filter((r) => r.mode === name && r.seed === seed).at(-1).kg)
    for (const day of t.trail) {
      assert.ok(day.fed >= 0 && day.kills <= day.attempts)
      assert.ok(
        day.withinTerritory <= day.inRange && day.inRange <= day.adultHours && day.adultHours <= 24,
      )
    }
  }
  const median = (fn) => finals.map(fn).sort((a, b) => a - b)[4]
  const sum = (rows, key) => rows.reduce((s, r) => s + r[key], 0)
  const hours = finals.flatMap((t) => t.trail)
  endings[name] = {
    intake: median((t) => sum(t.trail, 'fed') / sum(t.trail, 'n')).toFixed(2),
    empty: median((t) => t.trail.filter((d) => !d.fed).length),
    prey: median((t) => t.trail.at(-1).prey),
    far: finals.filter((t) => !t.trail.at(-1).near).length,
    days: median((t) => t.day),
    range: Math.round((100 * sum(hours, 'inRange')) / sum(hours, 'adultHours')),
    kills: sum(hours, 'kills'),
    attempts: sum(hours, 'attempts'),
  }
}
const runs = read(file('isolates.ndjson'))
const cells = []
for (const n of [24, 48, 72, 108, 150, 216])
  for (const rate of [0.5, 0.65])
    for (const exchange of [0, 0.5, 1]) {
      const group = runs.filter((r) => r.n === n && r.rate === rate && r.exchange === exchange)
      assert.equal(group.length, 100)
      assert.equal(new Set(group.map((r) => r.seed)).size, 100)
      for (const [index, y] of [25, 50, 100, 200, 400].entries()) {
        const rows = group.map((r) => r.checkpoints[index])
        for (const [j, [pop, kids, births, cross, variants]] of rows.entries()) {
          assert.ok(kids <= pop && cross <= births && variants <= 2 * Math.min(n, pop))
          assert.equal(!pop, !!group[j].dead && group[j].dead <= y)
          if (!exchange) assert.equal(cross, 0)
        }
        cells.push({
          n,
          rate,
          exchange,
          y,
          alive: rows.filter((r) => r[0]).length,
          young: rows.filter((r) => r[1]).length,
        })
      }
    }
assert.equal(runs.length, 3600)
const slim = data.map(
  ({
    mode,
    seed,
    y,
    pop,
    cross,
    births,
    wolves,
    deer,
    boar,
    camps,
    children,
    local,
    away,
    hunger,
    budget,
  }) => ({
    mode,
    seed,
    y,
    pop,
    cross,
    births,
    wolves,
    deer,
    boar,
    camps,
    children,
    local,
    away,
    hunger,
    starved: budget.starved,
  }),
)
const template = readFileSync(new URL('network-report.html', import.meta.url), 'utf8')
assert.ok(template.includes('/*DATA*/ null'))
if (root) writeFileSync(raw, data.map((r) => JSON.stringify(r)).join('\n') + '\n')
writeFileSync(
  file('index.html'),
  template
    .replace(/\{\{(wild|growthWild)\.(\w+)\}\}/g, (_, mode, key) => {
      assert.ok(Object.hasOwn(endings[mode], key))
      return endings[mode][key].toLocaleString('en-US')
    })
    .replace('/*DATA*/ null', JSON.stringify({ cells, rows: slim })),
)
console.log(data.length, 'hourly-model island-years;', runs.length, 'annual projections')
