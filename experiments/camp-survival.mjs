// One deterministic simulation. A = old rules, B = occupied-camp avoidance.
// node experiments/camp-survival.mjs 6648 B watch > 6648-B.ndjson
// Use "calibrated" to include the new load-cost rule and measure food in kcal.
import assert from 'node:assert/strict'
import { create, tick, YEAR, familyStats } from '../src/world.js'
import { yearHours } from '../src/species.js'

const seed = Number(process.argv[2])
const arm = process.argv[3]
assert.ok(Number.isSafeInteger(seed) && ['A','B'].includes(arm))
const preset = process.argv[4] ?? 'watch'
assert.ok(['watch','calibrated'].includes(preset))
const calibrated = preset === 'calibrated'
// Optional sensitivity run. Keep the exact old hour-zero decisions and positions,
// then switch rules just before the first tick. No initial relocation.
const delayed = process.argv[5] === 'delayed'
assert.ok(process.argv[5] === undefined || (delayed && arm === 'B'))
const w = create(seed,12,{
  audit:true, magic:true, cooperation:true, exchange:true, crystalCulture:true,
  trace:true, demography:true, specialize:true, innovation:true, climate:true,
  ...(calibrated && {calibration:'combined',nutrition:true,foodWeb:'seasonal',alliances:true}),
  yearDays:48, avoidCamps:arm === 'B' && !delayed,
})
if (delayed) w.avoidCamps = true
assert.equal(yearHours(w),48 * 24)
assert.equal(YEAR,yearHours(w))
assert.equal(Boolean(w.avoidCamps),arm === 'B')
const start = w.time, founders = w.people.length
const loads = new Map()
let personHours = 0, trips = 0, loadedHours = 0, oneHour = 0
let low = founders, high = founders, lowAt = 0, highAt = 0
const ledger = key => w.tribes.reduce((sum,c) => sum + c.ledger[key],0)

function sample(year) {
  const people = w.people.filter(p => !p.died)
  const animals = w.animals.filter(a => !a.dead)
  const causes = {}
  for (const p of w.people) if (p.died) causes[p.reason] = (causes[p.reason] ?? 0) + 1
  assert.equal(people.length,founders + w.counts.births - w.counts.deaths)
  assert.equal(w.time - start,year * YEAR)
  const diet = (key,i) => w.tribes.reduce((sum,c) => sum + c.diet[key][i],0)
  const energy = calibrated ? {
    deliveredKcal:[0,1,2].map(i => diet('delivered',i)),
    eatenKcal:[0,1,2].map(i => diet('eaten',i)),
    expenseKcal:w.tribes.reduce((sum,c) => sum + c.diet.expense,0),
    pairs:w.tribes.reduce((sum,c) => sum + familyStats(w,c.id).pairs,0),
    pregnancies:people.filter(p => p.due).length,
  } : {}
  console.log(JSON.stringify({
    seed,arm,...(delayed && {delayed}),year,people:people.length,camps:new Set(people.map(p => p.tribe)).size,
    animals:animals.length,wolves:animals.filter(a => a.kind === 7).length,
    ...w.counts,causes,personHours,low,lowAt,high,highAt,
    trips,loadedHours,oneHour,meat:ledger('meat'),fish:ledger('fish'),fruit:ledger('fruit'),
    monitored:ledger('monitored'),hungryDays:ledger('hungryDays'),leanDays:ledger('leanDays'),
    attempts:ledger('attempts'), attacks:ledger('attacks'),
    predatorDeaths:ledger('predatorDeaths'),...energy,
  }))
}
sample(0)
for (let hour = 1; hour <= 200 * YEAR; hour++) {
  personHours += w.people.length - w.counts.deaths
  tick(w)
  const count = w.people.length - w.counts.deaths
  if (count < low) { low = count; lowAt = hour }
  if (count > high) { high = count; highAt = hour }
  for (const p of w.people) {
    if (p.cargo === 'meat' && p.load > 0 && !p.died) {
      if (!loads.has(p)) loads.set(p,w.time)
    } else if (loads.has(p)) {
      if (p.action === 'home' && !p.load && !p.died) {
        const elapsed = w.time - loads.get(p)
        trips++
        loadedHours += elapsed
        if (elapsed === 1) oneHour++
      }
      loads.delete(p)
    }
  }
  if (hour % YEAR === 0) sample(hour / YEAR)
}
