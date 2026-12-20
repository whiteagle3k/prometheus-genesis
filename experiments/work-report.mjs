import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { beasts } from '../src/species.js'

const [input, output] = process.argv.slice(2)
const records = readFileSync(input, 'utf8')
  .trim()
  .split('\n')
  .map((s) => JSON.parse(s))
const reference = JSON.parse(readFileSync(new URL('../docs/work-holdout.json', import.meta.url)))
const data = reference.rows.map(({ seed, men, women }) => {
  const rows = records.filter((r) => r.seed === seed)
  assert.equal(rows.length, 200)
  const series = ['original', 'revised'].map((work) => rows.filter((r) => r.work === work))
  for (const line of series) {
    assert.equal(line.length, 100)
    for (const [j, r] of line.entries()) {
      assert.equal(r.year, j + 1)
      assert.equal(r.people, 72 + r.births - r.deaths)
      assert.equal(r.wildlife.length, beasts.length)
      assert.ok(r.wildlife.every((n) => n >= 0))
      assert.ok(r.known.length <= r.discovered && r.discovered <= 8)
      for (const field of [
        'men',
        'women',
        'hunts',
        'hungryDays',
        'campDays',
        'plants',
        'meat',
        'fish',
        'births',
        'deaths',
        'lessons',
        'uses',
        'discovered',
      ]) {
        assert.ok(Number.isInteger(r[field]) && r[field] >= (line[j - 1]?.[field] ?? 0), field)
      }
      assert.ok(r.hungryDays <= r.campDays)
    }
  }
  assert.equal(series[1][4].men, men.hunt)
  assert.equal(series[1][4].women, women.hunt)
  return { seed, series }
})
assert.equal(records.length, 1800)
const template = readFileSync(new URL('./work-century.html', import.meta.url), 'utf8')
assert.ok(template.includes('/*DATA*/null'))
writeFileSync(
  output,
  template.replace('/*DATA*/null', () => JSON.stringify({ data, beasts }).replaceAll('<', '\\u003c')),
)
console.log('Verified all nine pairs and 1,800 annual observations')
