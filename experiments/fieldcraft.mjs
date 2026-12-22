// One paired arm. Run the same command with different arms and the same seed.
// node experiments/fieldcraft.mjs calibrated 6648 team 200
import assert from 'node:assert/strict'
import { create, tick, YEAR, familyStats } from '../src/world.js'
import { energyBalance } from '../src/nutrition.js'

const team = { hunting:true, reports:true }
export const trials = {
  control:false, tracking:{hunting:true}, reports:{reports:true}, team,
  outposts:{...team,camps:true}, seasonal:{...team,seasonal:true}, combined:true,
}
const [preset, id, trial, duration] = process.argv.slice(2)
const seed = Number(id), years = Number(duration)
assert.ok(['calibrated','watch','physical'].includes(preset) && Object.hasOwn(trials,trial))
assert.ok(Number.isInteger(seed) && Number.isInteger(years) && years > 0)
const magic = preset !== 'physical'
const w = create(seed,12,{
  audit:true, magic, cooperation:true, exchange:true, crystalCulture:magic,
  trace:true, demography:true, specialize:true, innovation:true, climate:true,
  ...(preset !== 'watch' && {calibration:'combined',nutrition:true,foodWeb:'seasonal',alliances:true}),
  yearDays:48,avoidCamps:true,fieldcraft:trials[trial],
})
const start = w.time
assert.equal(YEAR,1152)
assert.equal(w.people.length,72)
let alive = w.people.slice(), personHours = 0, huntingHours = 0, returnHours = 0
let trips = 0, lastBirth = 0, extinct = 0
const pickup = new Map()
const total = fn => w.tribes.reduce((sum,c) => sum + fn(c),0)
function sample(year) {
  assert.equal(w.time-start,year*YEAR)
  assert.equal(alive.length,72+w.counts.births-w.counts.deaths)
  if (w.nutrition) assert.equal(energyBalance(w),0)
  const f = w.fieldwork, e = w.expeditions, s = w.seasonalMoves
  if (f) assert.equal(f.trips,trips)
  console.log(JSON.stringify({
    preset,seed,trial,year,people:alive.length,occupied:new Set(alive.map(p=>p.tribe)).size,
    births:w.counts.births,deaths:w.counts.deaths,
    hunger:w.people.filter(p=>p.died && p.reason==='Hunger').length,
    pairs:total(c=>familyStats(w,c.id).pairs), lastBirth, extinct, personHours,
    animals:w.animals.filter(a=>!a.dead).length, wolves:w.animals.filter(a=>!a.dead && a.kind===7).length,
    tracks:f?.tracks??0, ambushes:f?.ambushes??0, reports:f?.porters??0,
    attempts:total(c=>c.ledger.attempts), kills:w.counts.hunts, huntingHours,
    trips,returnHours,meat:total(c=>c.diet ? c.diet.delivered[1] : c.ledger.meat),
    outposts:e?.opened??0, nights:e?.nights??0, fieldTrips:e?.delivered??0,
    moves:s?.moves??0, movingHours:s?.moveHours??0,
  }))
}
sample(0)
for (let hour=1; hour<=years*YEAR; hour++) {
  personHours += alive.length
  const born = w.counts.births
  tick(w)
  if (born !== w.counts.births) lastBirth = hour
  for (const p of alive) {
    if (p.died) { pickup.delete(p.id); continue }
    if (p.action==='hunt' || p.action==='butcher' || p.expedition || p.cargo==='meat' || pickup.has(p.id)) huntingHours++
    if (p.cargo === 'meat' && p.load > 0) {
      if (!pickup.has(p.id)) pickup.set(p.id,hour)
    } else if (pickup.has(p.id)) {
      if (p.action==='home' && !p.load) {
        trips++
        returnHours += hour-pickup.get(p.id)
      }
      pickup.delete(p.id)
    }
  }
  if (born !== w.counts.births || alive.length !== w.people.length-w.counts.deaths) {
    alive = w.people.filter(p=>!p.died)
    if (!alive.length && !extinct) extinct = hour
  }
  if (hour%YEAR===0) sample(hour/YEAR)
}
