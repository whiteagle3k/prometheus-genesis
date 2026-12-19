// Run matched trials against fixed weather. Rows count completed years.
import { create, tick, YEAR } from '../src/world.js'
import { strict as assert } from 'node:assert'
const years = Number(process.argv[2] || 50)
const seeds = process.argv.slice(3).map(Number)
if (!seeds.length) seeds.push(731, 331, 6908)
assert.ok(Number.isInteger(years) && years > 0)
assert.ok(seeds.every(Number.isSafeInteger) && new Set(seeds).size === seeds.length)
const reports = []
for (const seed of seeds) {
  const worlds = [false, true].map((field) => create(seed, 12, { field, climate: true }))
  const [control, trial] = worlds
  assert.deepEqual(control.people, trial.people)
  assert.deepEqual(control.animals, trial.animals)
  assert.deepEqual(
    control.groves.map((g) => [g.x, g.z, g.amount]),
    trial.groves.map((g) => [g.x, g.z, g.amount]),
  )
  const peaks = [72, 72],
    personYears = [0, 0]
  for (let i = 0; i < years * YEAR; i++) {
    for (const w of worlds) tick(w)
    if (control.time % 24 === 0) {
      assert.equal(control.weather, trial.weather)
      assert.equal(control.harvest, trial.harvest)
      worlds.forEach((w, j) => {
        const n = w.people.length - w.counts.deaths
        peaks[j] = Math.max(peaks[j], n)
        personYears[j] += n / 48
      })
    }
  }
  const pair = worlds.map((w, j) => {
    const n = w.people.length - w.counts.deaths
    const total = (key) => w.tribes.reduce((s, c) => s + c.ledger[key], 0)
    assert.equal(n, 72 + w.counts.births - w.counts.deaths)
    assert.equal(
      n,
      w.tribes.reduce((sum, c) => sum + c.size, 0),
    )
    if (w.field) {
      const f = w.field
      assert.ok(w.groves.every((g) => g.soil >= 0 && g.soil <= 8))
      assert.ok(
        Math.abs(
          w.groves.reduce((s, g) => s + g.soil, 0) -
            (f.initialSoil + f.decay + f.weathering - f.uptake),
        ) < 0.001,
      )
    }
    return {
      population: n,
      peak: peaks[j],
      mean: personYears[j] / years,
      occupied: w.tribes.filter((c) => c.size).length,
      births: w.counts.births,
      deaths: w.counts.deaths,
      severeHungerDays: total('hungryDays'),
      campDays: total('monitored'),
      plants: total('fruit'),
      fish: total('fish'),
      meat: total('meat'),
      species: w.wildlife.filter((s) => s.initial + s.born > s.hunted + s.lost).length,
      costs: w.field,
    }
  })
  reports.push({ seed, control: pair[0], field: pair[1] })
  console.error(
    'Verified',
    seed,
    years,
    'years',
    pair.map((r) => r.population),
  )
}
const aggregate = {}
for (const key of ['control', 'field']) {
  const sample = reports.map((r) => r[key])
  const mean = (k) => sample.reduce((s, r) => s + r[k], 0) / sample.length
  aggregate[key] = {
    meanFinal: mean('population'),
    meanPopulation: mean('mean'),
    emptyIslands: sample.filter((r) => !r.population).length,
    shareOfCampDaysWithSevereHunger: mean('campDays')
      ? mean('severeHungerDays') / mean('campDays')
      : null,
  }
}
console.log(JSON.stringify({ years, reports, aggregate }, null, 2))
