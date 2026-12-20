// Descriptive comparison for the archived Calories panel. Keep each person's
// three specialist labels together. All pedigrees and lifetimes stay fixed.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { rand } from '../src/island.js'
import { specialistUses } from '../src/magic.js'
import { longest } from './dynasties.mjs'

const rows = readFileSync(new URL('../docs/dynasties/people.csv', import.meta.url), 'utf8')
  .trimEnd().split('\n').slice(1)
const islands = new Map()
for (const row of rows) {
  const [mode, , seed, id, , , born, died, camp, mother, father, ...traits] = row.split(',')
  if (mode !== 'Calories') continue
  if (!islands.has(seed)) islands.set(seed, [])
  const people = islands.get(seed)
  assert.equal(people.length, +id)
  const cohort = Math.floor((born - 8) / (20 * 48 * 24))
  const eligible = died - born >= 12 * 48 * 24
  const labels = traits.slice(3, 6).map(n => +n >= specialistUses)
  assert.ok(eligible || !labels.some(Boolean))
  people.push({ id: +id, parents: mother ? [+mother, +father] : [], cohort, camp, eligible, labels })
}

function compare(byCamp, trials) {
  const rng = { seed: 6648 }
  const groups = []
  for (const people of islands.values()) {
    const strata = new Map()
    for (const p of people) {
      if (!p.eligible) continue
      const key = byCamp ? p.cohort + '/' + p.camp : p.cohort
      if (!strata.has(key)) strata.set(key, [])
      strata.get(key).push(p)
    }
    groups.push(...strata.values())
  }
  const totals = [0, 0], matches = [0, 0]
  let observed
  for (let trial = 0; trial <= trials; trial++) {
    if (trial) for (const group of groups) {
      for (let i = group.length - 1; i > 0; i--) {
        const j = Math.floor(rand(rng) * (i + 1))
        const swap = group[i].labels
        group[i].labels = group[j].labels
        group[j].labels = swap
      }
    }
    const depths = Array.from(islands.values(), people =>
      Math.max(...[0, 1, 2].map(k => longest(people, p => p.labels[k]).length)))
    const counts = [3, 4].map(n => depths.filter(depth => depth >= n).length)
    if (!trial) observed = counts
    else for (const i of [0, 1]) {
      totals[i] += counts[i]
      if (counts[i] >= observed[i]) matches[i]++
    }
  }
  return { byCamp, trials, observed, mean: totals.map(v => v / trials), matches }
}

// Reload the population labels between the two independent comparisons.
const original = Array.from(islands.values()).flat().map(p => [p, p.labels])
for (const byCamp of [false, true]) {
  for (const [p, labels] of original) p.labels = labels
  console.log(JSON.stringify(compare(byCamp, 10000)))
}
