import { yearHours } from './species.js'
import { copies, traitKeys } from './traits.js'

export const mean = (values) =>
  values.length ? values.reduce((sum, n) => sum + n, 0) / values.length : null
export function demographics(w, from = 8, until = w.time) {
  const born = w.people.filter((p) => p.parents.length === 2 && p.born > from && p.born <= until)
  const survival = (years) => {
    const cohort = born.filter((p) => p.born + years * yearHours(w) <= w.time)
    const survived = cohort.filter((p) => !p.died || p.died - p.born >= years * yearHours(w)).length
    return { n: cohort.length, survived, share: cohort.length ? survived / cohort.length : null }
  }
  const age = (i) => mean(born.map((p) => (p.born - w.people[p.parents[i]].born) / yearHours(w)))
  const intervals = [],
    last = new Map()
  for (const p of born) {
    const mother = p.parents[0]
    if (last.has(mother)) intervals.push((p.born - last.get(mother)) / yearHours(w))
    last.set(mother, p.born)
  }
  return {
    births: born.length,
    age1: survival(1),
    age15: survival(15),
    age45: survival(45),
    mother: age(0),
    father: age(1),
    spacing: mean(intervals),
    intervals: intervals.length,
  }
}

// Distinct values at the same simulated locus. Either inherited copy
// can carry the value. This does not infer a common ancestor from a match.
export function foundingValues(w) {
  const initial=new Set(), living=new Set()
  for(const p of w.people){
    if(!p.alleles)continue
    const founder=p.born<=8 && !p.external
    if(p.died && !founder)continue
    for(let i=0;i<p.alleles.length;i++){
      const code=Math.floor(i/2)*1024+p.alleles[i]
      if(founder)initial.add(code)
      if(!p.died)living.add(code)
    }
  }
  let shared=0
  for(const value of initial)if(living.has(value))shared++
  return initial.size ? shared/initial.size : null
}

// Every new event labels one copy. Equal values from independent changes
// are distinct. A later change on that copy replaces the previous label.
export function variants(w) {
  const size = copies * traitKeys.length
  const carriers = new Map()
  let events = 0
  for (const p of w.people) {
    events += p.mutations?.length ?? 0
    if (p.died || !p.markers) continue
    for (const id of new Set(Object.values(p.markers))) {
      if (!carriers.has(id)) carriers.set(id, [])
      carriers.get(id).push(p.id)
    }
  }
  const ranks = Array.from(carriers, ([id, people]) => {
    const founder = w.people[Math.floor(id / size)]
    return { founder, change: founder.mutations.find((m) => m.copy === id % size), people }
  }).sort((a, b) => b.people.length - a.people.length || a.founder.born - b.founder.born)
  return { events, ranks }
}

// Reconstruct the census directly from lifetime intervals. Never read a
// future sample while the player is reviewing an earlier hour.
export function traitHistory(w, key) {
  const n = Math.min(80, Math.max(1, Math.floor((w.time - 8) / yearHours(w))))
  const steps = Array.from({ length: n + 1 }, (_, i) => ({
    at: 8 + Math.round(((w.time - 8) * i) / n),
    sum: 0,
    count: 0,
  }))
  function change(at, score, sign) {
    const first = steps.find((s) => s.at >= at)
    if (first) {
      first.sum += sign * score
      first.count += sign
    }
  }
  for (const p of w.people) {
    change(p.born, p.genes[key], 1)
    if (p.died) change(p.died, p.genes[key], -1)
  }
  let sum = 0,
    count = 0
  return steps.map((s) => {
    sum += s.sum
    count += s.count
    return { at: s.at, n: count, value: count ? (100 * sum) / count : null }
  })
}
export function traitRanking(w) {
  const founders = w.people.filter((p) => p.born <= 8)
  const living = w.people.filter((p) => !p.died)
  return Object.keys(w.people[0].genes)
    .map((key) => {
      const start = mean(founders.map((p) => p.genes[key])) * 100
      const current = living.length ? mean(living.map((p) => p.genes[key])) * 100 : null
      return { key, start, current, change: current === null ? null : current - start }
    })
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
}
