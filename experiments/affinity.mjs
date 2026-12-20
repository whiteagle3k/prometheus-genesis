// Run from the project root with node experiments/affinity.mjs [zone] [seed].
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { defaultSetup, zones } from '../src/scenarios.js'
import { receptive } from '../src/affinity.js'
import { effects, specialistUses, uses } from '../src/magic.js'

const zone = process.argv[2] ?? 'temperate'
const seed = Number(process.argv[3] ?? 6648)
assert.ok(Object.hasOwn(zones, zone) && Number.isSafeInteger(seed))
const w = create(seed, 12, {
  magic: true, setup: { ...defaultSetup(), zone }, audit: true, connections: 'wildlands',
  trace: true, cycle: 'full', adaptation: 'regional', demography: true, specialize: true,
  innovation: true, climate: true,
})
const initial = w.people.length
const snapshots = []
let firstPulse
for (let hour = 1; hour <= 365 * 24; hour++) {
  tick(w)
  if (w.magic.pulses) firstPulse ??= w.time
  if (hour % (90 * 24) && hour !== 365 * 24) continue
  const alive = w.people.filter(p => !p.died)
  snapshots.push({
    day: hour / 24, alive: alive.length, know: alive.filter(p => p.methods?.length).length,
    practiced: alive.filter(p => p.crystalUses?.some(Boolean)).length,
    specialists: alive.filter(p => p.crystalUses?.some(n => n >= specialistUses)).length,
  })
}
const { inheritance, ...stats } = w.magic
const lessons = []
const practitioners = []
const breadth = [0, 0, 0, 0]
for (const p of w.people) {
  if (p.id < initial) breadth[effects.filter((_, k) => receptive(w, p, k)).length]++
  else {
    assert.equal(p.methods, undefined)
    for (const [i, value] of inheritance.alleles[p.id].entries()) {
      if (inheritance.mutations.some(m => m.id === p.id && m.copy === i)) continue
      const parent = inheritance.alleles[p.parents[i % 2]]
      assert.ok(parent.slice(i - i % 2, i - i % 2 + 2).includes(value))
    }
  }
  for (const k of p.methods ?? []) {
    const can = receptive(w, p, k)
    const n = uses(p, k)
    if (!can) assert.equal(n, 0)
    if (n) practitioners.push({ id: p.id, name: p.name, effect: effects[k], uses: n })
    const teacher = w.people[p.crystalMentors?.[k]]
    if (teacher) lessons.push({ name: p.name, teacher: teacher.name, effect: effects[k], can, uses: n })
  }
}
assert.equal(lessons.length, stats.lessons)
assert.equal(w.deposits.reduce((n, d) => n + d.capacity - d.available, 0), stats.pulses)
console.log(JSON.stringify({
  zone, seed, initial, breadth, firstPulse, snapshots, stats, births: w.counts.births,
  mutations: inheritance.mutations.length,
  theoryOnly: lessons.filter(x => !x.can).length, repeatedLessons: lessons.filter(x => x.uses).length,
  top: practitioners.sort((a,b) => b.uses - a.uses).slice(0, 3), lessons,
}, null, 2))
