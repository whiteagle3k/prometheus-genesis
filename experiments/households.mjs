import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { create, tick } from '../src/world.js'
import { defaultSetup } from '../src/scenarios.js'
import { energyBalance, totalKcal } from '../src/nutrition.js'
import { foodSecurity } from '../src/provisioning.js'
import { dist } from '../src/island.js'
const [seed, arm, horizon, calendar = '48'] = process.argv.slice(2)
const days = +calendar,
  year = days * 24
assert(
  [48, 365].includes(days) && Number.isInteger(+seed) && Number.isInteger(+horizon) && +horizon > 0,
)
const magic = process.env.EVOSIM_NO_MAGIC !== '1'
const setup = defaultSetup()
if (days === 365) setup.zone = 'subarctic'
const w = create(+seed, 12, {
  setup,
  magic,
  cooperation: true,
  exchange: true,
  alliances: true,
  climate: true,
  demography: true,
  nutrition: true,
  specialize: true,
  innovation: true,
  crystalCulture: magic,
  households: arm === 'control' ? false : arm,
  ...(days === 365
    ? { cycle: 'full', connections: 'wildlands', adaptation: 'regional', trace: true, audit: true }
    : {}),
})
const age = (p) => ((p.died ?? w.time) - p.born) / year
// Optional hourly trace. The end-of-hour ledger is sampled after all decisions.
const traceId = Number(process.env.EVOSIM_CHILD)
const trace = [
  'hour,ageHours,hp,hunger,demand,milk,ill,thirst,distance,pantry,local,mother,motherNear,motherHunger,motherMilk,fire',
]
let childMilk = 0
function traceChild(p) {
  const camp = w.tribes[p.tribe],
    mother = w.people[p.parents[0]]
  trace.push(
    [
      w.time,
      w.time - p.born,
      p.hp,
      p.hunger,
      p.lastKcal,
      childMilk,
      p.ill,
      p.thirst,
      dist(p, camp),
      totalKcal(camp.diet.stock),
      Math.round(foodSecurity(w, camp) * Math.max(1, camp.size) * 2400),
      mother?.id,
      Number(mother && !mother.died && dist(mother, p) <= 5),
      mother?.hunger,
      mother?.milkAt === w.time ? mother.milkUsed : 0,
      camp.fire,
    ].join(','),
  )
}
let exposure = 0,
  lastBirth = 0,
  under18 = 0
const work = [0, 0, 0],
  adults = [0, 0],
  energy = [0, 0],
  mass = [0, 0],
  losses = []
w.onCost = (p, cost, i) => {
  if (p.id === traceId) childMilk = p.hunger * 48 + cost
  exposure++
  if (i !== undefined) work[i]++
  if (age(p) < 18) {
    under18++
    return
  }
  adults[p.sex]++
  mass[p.sex] += p.body.mass
  energy[p.sex] += cost
}
w.onLoss = (p, c) => {
  if (p.reason !== 'Hunger' || age(p) >= 18) return
  const distance = dist(p, c),
    local = Math.round(foodSecurity(w, c) * Math.max(1, c.size) * 2400)
  losses.push({
    seed: +seed,
    arm,
    days,
    hour: w.time,
    id: p.id,
    age: Math.floor(age(p)),
    ...(!magic
      ? {
          months: Math.floor(12 * age(p)),
          motherAlive: p.parents.length ? Number(!w.people[p.parents[0]].died) : null,
          motherNear: p.parents.length
            ? Number(!w.people[p.parents[0]].died && dist(w.people[p.parents[0]], p) <= 5)
            : null,
          keeper: Number(
            w.people.some(
              (q) =>
                !q.died &&
                q.hp > 0 &&
                q.energy >= 1 &&
                q.tribe === c.id &&
                age(q) >= 14 &&
                dist(q, c) <= 6,
            ),
          ),
        }
      : {}),
    distance: +distance.toFixed(2),
    near: distance <= 6 ? 1 : 0,
    stock: totalKcal(c.diet.stock),
    local,
    members: c.size,
    other: w.tribes.filter((t) => t !== c && t.size && foodSecurity(w, t) >= 1).length,
  })
}
const sum = (a, f) => a.reduce((s, p) => s + f(p), 0)
for (let t = 1; t <= +horizon * year; t++) {
  // Diagnostic replay of the same newborn. Earlier differences in the
  // population would make a numeric person ID an invalid match.
  if (arm === 'foster' && w.time === Number(process.env.EVOSIM_PROTECT_FROM))
    w.households.protected = true
  const child = w.people[traceId]
  const observe = child && !child.died && w.households && age(child) < 0.5
  const born = w.counts.births
  tick(w)
  if (observe) {
    // For an exclusively nursed infant the change in debt estimates intake.
    // The hunger ceiling can clip the result near starvation.
    childMilk = Math.round(Math.min(110 * 48, childMilk) - child.hunger * 48)
    traceChild(child)
  }
  if (born !== w.counts.births) lastBirth = Math.ceil(t / year)
  const alive = w.people.length - w.counts.deaths
  if (alive && t % year) continue
  assert.equal(alive, 72 + w.counts.births + (w.households?.stats.arrivals ?? 0) - w.counts.deaths)
  assert.equal(energyBalance(w), 0)
  assert.equal(
    sum(w.tribes, (c) => c.size),
    alive,
  )
  const s = w.exchange.stats
  assert.equal(s.sent, s.delivered + s.lost + sum(w.people, (p) => p.errand?.kcal || 0))
  const f = w.region ?? w.provisioning
  const living = w.people.filter((p) => !p.died)
  const kids = w.people.slice(72).filter((p) => !p.external)
  const women = kids.filter((p) => p.sex && age(p) >= 18 && p.born <= 8 + 25 * year)
  const daughters = kids.filter(
    (p) => p.sex && age(p) >= 18 && women.includes(w.people[p.parents[0]]),
  )
  const genes = living.flatMap((p) => p.alleles)
  const diversity = genes.length
    ? (genes.reduce((r, v, i) => r + Number(i % 2 === 0 && v !== genes[i + 1]), 0) * 2) /
      genes.length
    : null
  console.log(
    JSON.stringify({
      seed: +seed,
      arm,
      days,
      horizon: +horizon,
      year: Math.ceil(t / year),
      alive,
      births: w.counts.births,
      lastBirth,
      exposure,
      under18,
      hunger: w.people.filter((p) => p.died && p.reason === 'Hunger').length,
      minor: losses.length,
      infant: losses.filter((l) => l.age < 3).length,
      outside: w.people.filter((p) => p.external).length,
      cross: kids.filter(
        (p) => w.people[p.parents[0]].birthCamp !== w.people[p.parents[1]].birthCamp,
      ).length,
      diversity,
      women: women.length,
      daughters: daughters.length,
      work,
      adults,
      energy,
      mass,
      delivered: work.map((_, i) => sum(w.tribes, (c) => c.diet.delivered[i])),
      saved: f.saved,
      retrieved: f.retrieved,
      rot: f.rot,
      stats: w.households?.care
        ? { ...w.households.stats, ...w.households.care }
        : w.households?.stats,
    }),
  )
  if (!alive) break
}
if (process.env.EVOSIM_TRACE && trace.length > 1)
  writeFileSync(process.env.EVOSIM_TRACE, trace.join('\n') + '\n')
for (const row of losses) console.error(JSON.stringify(row))

// Optionally export the full direct lineage of arrivals, including zero offspring.
if (process.env.EVOSIM_LINEAGE) {
  const rows = w.people
    .filter((p) => p.external)
    .map((p) => {
      const children = w.people.filter((q) => q.parents.includes(p.id))
      return [
        +seed,
        days,
        p.id,
        p.birthCamp,
        p.sex,
        children.length,
        children.filter((q) => age(q) >= 18).length,
      ]
    })
  writeFileSync(process.env.EVOSIM_LINEAGE, rows.map((row) => row.join(',') + '\n').join(''))
}
