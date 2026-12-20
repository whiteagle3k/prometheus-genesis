// Run one world per process. Report at each anniversary or the last death.
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { dist } from '../src/island.js'
import { foodSecurity } from '../src/provisioning.js'
import { yearHours, season } from '../src/species.js'
import { defaultSetup } from '../src/scenarios.js'
import { energyBalance } from '../src/nutrition.js'
import { pairCounts } from '../src/networks.js'
import { census } from './dynasties.mjs'

const [mode, seed, magic, years, rules = 'current', supply = 'normal'] = process.argv.slice(2).filter(s => !s.startsWith('--'))
const exchange = { informed: 0.24, cache: 0.24, conflict: 0.24, exchange: 0.24, low: 0.14, high: 0.33, neutral: 0 }[rules]
const losses = process.argv.includes('--losses')
assert.ok(['calories','temperate','subarctic'].includes(mode))
assert.ok(['0','1'].includes(magic) && ['legacy','current','food','exchange','informed','cache','conflict','low','high','neutral'].includes(rules))
assert.ok(Number.isInteger(+seed) && Number.isInteger(+years) && +years > 0)
assert.ok(['normal', 'rich', 'scarce'].includes(supply))
const annual = mode !== 'calories'
const w = create(+seed, 12, {
  climate: true, demography: true, nutrition: true, specialize: true, innovation: true,
  magic: magic === '1', cooperation: rules !== 'legacy', crystalCulture: rules === 'current' || exchange != null, exchange: exchange != null, reciprocity: exchange,
  ...(annual ? { setup: { ...defaultSetup(), zone: mode, supply }, audit: true, trace: true,
    cycle: 'full', connections: 'wildlands', adaptation: 'regional' } : supply === 'normal' ? {} : { setup: { ...defaultSetup(), supply } }),
})
// Isolate the same dispute rules with no new emissaries. CLI research arm only.
if (rules === 'informed') w.exchange.informed = true
if (rules === 'cache') {
  w.exchange.openCache = true
  w.exchange.stats.cacheKcal = 0
}
if (rules === 'conflict') w.exchange.noRequests = true
const year = yearHours(w)
let exposure = 0
for (let t = 1; t <= +years * year; t++) {
  const previous = w.counts.deaths
  exposure += w.people.length - previous
  tick(w)
  // End of the death hour. Other camps may have supplies that cannot
  // realistically reach the person. Never transfer anything in this audit.
  if (losses && previous < w.counts.deaths) {
    const days = c => w.provisioning || w.region ? foodSecurity(w, c) : c.food / Math.max(1, c.size)
    for (const p of w.people) {
      if (p.died !== w.time || p.reason !== 'Hunger') continue
      const c = w.tribes[p.tribe]
      const other = w.tribes.filter(a => a !== c && a.size && days(a) >= 1)
      console.error(JSON.stringify({
        seed: +seed, magic: +magic, rules, year: Math.ceil(t/year), hour: t,
        season: season(w), id: p.id, age: Math.floor((w.time-p.born)/year),
        camp: c.id, remaining: c.size, atHearth: +(dist(c,p) <= 6),
        empty: +(days(c) === 0), otherStockedCamps: other.length,
        nearestStockedDistance: other.length ? Math.round(Math.min(...other.map(a => dist(a,p)))) : null,
      }))
    }
  }
  const n = w.people.length - w.counts.deaths
  if (t % year && n) continue
  const living = w.people.filter(p => !p.died)
  const hunger = w.people.filter(p => p.died && p.reason === 'Hunger')
  const kin = pairCounts(w)
  assert.equal(energyBalance(w), 0)
  assert.equal(w.tribes.reduce((s,c) => s+c.size, 0), n)
  assert.equal(n, living.length)
  assert.equal(n, 72+w.counts.births-w.counts.deaths)
  if (w.provisioning) assert.equal(w.provisioning.stored - w.provisioning.used,
    w.people.reduce((sum,p) => sum + (p.reserve ?? 0), 0))
  // Once everyone has died, each locally born female who reached 18 has
  // a complete reproductive history. Count daughters who also reached 18.
  const adultDaughters = w.people.slice(72).filter(p => p.sex && (p.died ?? w.time) - p.born >= 18 * year)
  const bornHere = adultDaughters.filter(p => p.parents[0] >= 72)
  if (w.exchange) {
    const s = w.exchange.stats
    const inTransit = living.reduce((n,p) => n + (p.errand?.kcal ?? 0), 0)
    assert.equal(s.sent, s.delivered + s.lost + inTransit)
    assert.equal(s.requests, s.gifts + s.trades + s.refused + s.unavailable)
    assert.equal(s.trips, s.requests + s.missed + living.filter(p => p.errand && !p.errand.back).length)
  }
  const magicRecord = w.magic && census(w)
  console.log(JSON.stringify({
    mode, supply, seed: +seed, magic: +magic, rules, year: Math.ceil(t/year), hours: t,
    n, births: w.counts.births, deaths: w.counts.deaths, hunger: hunger.length,
    hungryChildren: hunger.filter(p => p.died-p.born >= 3*year && p.died-p.born < 12*year).length,
    clashes: w.people.filter(p => p.died && p.reason.startsWith('Clash with')).length,
    mothers: living.filter(p => p.sex && w.time-p.born >= 18*year && w.time-p.born < 40*year).length,
    adultWomenBorn: adultDaughters.length, adultDaughtersOfLocals: bornHere.length,
    visits: w.links?.trips ?? w.provisioning?.trips, settled: w.links?.settled ?? w.provisioning?.settled,
    raids: w.relations?.raids ?? 0,
    localPairs: kin.local, distantPairs: kin.away, reunions: w.provisioning?.reunions,
    sharedKcal: w.provisioning?.shared, usedKcal: w.provisioning?.used, lessons: w.magic?.lessons,
    depth: magicRecord ? Math.max(...magicRecord.byEffect.map(e => e.consecutiveMasters.length)) : null,
    ...w.magic?.society?.stats,
    personHours: exposure, escalations: (w.region ?? w.provisioning)?.disputes - (w.region ?? w.provisioning)?.defused,
    contacts: w.relations.meetings, attacks: w.relations.external + w.relations.internal,
    interAttacks: w.relations.external, ...w.exchange?.stats,
  }))
  if (!n) break
}
