import { YEAR } from '../src/world.js'
import { copies, traits } from '../src/traits.js'
import assert from 'node:assert/strict'

// Lifetime outcomes within sex and 25-year birth cohorts. Everyone in each
// complete cohort had time to reach 54, have a child and observe it at 16.
export function outcomes(w, keys) {
  const born = new Uint32Array(w.people.length),
    survived = new Uint32Array(born.length)
  const byCohort = new Map(),
    mutations = [],
    tally = Object.fromEntries(keys.map((k) => [k, 0]))
  const cutoff = Math.floor(((w.time - 8) / YEAR - 71) / 25)
  for (const p of w.people) {
    if (!p.parents.length) continue
    for (const id of p.parents) {
      born[id]++
      if ((p.died ?? w.time) - p.born >= 16 * YEAR) survived[id]++
    }
    if (w.genetics) {
      const changes = new Map(p.mutations.map((m) => [m.copy, m]))
      for (const m of p.mutations) {
        tally[m.key]++
        mutations.push([p.id, p.born, m.key, m.copy, m.before, m.value])
      }
      for (let i = 0; i < p.alleles.length; i++) {
        const m = changes.get(i),
          copy = m?.before ?? p.alleles[i]
        const source = w.people[p.parents[i % 2]].alleles,
          first = i - (i % 2)
        assert.ok(source[first] === copy || source[first + 1] === copy)
        if (m) assert.equal(m.value, p.alleles[i])
      }
      assert.equal(p.alleles.length, keys.length * copies)
    }
    const cohort = Math.floor((p.born - 8) / (25 * YEAR))
    if (cohort >= cutoff) continue
    const group = 2 * cohort + p.sex
    if (!byCohort.has(group)) byCohort.set(group, [])
    byCohort.get(group).push(p)
  }
  const groups = [...byCohort.values()].filter((g) => g.length >= 8)
  const comparisons = keys.map((key) => {
    let n = 0,
      lo = 0,
      hi = 0,
      slo = 0,
      shi = 0
    for (const group of groups) {
      const sorted = group.slice().sort((a, b) => a.genes[key] - b.genes[key] || a.id - b.id)
      const count = Math.floor(group.length / 4)
      if (sorted[count - 1].genes[key] === sorted.at(-count).genes[key]) continue
      for (let j = 0; j < count; j++) {
        const a = sorted[j].id,
          b = sorted.at(-1 - j).id
        n++
        lo += born[a]
        hi += born[b]
        slo += survived[a]
        shi += survived[b]
      }
    }
    const mean = (x) => (n ? +(x / n).toFixed(5) : null)
    return [traits[key], n, mean(lo), mean(hi), mean(slo), mean(shi), tally[key]]
  })
  return { born, survived, comparisons, mutations, cohortYears: Math.max(0, cutoff * 25) }
}
