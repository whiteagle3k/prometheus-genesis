// node experiments/dynasties.mjs calories 731 5000 --exchange > run.json
// node experiments/dynasties.mjs wildlands 6648 5000 subarctic > run.json
// node experiments/dynasties.mjs census checkpoint.json > analysis.json
// node experiments/dynasties.mjs foragers > neutral.json
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { yearHours, YEAR } from '../src/species.js'
import { defaultSetup, zones } from '../src/scenarios.js'
import { affinity, receptive, seedAffinities, threshold } from '../src/affinity.js'
import { specialistUses, uses, effects } from '../src/magic.js'

const kinds = [0, 1, 2]
const start = 8

// Only direct links count. Avoid enumerating an exponential number of paths
// when the same ancestor occurs repeatedly in a small population.
export function longest(people, qualifies, linked = () => true) {
  const size = new Uint32Array(people.length)
  const previous = new Int32Array(people.length).fill(-1)
  let last = -1
  for (const p of people) {
    if (!qualifies(p)) continue
    size[p.id] = 1
    for (const parent of p.parents) {
      assert.ok(parent < p.id, 'Requires a birth-ordered pedigree')
      if (size[parent] + 1 <= size[p.id] || !linked(p, parent)) continue
      size[p.id] = size[parent] + 1
      previous[p.id] = parent
    }
    if (last < 0 || size[p.id] > size[last]) last = p.id
  }
  const chain = []
  for (let id = last; id >= 0; id = previous[id]) chain.push(id)
  return chain.reverse()
}

function verifyInheritance(w) {
  const { alleles, mutations } = w.magic.inheritance
  assert.equal(alleles.length, w.people.length)
  const edits = new Map(mutations.map(m => [m.id * 6 + m.copy, m]))
  for (const p of w.people) {
    assert.equal(alleles[p.id].length, 6)
    if (!p.parents.length) continue
    for (const [i, value] of alleles[p.id].entries()) {
      const pair = alleles[p.parents[i % 2]]
      const m = edits.get(p.id * 6 + i)
      if (m) assert.equal(m.value, value)
      assert.ok(pair.slice(i - i % 2, i - i % 2 + 2).includes(m?.before ?? value))
    }
  }
}

export function census(w) {
  verifyInheritance(w)
  const people = w.people
  const living = people.filter(p => !p.died)
  const knows = p => !!p.methods?.length
  const mastered = p => kinds.some(k => uses(p, k) >= specialistUses)
  const count = test => people.filter(test).length
  const allLessons = people.flatMap(p => Object.entries(p.crystalMentors ?? {}).map(([k, teacher]) => {
    assert.ok(p.methods.includes(+k) && uses(people[teacher], +k) >= 2)
    return { parent: p.parents.includes(teacher) }
  }))
  assert.equal(w.magic.lessons, allLessons.length)
  for (const p of people) {
    for (const k of kinds) if (uses(p, k)) {
      assert.ok(receptive(w, p, k) && p.methods.includes(k))
    }
  }
  const stocks = w.deposits.map(d => d.amount)
  assert.equal(w.magic.pulses, w.deposits.reduce((n, d) => n + d.capacity - d.amount, 0))
  assert.equal(people.length, count(p => !p.parents.length) + w.counts.births)
  assert.equal(living.length, people.length - w.counts.deaths)
  const byEffect = kinds.map(k => {
    const master = p => uses(p, k) >= specialistUses
    const parentTaught = (p, id) => p.crystalMentors?.[k] === id
    return {
      effect: effects[k], masters: count(master),
      consecutiveMasters: longest(people, master),
      consecutivePractitioners: longest(people, p => uses(p,k) > 0),
      consecutiveLearners: longest(people, p => p.methods?.includes(k)),
      parentTeachers: longest(people, p => p.methods?.includes(k), parentTaught),
      parentTeachersAllMasters: longest(people, master, parentTaught),
    }
  })
  const last = living.length ? null : people.reduce((a,b) => a.died > b.died ? a : b)
  const { inheritance, ...events } = w.magic
  return {
    seed: w.origin, zone: w.setup?.zone ?? 'temperate', daysPerYear: yearHours(w) / 24,
    elapsedHours: w.time - start, extinctionHour: last ? last.died - start : null,
    extinctionYear: last ? Math.ceil((last.died - start) / yearHours(w)) : null,
    lastPerson: last?.id ?? null, alive: living.length, births: w.counts.births, deaths: w.counts.deaths,
    peakGeneration: people.reduce((a, p) => Math.max(a, p.generation), 0),
    masters: count(mastered), practitioners: count(p => kinds.some(k => uses(p,k))), learned: count(knows),
    longestMasterLine: longest(people, mastered), byEffect, stocks, events,
    parentLessons: allLessons.filter(e => e.parent).length,
    inheritedMutations: inheritance.mutations, threshold, specialistUses,
    people: people.map(p => ({
      id: p.id, name: p.name, sex: p.sex ? 'F' : 'M', parents: p.parents, born: p.born,
      died: p.died, cause: p.died ? p.reason : null, birthCamp: w.tribes[p.birthCamp].name,
      alleles: inheritance.alleles[p.id], scores: kinds.map(k => affinity(w, p, k)),
      methods: p.methods ?? [], teachers: p.crystalMentors ?? {}, uses: kinds.map(k => uses(p, k)),
    })),
  }
}

function simulate(mode, seed, years, zone, fullClock, current, exchange) {
  assert.ok(['calories','wildlands'].includes(mode))
  assert.ok(Number.isInteger(seed) && years > 0 && Number.isInteger(years))
  assert.ok(Object.hasOwn(zones, zone) && (mode === 'wildlands' || zone === 'temperate'))
  const w = create(seed, 12, {
    cooperation: current || exchange, crystalCulture: current || exchange, exchange,
    magic: true, climate: true, demography: true, specialize: true, innovation: true, nutrition: true,
    ...(mode === 'wildlands' ? { setup: { ...defaultSetup(), zone }, audit: true, trace: true,
      cycle: 'full', connections: 'wildlands', adaptation: 'regional' } : {}),
  })
  const year = yearHours(w)
  const history = []
  const milestones = {}
  let pulses = 0
  for (let i = 1; i <= years * year; i++) {
    tick(w)
    if (w.magic.pulses !== pulses) {
      // A charged site can pulse twice during one step. Read the carrier's
      // timer instead of the site's most recent visitor.
      let observed = 0
      for (const p of w.people) {
        const k = p.ember === w.time+8 ? 0 : p.lit === w.time+9 ? 1 : p.warm === w.time+12 ? 2 : -1
        if (k < 0) continue
        observed++
        const times = milestones[p.id] ??= {}
        const mark = times[k] ??= {}
        mark.firstPulse ??= w.time
        if (uses(p, k) > 0) mark.practiced ??= w.time
        if (uses(p, k) >= specialistUses) mark.mastered ??= w.time
      }
      assert.equal(observed, w.magic.pulses - pulses)
      pulses = w.magic.pulses
    }
    for (const e of w.events) {
      if (e.at !== w.time) break
      if (e.type !== 'mineral' && e.type !== 'mineralLesson') continue
      const k = effects.findIndex(s => e.text.endsWith(' · ' + s))
      assert.ok(k >= 0)
      const times = milestones[e.id] ??= {}
      const mark = times[k] ??= {}
      mark.learned = w.time
    }
    const empty = w.counts.deaths === w.people.length
    if (i % year === 0 || (empty && history.at(-1)?.[1] !== 0)) {
      const alive = w.people.filter(p => !p.died)
      history.push([i, alive.length, alive.filter(p => p.crystalUses?.some(n => n >= specialistUses)).length,
        w.magic.pulses, w.magic.lessons])
    }
    // Extinction is absorbing on a closed island. The full clock option
    // also advances the uninhabited ecosystem to the end of the horizon.
    if (empty && !fullClock) break
  }
  for (const p of w.people) {
    for (const k of kinds) {
      const m = milestones[p.id]?.[k]
      assert.equal(!!m?.learned, !!p.methods?.includes(k))
      assert.equal(!!m?.practiced, uses(p, k) > 0)
      assert.equal(!!m?.mastered, uses(p, k) >= specialistUses)
      if (m?.practiced) assert.ok(m.learned <= m.practiced)
      if (m?.mastered) assert.ok(m.practiced < m.mastered)
    }
  }
  return { ...census(w), years, history, milestones }
}

// Genetic reference only. Hold births, deaths and parents fixed. No crystals,
// lessons or magical feedback on the original Foragers population.
function neutral() {
  const read = name => readFileSync(new URL('../docs/foragers/' + name, import.meta.url), 'utf8')
  const rows = name => read(name).trimEnd().split('\n').slice(1).map(s => s.split(','))
  const { seed, years, mutationRate } = JSON.parse(read('summary.json'))
  const people = rows('lineage.csv').map(([id,name,m,f,b,d]) => ({
    id: +id, name, born: +b, died: d ? +d : Infinity, parents: m ? [+m,+f] : [],
  }))
  const w = { people, origin: seed, magic: {} }
  seedAffinities(w, mutationRate)
  verifyInheritance(w)
  const deltas = Array.from({length: years+2}, () => [0,0,0,0])
  for (const p of people) {
    const entry = Math.max(0, Math.ceil((p.born-start)/YEAR))
    const exit = Math.min(years+1, Math.ceil((p.died-start)/YEAR))
    for (let i=0; i<=3; i++) if (i===0 || receptive(w,p,i-1)) {
      deltas[entry][i]++
      deltas[exit][i]--
    }
  }
  const sums = [0,0,0,0]
  const census = rows('annual.csv').map(([y,alive]) => {
    deltas[y].forEach((n,i) => sums[i] += n)
    assert.equal(sums[0], +alive)
    return [+y,...sums]
  })
  assert.equal(census.length, years+1)
  return { seed, years, people: people.length, mutations: w.magic.inheritance.mutations.length,
    longestPotential: kinds.map(k => longest(people, p => receptive(w,p,k)).length), census }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, seed='731', years='5000', zone='temperate'] = process.argv.slice(2).filter(s=>!s.startsWith('--'))
  const result = mode === 'census' ? census(JSON.parse(readFileSync(seed, 'utf8'))) :
    mode === 'foragers' ? neutral() : simulate(mode, +seed, +years, zone, process.argv.includes('--full-clock'), process.argv.includes('--current'), process.argv.includes('--exchange'))
  console.log(JSON.stringify(result))
}
