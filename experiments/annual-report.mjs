import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const seeds = [731, 331, 6908, 19, 41, 83, 157, 307, 601]
const modes = ['calendar', 'winter', 'hunt', 'haul', 'packs', 'full', 'empty']
const dir = new URL('../docs/annual/', import.meta.url)
const input = process.argv[2]
const raw = new URL('observations.ndjson', dir)
const read = (f) =>
  readFileSync(f, 'utf8')
    .trim()
    .split('\n')
    .map((s) => JSON.parse(s))
const rows = input
  ? modes.flatMap((m) => seeds.flatMap((s) => read(join(input, 'annual-' + m + '-' + s + '.ndjson'))))
  : read(raw)
const records = {}
const climate = new Map()
const total = (a) => a.reduce((x, v) => x + v, 0)
const median = (a) => a.sort((a, b) => a - b)[Math.floor(a.length / 2)]
let i = 0
for (const mode of modes) {
  const groups = {}
  for (const seed of seeds) {
    const years = mode === 'full' && seed === 731 ? 100 : ['full', 'empty'].includes(mode) ? 25 : 10
    for (const day of [
      30,
      92,
      184,
      275,
      330,
      ...Array.from({ length: years }, (_, k) => (k + 1) * 365),
    ]) {
      const r = rows[i++]
      assert.deepEqual([r.mode, r.seed, r.day], [mode, seed, day])
      const key = seed + '-' + day
      if (climate.has(key)) assert.equal(r.weather, climate.get(key))
      climate.set(key, r.weather)
      assert.equal(r.cut, r.carried + r.deliveredKg + r.stranded + r.transitLoss)
      assert.equal(r.delivered[1] + r.spillKcal, 1540 * r.deliveredKg)
      assert.equal(r.pop + total(Object.values(r.deaths)), (mode === 'empty' ? 0 : 72) + r.births)
      ;(groups[day] ??= []).push(r)
    }
  }
  function summarize([d, g]) {
    const sum = (fn) => total(g.map(fn))
    const stats = (fn) => [
      median(g.map(fn)),
      g.filter(fn).length,
      Math.min(...g.map(fn)),
      Math.max(...g.map(fn)),
    ]
    const out = {
      day: +d,
      n: g.length,
      people: stats((x) => x.pop),
      deer: stats((x) => x.animals[0]),
      boar: stats((x) => x.animals[1]),
      wolves: stats((x) => x.animals[7]),
    }
    for (const k of [
      'cut',
      'deliveredKg',
      'carried',
      'stranded',
      'transitLoss',
      'hunts',
      'attempts',
      'teamKills',
      'ambushes',
      'pairings',
      'dispersals',
      'newPacks',
      'pups',
      'births',
      'innovations',
      'driedKcal',
    ])
      out[k] = sum((r) => r[k])
    for (const k of ['Hunger', 'Clash']) out[k] = sum((r) => r.deaths[k] || 0)
    out.created = sum((r) => r.humanKill.created)
    out.spoiled = sum((r) => r.humanKill.spoiled)
    return out
  }
  records[mode] = Object.entries(groups).map(summarize)
  if (mode === 'full') records.island = Object.entries(groups).map(([d, g]) => summarize([d, [g[0]]]))
  console.log(mode, JSON.stringify(records[mode].find((r) => r.day === 365)))
}
assert.equal(i, rows.length)
const template = readFileSync(new URL('./annual-report.html', import.meta.url), 'utf8')
const marker = '/*DATA*/ null'
assert.ok(template.includes(marker))
if (input) writeFileSync(raw, rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
writeFileSync(new URL('index.html', dir), template.replace(marker, JSON.stringify(records)))
console.log(i, 'censuses verified')
