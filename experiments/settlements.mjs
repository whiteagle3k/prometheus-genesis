// Reconstruct each anniversary independently of the observer's rolling chart.
// Usage: node experiments/settlements.mjs years.ndjson final.json output-directory
import { demographics } from '../src/evolution.js'
import { outcomes } from './descent.mjs'
import assert from 'node:assert/strict'
import { readFileSync as read, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { YEAR, create } from '../src/world.js'
import { species } from '../src/species.js'
import { height, bounds } from '../src/island.js'

const [log, state, dir] = process.argv.slice(2)
const w = JSON.parse(read(state, 'utf8'))
const annual = read(log, 'utf8')
  .trim()
  .split('\n')
  .map((s) => JSON.parse(s))
const initial = create(w.origin, 12, {
  extended: !!w.genetics,
  climate: !!w.climate,
  demography: !!w.demography,
})
const keys = Object.keys(w.people[0].genes)
const { born, survived, comparisons, mutations, cohortYears } = outcomes(w, keys)
assert.ok(w.network && !w.innovation && !w.swap)
assert.equal(w.time, initial.time + annual.length * YEAR)
const camps = w.tribes.map(({ name, color, parent, founded, closed, x, z }) => ({
  name,
  color,
  parent,
  founded,
  closed,
  x,
  z,
}))
const base = initial.tribes.length
const zeros = () => Array(base).fill(0)
const households = [],
  descent = [],
  lineages = [],
  deaths = {}
const people = [
  [
    'id',
    'name',
    'mother',
    'father',
    'born_hour',
    'died_hour',
    'birth_camp',
    'last_camp',
    'generation',
    'neanderthal_share',
    'cause',
    'sex',
    'children_observed',
    'children_16_observed',
    'mutations',
    ...keys,
  ],
]
let firstMixed
for (const p of w.people) {
  assert.equal(p.id, households.length)
  households.push(p.birthCamp)
  const [a, b] = p.parents
  const parts = zeros()
  if (a == null) parts[p.birthCamp] = 1
  else for (let j = 0; j < base; j++) parts[j] = (descent[a][j] + descent[b][j]) / 2
  descent.push(parts)
  const mask = a == null ? 1 << p.ancestry : lineages[a] | lineages[b]
  lineages.push(mask)
  if (mask === 3 && !firstMixed)
    firstMixed = { id: p.id, at: p.born, camp: p.birthCamp, parents: p.parents }
  assert.ok(
    Math.abs(parts.reduce((n, x, i) => n + x * initial.tribes[i].ancestry, 0) - p.ancestry) < 1e-10,
  )
  if (p.died) {
    const reason = p.reason.startsWith('Clash with') ? 'Clash' : p.reason
    deaths[reason] = (deaths[reason] || 0) + 1
  }
  people.push([
    p.id,
    p.name,
    a,
    b,
    p.born,
    p.died,
    p.birthCamp,
    p.tribe,
    p.generation,
    p.ancestry,
    p.died ? p.reason : '',
    p.sex ? 'F' : 'M',
    born[p.id],
    survived[p.id],
    p.mutations?.length ?? '',
    ...keys.map((k) => p.genes[k]),
  ])
}
const header = [
  'year',
  'alive',
  'occupied',
  'new_camps',
  'abandoned',
  'solo_moves',
  'mixed_pedigrees',
  'mean_neanderthal_share',
  'births',
  'deaths',
  'meetings',
  'aid',
  'attacks_between',
  'attacks_within',
  'raids',
  'hunts',
  'illness',
  'deepest_generation',
  ...initial.tribes.map((c) => c.name + '_share'),
  ...species.map((s) => s.name),
  'mutations',
  'adult_height_cm',
  'adult_mass_kg',
  ...keys.map((k) => k + '_mean'),
  ...keys.map((k) => k + '_sd'),
]
const table = [header],
  rows = [],
  events = [['hour', 'kind', 'source_camp', 'destination_camp', 'people_ids']]
let changed = 0,
  idx = 0,
  solo = 0,
  founded = 0,
  closed = 0,
  next = 0
const present = new Set()
const round = (n) => +n.toFixed(7)
annual.unshift({
  year: 0,
  groups: initial.tribes.map((c) => c.size),
  species: initial.wildlife.map((a) => a.initial),
  ...initial.counts,
  ...initial.relations,
  generation: 1,
})
for (const r of annual) {
  assert.equal(r.year, rows.length)
  const time = initial.time + r.year * YEAR
  while (idx < w.movements.length && w.movements[idx].at <= time) {
    const { at, kind, from, to, ids } = w.movements[idx++]
    if (kind === 'founding') {
      assert.equal(camps[to].parent, from)
      assert.equal(camps[to].founded, at)
      founded++
    } else if (kind === 'abandonment') {
      assert.equal(camps[from].closed, at)
      closed++
    } else {
      assert.equal(kind, 'migration')
      solo++
    }
    for (const id of ids) {
      assert.equal(households[id], from)
      const p = w.people[id]
      assert.ok(p.born <= at && (!p.died || p.died >= at))
      households[id] = to
    }
    events.push([at, kind, from, to, ids.join(' ')])
  }
  while (next < w.people.length && w.people[next].born <= time) {
    changed += w.people[next].mutations?.length ?? 0
    present.add(next++)
  }
  const counts = Array(base + founded).fill(0),
    shares = zeros()
  const sums = keys.map(() => 0),
    squares = sums.slice()
  let adults = 0,
    cm = 0,
    kg = 0,
    mixed = 0,
    neanderthal = 0,
    generation = 0
  for (const id of present) {
    const p = w.people[id]
    if (p.died && p.died <= time) {
      present.delete(id)
      continue
    }
    generation = Math.max(generation, p.generation)
    counts[households[id]]++
    for (let i = 0; i < keys.length; i++) {
      const v = p.genes[keys[i]]
      sums[i] += v
      squares[i] += v * v
    }
    if (p.body && time - p.born >= 19 * YEAR) {
      adults++
      cm += p.body.height
      kg += p.body.mass
    }
    mixed += Number(lineages[id] === 3)
    neanderthal += p.ancestry
    for (let i = 0; i < base; i++) shares[i] += descent[id][i]
  }
  assert.deepEqual(counts, r.groups)
  assert.equal(generation, r.generation)
  assert.equal(next, initial.people.length + r.births)
  assert.equal(present.size, next - r.deaths)
  const n = present.size,
    occupied = counts.filter(Boolean).length
  const origins = shares.map((x) => (n ? round(x / n) : null))
  const mean = n ? round(neanderthal / n) : null
  if (n) assert.ok(Math.abs(shares.reduce((a, b) => a + b) - n) < 1e-7)
  const means = sums.map((s) => (n ? round(s / n) : null))
  const sd = squares.map((s, i) =>
    n ? round(Math.sqrt(Math.max(0, s / n - (sums[i] / n) ** 2))) : null,
  )
  const extra = [
    w.genetics ? changed : null,
    adults ? round(cm / adults) : null,
    adults ? round(kg / adults) : null,
  ]
  const row = [
    r.year,
    n,
    occupied,
    founded,
    closed,
    solo,
    mixed,
    mean,
    r.births,
    r.deaths,
    r.meetings,
    r.aid,
    r.external,
    r.internal,
    r.raids,
    r.hunts,
    r.illness,
    generation,
    ...origins,
    ...r.species,
    ...extra,
    ...means,
    ...sd,
  ]
  table.push(row)
  rows.push([...row.slice(1, 18), origins, counts, r.species, ...extra, means])
}
assert.equal(idx, w.movements.length)
assert.deepEqual(
  households,
  w.people.map((p) => p.tribe),
)
assert.equal(next, w.people.length)
assert.ok(w.tribes.every((c) => c.food >= 0 && c.water >= 0 && c.wood >= 0))
assert.deepEqual(
  annual.at(-1).species,
  w.wildlife.map((s) => s.initial + s.born - s.hunted - s.lost),
)
const life = demographics(w)
const cohorts = []
for (let from = 0; from < annual.length - 1; from += 100) {
  const until = Math.min(from + 100, annual.length - 1)
  const cohort = demographics(w, 8 + from * YEAR, 8 + until * YEAR)
  cohorts.push({ from, until, ...cohort })
}
assert.equal(
  cohorts.reduce((n, r) => n + r.births, 0),
  life.births,
)
const summary = {
  rules: w.demography ? 'Foragers' : w.genetics ? 'Standard island' : 'Six traits',
  life,
  cohorts,
  traits: keys.length,
  mutationRate: w.genetics?.rate ?? null,
  cohortYears,
  comparisons,
  seed: w.origin,
  years: annual.length - 1,
  ticks: w.time - initial.time,
  firstMixed,
  firstMove: w.movements[0],
  deaths,
  peak: table
    .slice(1)
    .reduce((a, r) => (r[1] > a.population ? { year: r[0], population: r[1] } : a), { population: 0 }),
  firstAllMixed: table.slice(1).find((r) => r[1] && r[1] === r[6])?.[0],
  firstAbsence: Object.fromEntries(
    species.map((s, i) => [s.name, annual.find((r) => !r.species[i])?.year ?? null]),
  ),
  stores: Object.fromEntries(
    [
      'monitored',
      'leanDays',
      'hungryDays',
      'shortages',
      'fruit',
      'meat',
      'fish',
      'attacks',
      'pursuits',
    ].map((k) => [k, w.tribes.reduce((sum, c) => sum + c.ledger[k], 0)]),
  ),
  final: Object.fromEntries(header.map((h, i) => [h, table.at(-1)[i]])),
}
mkdirSync(dir, { recursive: true })
const save = (name, data) => writeFileSync(join(dir, name), data + '\n')
for (const [file, data] of Object.entries({
  annual: table,
  lineage: people,
  moves: events,
  camps: [['id', ...Object.keys(camps[0])], ...camps.map((c, i) => [i, ...Object.values(c)])],
})) {
  save(
    file + '.csv',
    data.map((row) => row.map((x) => (x == null ? '' : String(x))).join(',')).join('\n'),
  )
}
save(
  'traits.csv',
  [
    [
      'trait',
      'people_per_quartile',
      'children_lower',
      'children_upper',
      'reached_16_lower',
      'reached_16_upper',
      'new_mutations',
    ],
    ...comparisons,
  ]
    .map((r) => r.join(','))
    .join('\n'),
)
if (w.genetics)
  save(
    'mutations.csv',
    [['child_id', 'hour', 'trait', 'copy_index', 'before', 'after'], ...mutations]
      .map((r) => r.join(','))
      .join('\n'),
  )
save('summary.json', JSON.stringify(summary, null, 2))
const map = []
for (let z = -bounds.z; z <= bounds.z; z++) {
  let last = 0,
    start
  for (let x = -bounds.x; x <= bounds.x + 1; x++) {
    const h = height(x, z),
      band = h <= 0 ? 0 : h < 1 ? 1 : h < 3 ? 2 : h < 5 ? 3 : h < 8 ? 4 : 5
    if (band !== last) {
      if (last) (map[last] ??= []).push(start, z, x - start)
      start = x
      last = band
    }
  }
}
const data = {
  rows,
  camps,
  summary,
  map,
  year: YEAR,
  species: species.map((s) => s.name),
  ancestry: initial.tribes.map((c) => c.ancestry),
}
const template = read(new URL('./settlements.html', import.meta.url), 'utf8')
save(
  'index.html',
  template.trimEnd().replace('/*DATA*/null', () => JSON.stringify(data).replaceAll('<', '\\u003c')),
)
console.log('Verified', annual.length, 'annual observations and', w.people.length, 'people')
