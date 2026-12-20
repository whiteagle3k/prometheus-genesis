import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { cases } from './census.mjs'

const [input, output] = process.argv.slice(2)
const records = readFileSync(input, 'utf8')
  .trim()
  .split('\n')
  .map((line) => JSON.parse(line))
const seeds = Array.from({ length: 12 }, (_, i) => 21001 + 7919 * i)
const summary = {}
const sum = (a) => a.reduce((x, y) => x + y, 0)
const median = (a) => {
  const s = a.toSorted((x, y) => x - y)
  return (s[Math.floor(s.length / 2)] + s[Math.floor((s.length - 1) / 2)]) / 2
}
const stats = (a) => [median(a), Math.min(...a), Math.max(...a)]
const index = new Map(
  records.map((row) => [[row.name, row.profile, row.year, row.seed].join('/'), row]),
)
assert.equal(index.size, records.length)
let used = 0
for (const [name, { observations, year: start, sizes }] of Object.entries(cases)) {
  const thule = name === 'thule'
  const end = Math.max(...Object.keys(observations))
  const profiles = [
    'game',
    'structured',
    ...(thule ? ['coast-1', 'coast-2', 'coast-4', 'coast-8'] : []),
  ]
  const fit = {},
    test = {},
    series = {}
  const observed = Object.keys(observations)
    .map(Number)
    .filter((y) => y !== start)
  const early = thule ? observed.filter((y) => y <= 1927) : []
  const late = observed.filter((y) => !early.includes(y))
  const mae = (ys, predict) => sum(ys.map((y) => Math.abs(predict(y) - observations[y]))) / ys.length
  test.constant = mae(late, () => observations[start])
  for (const profile of profiles) {
    const seriesByYear = {}
    const prior = new Map()
    for (let year = start; year <= end; year++) {
      const all = seeds.map((seed) => {
        const r = index.get([name, profile, year, seed].join('/'))
        assert.ok(r, [name, profile, year, seed].join('/'))
        used++
        for (const [key, value] of Object.entries(r)) {
          if (key === 'name' || key === 'profile') continue
          for (const v of [value].flat()) assert.ok(Number.isFinite(v) && v >= 0, key)
        }
        if (year === start) {
          assert.equal(r.people, observations[start])
          assert.equal(r.camps, sizes.length)
          assert.equal(r.births + r.deaths, 0)
        }
        for (const metric of [
          'births',
          'deaths',
          'lessons',
          'discoveries',
          'hungry',
          'observed',
          'meat',
          'fish',
          'plants',
        ])
          assert.ok(r[metric] >= (prior.get(seed)?.[metric] ?? 0), metric)
        assert.equal(r.people, observations[start] + r.births - r.deaths)
        assert.ok(
          r.camps <= r.people && r.signals <= r.people && r.hungry <= r.observed && r.discoveries <= 8,
        )
        for (const age of ['age1', 'age5']) assert.ok(r[age][0] <= r[age][1] && r[age][1] <= r.births)
        if (profile.startsWith('coast-'))
          assert.ok(r.marine <= r.catches * 6 && r.catches <= r.attempts)
        if (name === 'pitcairn') assert.ok(r.maleFounders <= r.people)
        prior.set(seed, r)
        return r
      })
      const rows = thule ? all.slice(4) : all
      const column = (k) => rows.map((r) => r[k] ?? 0)
      const metrics = Object.fromEntries(
        [
          'people',
          'births',
          'deaths',
          'camps',
          'lessons',
          'discoveries',
          'signals',
          'maleFounders',
        ].map((k) => [k, stats(column(k))]),
      )
      const survival = (k) => [0, 1].map((i) => sum(rows.map((r) => r[k][i])))
      const food = sum(['fish', 'meat', 'plants', 'marine'].map((k) => sum(column(k))))
      seriesByYear[year] = {
        ...metrics,
        age1: survival('age1'),
        age5: survival('age5'),
        food,
        marine: sum(column('marine')),
        hungry: sum(column('hungry')),
        days: sum(column('observed')),
        fitPeople: thule ? median(all.slice(0, 4).map((r) => r.people)) : null,
      }
    }
    if (thule && profile !== 'game') fit[profile] = mae(early, (y) => seriesByYear[y].fitPeople)
    test[profile] = mae(late, (y) => seriesByYear[y].people[0])
    series[profile] = seriesByYear
  }
  const selected = thule ? Object.keys(fit).sort((a, b) => fit[a] - fit[b])[0] : 'structured'
  summary[name] = {
    start,
    end,
    observations,
    early,
    late,
    fit,
    test,
    selected,
    series,
    n: thule ? 8 : 12,
  }
  console.log(name, { fit, test, selected })
  for (const profile of new Set(['game', 'structured', selected])) {
    const s = series[profile]
    console.log(
      profile,
      late.map((y) => [y, s[y].people]),
      s[end],
      name === 'pitcairn' ? s[1800].maleFounders : '',
    )
  }
}
assert.equal(used, records.length)
const template = readFileSync(new URL('./communities.html', import.meta.url), 'utf8')
assert.ok(template.includes('/*DATA*/null'))
writeFileSync(
  output,
  template.replace('/*DATA*/null', () => JSON.stringify(summary).replaceAll('<', '\\u003c')),
)
console.log('Verified', used, 'annual records')
