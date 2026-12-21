import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { defaultSetup } from '../src/scenarios.js'
import { energyBalance } from '../src/nutrition.js'
const [seed, arm, calendar = '48'] = process.argv.slice(2)
const horizon = +calendar === 365 ? 10 : 60,
  days = +calendar,
  year = days * 24
assert(
  [48, 365].includes(days) && Number.isInteger(+seed) && Number.isInteger(+horizon) && +horizon > 0,
)
assert(['shared', 'nuclear', 'neutral', 'generations'].includes(arm))
const magic = false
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
  households: arm,
  ...(days === 365
    ? { cycle: 'full', connections: 'wildlands', adaptation: 'regional', trace: true, audit: true }
    : {}),
})
const age = (p) => ((p.died ?? w.time) - p.born) / year
// A separate time-zero export uses the same constructor as the trials.
if (process.argv[5] === '--pedigree') {
  for (const p of w.people) {
    console.log(
      JSON.stringify({
        seed: +seed,
        camp: p.tribe,
        id: p.id,
        sex: p.sex ? 'F' : 'M',
        ageMonths: Math.round(age(p) * 12),
        generation: p.generation,
        mother: p.parents[0] ?? '',
        father: p.parents[1] ?? '',
      }),
    )
  }
} else {
  let under18 = 0,
    under3Hours = 0,
    childDays = 0,
    grandDays = 0,
    residentDays = 0
  w.onCost = (p) => {
    if (age(p) < 18) under18++
    if (age(p) < 3) under3Hours++
  }
  const living = (q) => q && !q.died
  const grans = (p) => p.parents.map((id) => w.people[w.people[id].parents[0]]).filter(living)
  function census(t) {
    const alive = w.people.filter(living)
    const { births, deaths } = w.counts
    assert.equal(alive.length, 72 + births - deaths)
    assert.equal(
      w.tribes.reduce((n, c) => n + c.size, 0),
      alive.length,
    )
    assert.equal(energyBalance(w), 0)
    const s = w.households.stats
    assert.equal(s.cost, 1.25 * s.milk)
    const losses = w.people.filter((p) => p.died && p.reason === 'Hunger')
    const adults = alive.filter((p) => age(p) >= 18)
    let pairs = 0,
      firstDegree = 0
    for (const a of adults)
      for (const b of adults) {
        if (a.id >= b.id || a.tribe !== b.tribe) continue
        pairs++
        if (
          a.parents.includes(b.id) ||
          b.parents.includes(a.id) ||
          (a.parents.length === 2 && a.parents.every((id) => b.parents.includes(id)))
        )
          firstDegree++
      }
    console.log(
      JSON.stringify({
        seed: +seed,
        arm,
        days,
        year: t / year,
        alive: alive.length,
        births,
        deaths,
        u15: alive.filter((p) => age(p) < 15).length,
        older50: alive.filter((p) => age(p) >= 50).length,
        third: alive.filter((p) => p.generation === 3).length,
        withGran: alive.filter((p) => age(p) < 12 && grans(p).some((q) => q.tribe === p.tribe))
          .length,
        pairs,
        firstDegree,
        under18,
        under3Hours,
        childDays,
        grandDays,
        residentDays,
        hunger: losses.length,
        minor: losses.filter((p) => age(p) < 18).length,
        under3: losses.filter((p) => age(p) < 3).length,
        ...s,
        ...w.households.care,
      }),
    )
  }
  census(0)
  for (let t = 1; t <= horizon * year; t++) {
    tick(w)
    if (t % 24 === 0) {
      for (const p of w.people) {
        if (p.died || age(p) >= 12) continue
        childDays++
        const grand = grans(p)
        if (grand.length) grandDays++
        if (grand.some((q) => q.tribe === p.tribe)) residentDays++
      }
    }
    if (t % year === 0) census(t)
  }
}
