// Re-sample inheritance on a fixed, observed genealogy. This experiment
// does not feed the alternative scores back into survival or partner choice.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { create, YEAR } from '../src/world.js'
import { heredity, traits, traitKeys, copies } from '../src/traits.js'

const [directory, count = '99'] = process.argv.slice(2)
const samples = Number(count)
assert.ok(Number.isInteger(samples) && samples >= 39)
const read = (file) => readFileSync(join(directory, file), 'utf8')
const summary = JSON.parse(read('summary.json'))
assert.equal(summary.traits, traitKeys.length)
const w = create(summary.seed, 12, { trace: true, mutation: summary.mutationRate })
const census = [
  ...new Set([0, 25, 100, 500, 1000, 2500, summary.years].filter((y) => y <= summary.years)),
]
const [columns, ...rows] = read('lineage.csv')
  .trimEnd()
  .split('\n')
  .map((line) => line.split(','))
assert.deepEqual(columns.slice(15), traitKeys)
const last = new Int32Array(rows.length).fill(-1)
const births = rows.map((row, id) => {
  assert.equal(Number(row[0]), id)
  assert.equal(row.length, columns.length)
  const parents = row[2] === '' ? [] : row.slice(2, 4).map(Number)
  assert.equal(parents.length, id < w.people.length ? 0 : 2)
  for (const i of parents) {
    assert.ok(i >= 0 && i < id)
    last[i] = id
  }
  const alive = []
  for (const [index, year] of census.entries()) {
    const at = 8 + year * YEAR
    if (Number(row[4]) <= at && (!row[5] || Number(row[5]) > at)) alive.push(index)
  }
  return { id, parents, alive }
})
const size = traitKeys.length * copies
const N = census.map((_, i) => births.filter((b) => b.alive.includes(i)).length)
assert.equal(N.at(-1), summary.final.alive)
assert.ok(N.every((n) => n > 0))
const carrierCounts = new Map()
const newCopies = new Map()
let mutated = 0
// The original seed after founder generation must reconstruct every score
// and every mutation before using the same function for neutral draws.
const mutations = read('mutations.csv').trimEnd().split('\n').slice(1)
let nextSeed
function drop(seed, observed = false) {
  const people = []
  const run = { people, seed: 0, genetics: { seed, rate: w.genetics.rate, trace: observed } }
  const sums = census.map(() => new Float64Array(traitKeys.length))
  for (const { id, parents, alive } of births) {
    const child = parents.length ? heredity(run, people[parents[0]], people[parents[1]]) : w.people[id]
    if (observed) {
      for (const [i, key] of traitKeys.entries())
        assert.equal(child.genes[key], Number(rows[id][15 + i]))
      for (const m of child.mutations) {
        assert.equal(
          [id, rows[id][4], m.key, m.copy, m.before, m.value].join(','),
          mutations[mutated++],
        )
        newCopies.set(id * size + m.copy, {
          id,
          name: rows[id][1],
          year: (Number(rows[id][4]) - 8) / YEAR,
          ...m,
        })
      }
      if (alive.includes(census.length - 1)) {
        for (const origin of new Set(Object.values(child.markers)))
          carrierCounts.set(origin, (carrierCounts.get(origin) ?? 0) + 1)
      }
    }
    for (const time of alive) {
      const sum = sums[time]
      for (let i = 0; i < traitKeys.length; i++) sum[i] += child.genes[traitKeys[i]]
    }
    people.push(last[id] > id ? child : null)
    for (const parent of parents) if (last[parent] === id) people[parent] = null
  }
  nextSeed = run.genetics.seed
  return sums.map((row, i) => Array.from(row, (s) => (100 * s) / N[i]))
}
const observed = drop(w.genetics.seed, true)
assert.equal(mutated, mutations.length)
const carriers = Array.from(carrierCounts, ([origin, count]) => ({
  ...newCopies.get(origin),
  count,
})).sort((a, b) => b.count - a.count || a.id - b.id)
// Split the original generator into disjoint consecutive blocks. Each
// child uses four draws per copy even when no mutation occurs.
const birthsCount = rows.length - w.people.length
const drawsPerSample = birthsCount * size * 4
assert.ok(
  drawsPerSample * (samples + 1) + w.people.length * size < 2 ** 32,
  'Reduce samples to stay within the generator period',
)
const draws = []
for (let i = 1; i <= samples; i++) draws.push(drop(nextSeed))
const comparison = census.map((year, t) => ({
  year,
  alive: N[t],
  traits: traitKeys.map((key, i) => {
    const values = draws.map((r) => r[t][i]).sort((a, b) => a - b)
    const low = values[Math.floor(samples * 0.025)],
      high = values[Math.floor(samples * 0.975)]
    const actual = observed[t][i]
    return {
      key,
      label: traits[key],
      actual,
      change: actual - observed[0][i],
      low,
      median: values[Math.floor(samples / 2)],
      high,
      outside: actual < low || actual > high,
    }
  }),
}))
const report = {
  seed: w.origin,
  samples,
  drawsPerSample,
  years: summary.years,
  mutated,
  stillCarried: carriers.length,
  carriers,
  comparison,
}
writeFileSync(
  join(directory, 'drift.json'),
  JSON.stringify(report, (k, v) => (typeof v === 'number' ? Number(v.toFixed(5)) : v), 2) + '\n',
)
const template = readFileSync(new URL('./drift.html', import.meta.url), 'utf8')
const view = { ...report, carriers: carriers.slice(0, 6) }
writeFileSync(
  join(directory, 'drift.html'),
  template.replace('/*DATA*/null', () => JSON.stringify(view).replaceAll('<', '\\u003c')),
)
console.log(
  'Validated',
  rows.length,
  'people and',
  mutated,
  'mutations.',
  carriers.length,
  'events represented at final census.',
)
console.log(
  'Outside pointwise interval',
  comparison
    .at(-1)
    .traits.filter((r) => r.outside)
    .map((r) => r.key),
)
