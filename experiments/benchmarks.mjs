import { create, tick, YEAR } from '../src/world.js'
import { demographics, traitRanking } from '../src/evolution.js'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { join } from 'node:path'

const [directory, mode = 'summary', seedArg, yearsArg = '100'] = process.argv.slice(2)
const names = ['control', 'mortality', 'forager', 'combined']
const seeds = [731, 331, 6908],
  years = Number(yearsArg)
function measure(w, model) {
  const living = w.people.filter((p) => !p.died)
  assert.equal(living.length, 72 + w.counts.births - w.counts.deaths)
  const lab = w.innovation
  const events = Object.values(lab?.first ?? {}).map((e) => ({
    year: (e.at - 8) / YEAR,
    tech: e.tech,
    person: w.people[e.id].name,
    camp: w.tribes[e.tribe].name,
  }))
  return {
    model,
    seed: w.origin,
    years: (w.time - 8) / YEAR,
    living: living.length,
    ...demographics(w),
    mutations: w.people.reduce((s, p) => s + (p.mutations?.length ?? 0), 0),
    species: w.wildlife.filter((s) => s.initial + s.born - s.hunted - s.lost > 0).length,
    innovations: events,
    retained: new Set(living.flatMap((p) => Object.keys(p.know ?? {}))).size,
    attempts: lab?.attempts ?? 0,
    failures: lab?.failures ?? 0,
    discoveries: lab?.discoveries ?? 0,
    lessons: lab?.lessons ?? 0,
    crossings: lab?.crossings ?? 0,
    uses: lab?.uses ?? 0,
    traits: traitRanking(w),
  }
}
const file = (name, seed) => join(directory, 'benchmark-' + name + '-' + seed + '.json')
if (mode === 'summary') {
  const rows = names.flatMap((m) => seeds.map((s) => JSON.parse(readFileSync(file(m, s), 'utf8'))))
  for (const row of rows) assert.equal(row.years, years)
  console.log(JSON.stringify(rows, (k, v) => (typeof v === 'number' ? Number(v.toFixed(5)) : v), 2))
} else if (mode === 'measure') {
  const w = JSON.parse(readFileSync(directory, 'utf8'))
  console.log(JSON.stringify(measure(w, seedArg)))
} else {
  assert.ok(names.includes(mode))
  for (const seed of seedArg ? [Number(seedArg)] : seeds) {
    const target = file(mode, seed)
    if (existsSync(target)) continue
    const w = create(seed, 12, {
      climate: true,
      demography: mode !== 'control',
      fertility: mode === 'mortality' ? 0.009 : undefined,
      innovation: mode === 'combined',
      trace: true,
    })
    for (let i = 0; i < years * YEAR; i++) tick(w)
    const { traits, ...data } = measure(w, mode)
    writeFileSync(target, JSON.stringify({ ...data, traits }))
    console.log(
      mode,
      seed,
      data.living,
      data.births,
      data.age15.share,
      data.age45.share,
      data.mother,
      data.father,
      data.innovations.length,
    )
  }
}
