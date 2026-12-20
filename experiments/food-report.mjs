import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { species, YEAR } from '../src/species.js'

const seeds = [731, 331, 6908, 19, 41, 83, 157, 307, 601]
const rows = readFileSync('docs/food-web.ndjson', 'utf8').trim().split('\n').map(JSON.parse)
const groups = ['packs', 'resident', 'seasonal', 'indirect']
const data = []
assert.equal(rows.length, 7 * 9 * 26)
for (const seed of seeds) {
  const paired = rows.filter((a) => a.seed === seed)
  for (const year of Array.from({ length: 26 }, (_, i) => i)) {
    const samples = paired.filter((a) => a.year === year)
    assert.equal(samples.length, 7)
    assert.equal(new Set(samples.map((a) => a.climate)).size, 1)
    if (!year) for (const a of samples) assert.deepEqual(a.count, samples[0].count)
  }
  for (const founders of [0, 72])
    for (const mode of groups) {
      if (mode === 'indirect' && !founders) continue
      const series = paired.filter((a) => a.mode === mode && a.founders === founders)
      assert.equal(series.length, 26)
      for (const [year, a] of series.entries()) {
        assert.equal(a.year, year)
        assert.equal(a.count.length, species.length)
        assert.ok(a.count.every((n) => Number.isInteger(n) && n >= 0))
        assert.equal(!a.count[7], a.extinct !== null)
        if (!year) assert.equal(a.pop, founders)
        if (!founders)
          assert.equal(
            a.pop + a.meat + a.plants + a.fish + a.hunts + a.days + a.takenByPeople + a.takenByWolves,
            0,
          )
        if (mode !== 'packs') {
          assert.ok(a.arrivals <= a.trips && a.juvenileKills <= a.wolfKills)
          if (mode === 'resident') assert.equal(a.trips, 0)
        }
        if (!year) continue
        const b = series[year - 1]
        b.count.forEach((v, i) => {
          if (!v) assert.equal(a.count[i], 0)
        })
        if (b.extinct !== null) assert.equal(a.extinct, b.extinct)
        for (const k of [
          'days',
          'hungry',
          'meat',
          'plants',
          'fish',
          'hunts',
          'wolfDays',
          'wolfBirths',
          'wolfKills',
          'takenByPeople',
          'takenByWolves',
          'arrivals',
          'trips',
          'grazed',
          'flights',
          'juvenileKills',
        ]) {
          if (k in a) assert.ok(Number.isFinite(a[k]) && a[k] >= b[k], k)
        }
      }
      data.push({
        seed,
        founders,
        mode,
        series: series.map((a) => [
          a.pop,
          ...a.count,
          a.plants,
          a.meat,
          a.fish,
          a.hunts,
          a.wolfKills,
          a.takenByPeople,
          a.takenByWolves,
          a.arrivals ?? 0,
        ]),
      })
    }
}
for (const founders of [0, 72])
  for (const mode of groups) {
    const runs = rows.filter((a) => a.mode === mode && a.founders === founders)
    const end = runs.filter((a) => a.year === 25)
    if (!end.length) continue
    const sum = (k, y = 25) => runs.filter((a) => a.year === y).reduce((n, a) => n + a[k], 0)
    const food = (y) => {
      const [p, m, f] = ['plants', 'meat', 'fish'].map((k) => sum(k) - sum(k, y))
      return [p, m, f].map((n) => ((100 * n) / (p + m + f)).toFixed(2))
    }
    const present = (i) => end.filter((a) => a.count[i] > 0)
    const lengths = end.map((a) => (a.extinct === null ? 25 : a.extinct / YEAR)).sort((a, b) => a - b)
    const richness = end.map((a) => a.count.filter(Boolean).length).sort((a, b) => a - b)
    console.log(
      mode,
      founders,
      JSON.stringify({
        alive: present(7).map((a) => a.seed),
        perSpecies: species.map((_, i) => present(i).length),
        medianObserved: lengths[4],
        meanObserved: lengths.reduce((a, b) => a + b) / 9,
        richness,
        wolfKills: sum('wolfKills'),
        hunts: sum('hunts'),
        ...(mode === 'packs' ? {} : { arrivals: sum('arrivals'), trips: sum('trips') }),
        ...(founders
          ? {
              food: food(0),
              last5: food(20),
              severe: (100 * sum('hungry')) / sum('days'),
              peopleTake: sum('takenByPeople'),
              wolvesTake: sum('takenByWolves'),
            }
          : {}),
      }),
    )
  }
const template = readFileSync('experiments/food-template.html', 'utf8')
writeFileSync(
  'docs/food-web.html',
  template.replace('/*DATA*/null', () =>
    JSON.stringify({ seeds, data, names: species.map((s) => s.name) }).replaceAll('<', '\\u003c'),
  ),
)
