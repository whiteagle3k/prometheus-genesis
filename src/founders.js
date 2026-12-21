import { rand } from './island.js'
import { yearHours } from './species.js'
import { develop, heredity } from './traits.js'
import { experience } from './subsistence.js'

export const familyStarts = ['nuclear', 'generations', 'neutral']

// A resident grandparent couple, unrelated adults and several sibling groups.
// Age draws and prehistory use separate streams, independent of habitat placement.
// The nuclear control has the same ages and parents of minors, but unrelated elders.
export function seedFamilies(w, profile) {
  const ageStream = { seed: w.origin ^ 0x7dd8856 }
  const roles = { seed: w.origin ^ 0x5ae47b }
  const skills = { seed: w.origin ^ 0x81f1de }
  const y = yearHours(w)
  const integer = (lo, hi) => lo + Math.floor(rand(ageStream) * (hi - lo + 1))
  const pair = (a, b) => (a.sex ? [a, b] : [b, a])
  function attach(p, parents) {
    const [mother, father] = parents
    p.parents = [mother.id, father.id]
    p.generation = 1 + Math.max(mother.generation, father.generation)
    // Keep an identical segregation draw per child even when the adult
    // pedigree differs. Only births during the simulation may add mutations.
    const stream = { seed: (w.origin ^ Math.imul(p.id + 1, 0x76511)) >>> 0 }
    if (w.genetics)
      stream.genetics = { seed: stream.seed ^ 0x148003, rate: 0, trace: w.genetics.trace }
    Object.assign(p, heredity(stream, mother, father))
    for (const parent of parents) {
      parent.bonds[p.id] = 80
      p.bonds[parent.id] = 85
    }
    if (mother.youngest == null || w.people[mother.youngest].born < p.born) {
      mother.youngest = p.id
      mother.nextChild = Math.max(0, p.born + 2 * y)
      if (p.born + 3 * y > w.time) mother.lactatingUntil = p.born + 3 * y
    }
  }

  function group(members, index) {
    const n = members.length
    const children = Math.min(n - 4, Math.round(n * 0.4))
    const adults = n - children
    const couples = Math.floor((adults - 2) / 2)
    const grandparents = pair(members[0], members[1])
    const setAge = (p, years) => {
      p.born = w.time - Math.round(years * y)
    }
    // Keep parent pairs intact. Shuffle the remaining adult and children so
    // alternating founder IDs cannot set the sex of an entire age cohort.
    const pool = members.slice(2 + 2 * couples)
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand(roles) * (i + 1))
      const q = pool[i]
      pool[i] = pool[j]
      pool[j] = q
    }
    // Rotate the lineage and which sibling group has a nursing child.
    // In six default camps, ten children have maternal and four paternal kin.
    const phase = (w.origin + index) % 6
    const maternal = phase % 3 !== 2
    const line = couples === 1 || phase % 3 === 0 ? 0 : 1
    const nursing = phase % couples
    const related = [],
      broods = []
    let cursor = 0
    for (let i = 0; i < couples; i++) {
      const parents = pair(members[2 + 2 * i], members[3 + 2 * i])
      const [m, f] = parents
      const count = Math.floor(children / couples) + Number(i < children % couples)
      const youngest = i === nursing ? integer(2, 34) / 12 : integer(36, 60) / 12
      const gap = Math.min(integer(38, 54) / 12, (14.9 - youngest) / Math.max(count - 1, 1))
      const oldest = youngest + (count - 1) * gap
      const age = Math.max(23, Math.ceil(oldest) + integer(19, 25))
      setAge(m, age)
      setAge(f, age + integer(0, 5))
      m.bonds[f.id] = f.bonds[m.id] = 45
      if (i === line) related.push(maternal ? m : f)
      for (let j = 0; j < count; j++) {
        const child = pool[cursor++]
        setAge(child, oldest - j * gap)
        broods.push([child, parents])
      }
    }
    const seniorChild = (w.time - related[0].born) / y
    setAge(grandparents[0], Math.max(46, seniorChild + integer(21, 33)))
    setAge(grandparents[1], (w.time - grandparents[0].born) / y + integer(0, 5))
    if (adults % 2) {
      const extra = pool[cursor]
      setAge(
        extra,
        seniorChild -
          integer(
            4,
            Math.min(9, seniorChild - 18, 40 - (related[0].born - grandparents[0].born) / y),
          ),
      )
      if (phase % 3 === 0) related.push(extra)
    }
    if (profile !== 'nuclear') for (const adult of related) attach(adult, grandparents)
    for (const [child, parents] of broods) attach(child, parents)
    for (const p of members) {
      p.skills =
        w.time - p.born >= 14 * y
          ? { spear: 0.35 + 0.5 * rand(skills), fire: 0.56, gather: 0.45 }
          : { spear: 0, fire: 0, gather: 0.06 }
      if (w.specialize) experience(p)
      develop(w, p)
    }
  }
  let offset = 0,
    index = 0
  for (const c of w.tribes) {
    if (c.size < 5) throw Error('Three generations need at least five people per camp.')
    // Split large custom camps into two independent sets of families.
    const sizes = c.size > 15 ? [Math.floor(c.size / 2), Math.ceil(c.size / 2)] : [c.size]
    for (const size of sizes) {
      group(w.people.slice(offset, offset + size), index++)
      offset += size
    }
  }
}
