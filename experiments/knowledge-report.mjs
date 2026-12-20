import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { techniques } from '../src/innovation.js'

const [input, output] = process.argv.slice(2)
const records = readFileSync(input, 'utf8')
  .trim()
  .split('\n')
  .map((s) => JSON.parse(s))
assert.equal(records.length, 202)
const data = {}
for (const seed of [6648, 1146]) {
  const rows = (data[seed] = records.filter((r) => r.seed === seed))
  assert.equal(rows.length, 101)
  for (const [year, r] of rows.entries()) {
    assert.equal(year, r.year)
    assert.ok(r.users <= r.people && r.founders <= r.people)
    assert.equal(
      Object.values(r.skills).reduce((a, b) => a + b.taught, 0),
      r.lessons,
    )
    for (const forms of Object.values(r.words))
      assert.ok(Object.values(forms).reduce((a, b) => a + b, 0) <= r.users)
    for (const [id, count] of Object.entries(r.skills)) {
      assert.ok(techniques[id] && count.living <= r.people && count.camps <= count.living)
      assert.equal(!count.living, !!count.last)
      if (count.living) assert.ok(Number.isInteger(count.depth) && count.depth >= 0)
    }
  }
}
assert.equal(data[6648][1].signal.form, 'arta')
assert.ok(data[6648][2].words.greeting.arta)
assert.equal(data[6648][3].words.greeting.arta, undefined)
assert.ok(data[1146][92].skills.barb.living)
assert.equal(data[1146][93].skills.barb.living, 0)
const template = readFileSync(new URL('./living-knowledge.html', import.meta.url), 'utf8')
assert.ok(template.includes('/*DATA*/null'))
writeFileSync(
  output,
  template.replace('/*DATA*/null', () =>
    JSON.stringify({ data, techniques }).replaceAll('<', '\\u003c'),
  ),
)
console.log('Verified both centuries, all 202 censuses and lessons')
