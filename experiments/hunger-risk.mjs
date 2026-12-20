// Read fit worlds once. A test island never contributes to any rate.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const [fit, test] = process.argv.slice(2).map((p) => JSON.parse(readFileSync(p, 'utf8')))
assert.equal(fit.part, 'fit')
assert.equal(test.part, 'test')
assert.deepEqual(fit.columns, test.columns)
assert.equal(
  new Set([...fit.runs, ...test.runs].map((r) => r.seed)).size,
  fit.runs.length + test.runs.length,
)
const table = new Map()
const prior = 12
function strata([, , size, food, previous, season]) {
  const stock = food === 0 ? 'empty' : food < size ? 'low' : food < 2 * size ? 'medium' : 'high'
  const history = stock + '/' + previous
  const census = history + '/' + (size <= 10 ? 'small' : size <= 15 ? 'middle' : 'large')
  return ['all', stock, history, census, census + '/' + season]
}
const sum = (a) => a.reduce((x, y) => x + y, 0)
const normalize = (a) => a.map((x) => x / sum(a))
const empty = () => [0, 0, 0, 0]
const observe = (m, k, y) => {
  if (!m.has(k)) m.set(k, empty())
  m.get(k)[y]++
}
for (const { rows } of fit.runs)
  for (const row of rows) for (const key of strata(row)) observe(table, key, row.at(-1))
const base = normalize(table.get('all'))
const daily = base.reduce((s, p, i) => s + (i * p) / 3, 0)
const independent = [
  (1 - daily) ** 3,
  3 * daily * (1 - daily) ** 2,
  3 * daily ** 2 * (1 - daily),
  daily ** 3,
]
function predict(row) {
  let p = base
  for (const key of strata(row).slice(1)) {
    const counts = table.get(key)
    if (counts) p = normalize(counts.map((n, i) => n + prior * p[i]))
  }
  assert.ok(Math.abs(sum(p) - 1) < 1e-10)
  return p
}
function score(rows) {
  const actual = empty(),
    models = {}
  for (const row of rows) {
    const y = row.at(-1)
    actual[y]++
    for (const [name, p] of Object.entries({
      independent,
      unconditional: base,
      conditional: predict(row),
    })) {
      const r = (models[name] ??= { expected: empty(), anyBrier: 0, allBrier: 0, distributionBrier: 0 })
      r.anyBrier += (p[0] - Number(y === 0)) ** 2 / rows.length
      r.allBrier += (p[3] - Number(y === 3)) ** 2 / rows.length
      for (const [i, v] of p.entries()) {
        r.distributionBrier += (v - Number(i === y)) ** 2 / rows.length
        r.expected[i] += v
      }
    }
  }
  return { n: rows.length, actual, models }
}
const rows = test.runs.flatMap((r) => r.rows)
const report = {
  prior,
  fitSeeds: fit.runs.map((r) => r.seed),
  fitCounts: table.get('all'),
  daily,
  incomplete: [fit, test].map((part) => sum(part.runs.map((r) => r.incomplete))),
  test: score(rows),
  byIsland: test.runs.map(({ seed, rows }) => ({ seed, ...score(rows) })),
  byStock: Object.fromEntries(
    ['empty', 'low', 'medium', 'high'].map((stock) => [
      stock,
      score(rows.filter((row) => strata(row)[1] === stock)),
    ]),
  ),
  counts: Object.fromEntries(table),
}
console.log(JSON.stringify(report, (k, v) => (typeof v === 'number' ? Number(v.toFixed(7)) : v), 2))
