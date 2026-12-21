// node experiments/refuge.mjs 6648 150 alliance 5000 [365]
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { defaultSetup } from '../src/scenarios.js'
import { defaults, suggest } from '../src/placement.js'
import { pairCounts } from '../src/networks.js'
import { energyBalance } from '../src/nutrition.js'
import { rand } from '../src/island.js'
import { census } from './dynasties.mjs'

const [seed, founders, rules, years, calendar = '48'] = process.argv.slice(2)
const n = Number(founders),
  days = Number(calendar)
assert([72, 150, 300, 500].includes(n) && ['exchange', 'alliance'].includes(rules))
assert(
  [365, 48].includes(days) && Number.isInteger(+seed) && Number.isInteger(+years) && +years > 0,
)
const setup = defaultSetup()
let roster
if (n !== 72) {
  const count = Math.ceil(n / 12)
  const stream = { seed: +seed ^ 0x4032 }
  roster = []
  setup.sites = defaults(setup)
  setup.bands = Array.from({ length: count }, (_, i) => {
    const size = Math.floor(n / count) + Number(i < n % count)
    for (let j = 0; j < size; j++)
      roster.push({
        sex: roster.length % 2,
        years: j < Math.floor(size / 5) ? 5 + j : 16 + Math.floor(rand(stream) * 26),
      })
    return { kind: setup.bands[i % 6].kind, size }
  })
  setup.sites = suggest(setup, setup.sites)
  assert.equal(setup.sites.length, count)
}
if (days === 365) setup.zone = 'subarctic'
const w = create(+seed, 12, {
  setup,
  census: roster,
  magic: true,
  cooperation: true,
  exchange: true,
  alliances: rules === 'alliance',
  climate: true,
  demography: true,
  nutrition: true,
  specialize: true,
  innovation: true,
  crystalCulture: true,
  ...(days === 365
    ? { cycle: 'full', connections: 'wildlands', adaptation: 'regional', trace: true, audit: true }
    : {}),
})
assert.equal(!!w.alliances, rules === 'alliance')
const year = 24 * days
let lastBirth = 0,
  lastPair = 0,
  exposure = 0
for (let t = 1; t <= +years * year; t++) {
  exposure += w.people.length - w.counts.deaths
  const born = w.counts.births
  tick(w)
  const alive = w.people.length - w.counts.deaths
  if (born !== w.counts.births) lastBirth = Math.ceil(t / year)
  if (alive && t % year) continue
  assert.equal(alive, n + w.counts.births - w.counts.deaths)
  assert.equal(energyBalance(w), 0)
  assert.equal(
    w.tribes.reduce((sum, c) => sum + c.size, 0),
    alive,
  )
  const counts = Array(w.tribes.length).fill(0)
  for (const p of w.people) if (!p.died) counts[p.tribe]++
  assert.deepEqual(
    counts,
    w.tribes.map((c) => c.size),
  )
  const pairs = pairCounts(w)
  if (pairs.local + pairs.away) lastPair = Math.ceil(t / year)
  const s = w.exchange.stats
  assert.equal(
    s.sent,
    s.delivered + s.lost + w.people.reduce((sum, p) => sum + (p.errand?.kcal || 0), 0),
  )
  console.log(
    JSON.stringify({
      seed: +seed,
      founders: n,
      rules,
      days,
      horizon: +years,
      year: Math.ceil(t / year),
      alive,
      camps: counts.filter(Boolean).length,
      personHours: exposure,
      births: w.counts.births,
      lastBirth,
      lastPair,
      hunger: w.people.filter((p) => p.died && p.reason === 'Hunger').length,
      raids: w.relations.raids,
      depth: Math.max(...census(w).byEffect.map((e) => e.consecutiveMasters.length)),
      deliveries: s.deliveries,
      ...w.alliances?.stats,
    }),
  )
  if (!alive) break
}
