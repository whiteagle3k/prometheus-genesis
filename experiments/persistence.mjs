// Run one closed island. Output a census at each anniversary or extinction.
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { defaultSetup } from '../src/scenarios.js'
import { mature, relatives } from '../src/networks.js'
import { foodSecurity } from '../src/provisioning.js'
import { energyBalance } from '../src/nutrition.js'
import { dist } from '../src/island.js'

const [seed, arm, horizon = '5000', calendar = '48'] = process.argv.slice(2)
const days = +calendar,
  year = days * 24
assert(
  [365, 48].includes(days) && Number.isInteger(+seed) && Number.isInteger(+horizon) && +horizon > 0,
)
assert(['control', 'window', 'yield', 'both', 'dig', 'feeding'].includes(arm))
const setup = defaultSetup()
if (days === 365) setup.zone = 'subarctic'
const w = create(+seed, 12, {
  dailyWindow: arm === 'window' || arm === 'both',
  plantYield: arm === 'yield' || arm === 'both' ? 1.2 : 1,
  sharedFeeding: arm === 'feeding',
  fastDigging: arm === 'dig',
  setup,
  magic: true,
  cooperation: true,
  exchange: true,
  alliances: true,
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
const start = w.time
const n = w.people.length
assert.equal(n, 72)
let exposure = 0,
  lastBirth = 0,
  lastPair = 0
let gates = {}
const count = (k) => (gates[k] = (gates[k] || 0) + 1)
for (let t = 1; t <= +horizon * year; t++) {
  exposure += w.people.length - w.counts.deaths
  const born = w.counts.births
  tick(w)
  if (born !== w.counts.births) lastBirth = Math.ceil(t / year)
  const alive = w.people.length - w.counts.deaths
  if (alive && w.time % 24 && t % year) continue
  const living = w.people.filter((p) => !p.died)
  if (w.time % 24 === 0) {
    const men = living.filter((p) => !p.sex && mature(w, p))
    for (const p of living)
      if (p.sex && mature(w, p)) {
        if (p.due || p.nextChild > w.time) {
          count('spacing')
          continue
        }
        if (p.hp < 75 || p.hunger > 55) {
          count('condition')
          continue
        }
        if (foodSecurity(w, w.tribes[p.tribe]) < 0.75) {
          count('food')
          continue
        }
        const mates = men.filter((q) => q.hp > 60 && !relatives(w.people, p, q))
        if (!mates.length) {
          count('noPartner')
          continue
        }
        const known = mates.filter((q) => p.bonds[q.id] > 5)
        if (!known.length) {
          count('noBond')
          continue
        }
        count(known.some((q) => dist(p, q) < 6) ? 'ready' : 'apart')
      }
  }
  if (alive && t % year) continue
  assert.equal(energyBalance(w), 0)
  assert.equal(alive, n + w.counts.births - w.counts.deaths)
  const sizes = w.tribes.map(() => 0)
  for (const p of living) sizes[p.tribe]++
  assert.deepEqual(
    sizes,
    w.tribes.map((c) => c.size),
  )
  const s = w.exchange.stats
  assert.equal(
    s.sent,
    s.delivered + s.lost + w.people.reduce((a, p) => a + (p.errand?.kcal || 0), 0),
  )
  const women = living.filter((p) => p.sex && mature(w, p))
  const men = living.filter((p) => !p.sex && mature(w, p))
  const paired = women.filter((p) => men.some((q) => !relatives(w.people, p, q)))
  if (paired.length) lastPair = Math.ceil(t / year)
  const deaths = w.people.filter((p) => p.died)
  const hungry = deaths.filter((p) => p.reason === 'Hunger')
  const adult = (p) => (p.died ?? w.time) - p.born >= 18 * year
  const cohort = w.people.slice(n).filter((p) => w.time - p.born >= 18 * year)
  const kcal = w.tribes.map((c) => c.diet.delivered)
  console.log(
    JSON.stringify({
      seed: +seed,
      arm,
      days,
      horizon: +horizon,
      year: Math.ceil(t / year),
      hours: w.time - start,
      alive,
      camps: sizes.filter(Boolean).length,
      women: women.length,
      paired: paired.length,
      men: men.length,
      exposure,
      births: w.counts.births,
      lastBirth,
      lastPair,
      hunger: hungry.length,
      childHunger: hungry.filter((p) => !adult(p)).length,
      background: deaths.filter((p) => p.reason === 'Background mortality').length,
      cohort: cohort.length,
      reached18: cohort.filter(adult).length,
      fish: w.fish.reduce((a, r) => a + r.available, 0),
      game: w.animals.length,
      plants: w.groves.reduce((a, g) => a + g.available, 0),
      kcal: [0, 1, 2].map((i) => kcal.reduce((a, r) => a + r[i], 0)),
      demand: w.tribes.reduce((a, c) => a + c.diet.expense, 0),
      gates,
    }),
  )
  gates = {}
  if (!alive) break
}

// A retrospective cohort requires the entire history. Use stderr for
// the optional audit so the yearly data can be compared byte for byte.
if (process.argv.includes('--cohort')) {
  assert.equal(w.counts.deaths, w.people.length)
  const age = (p) => (p.died - p.born) / year
  const children = new Map()
  for (const p of w.people.slice(n)) {
    const id = p.parents[0]
    if (!children.has(id)) children.set(id, [])
    children.get(id).push(p)
  }
  for (const p of w.people.slice(n)) {
    const brood = children.get(p.id) ?? []
    console.error(
      JSON.stringify({
        seed: +seed,
        arm,
        days,
        id: p.id,
        sex: p.sex ? 'F' : 'M',
        birthYear: Math.ceil((p.born - start) / year),
        deathAge: Math.floor(age(p)),
        cause: p.reason,
        children: brood.length,
        daughters: brood.filter((q) => q.sex).length,
        adultDaughters: brood.filter((q) => q.sex && age(q) >= 18).length,
      }),
    )
  }
}
