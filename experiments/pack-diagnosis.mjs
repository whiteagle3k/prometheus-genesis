// Observe hourly after each complete transition. This script never changes
// movement, energy or the random streams. See docs/pack-diagnosis.md.
import assert from 'node:assert/strict'
import { annualIsland } from '../src/annualPersistence.js'
import { tick } from '../src/world.js'
import { DAY, month, yearHours } from '../src/species.js'
import { dist, clearPath } from '../src/island.js'
import { closeKin, balance } from '../src/wolves.js'
import { residual } from '../src/reserves.js'
import { patrolRadius } from '../src/dynamics.js'

const [number='13883',variant='resilient',omit] = process.argv.slice(2)
assert.ok(['resilient','resilientCold','seasonal','seasonalCold'].includes(variant))
const seed = Number(number)
const w = annualIsland(seed,variant)
const highStrain = process.env.EVOSIM_STRAIN==='high' && !!w.resilience
if (highStrain) w.resilience.highStrain=true
if (omit) {
  assert.equal(omit,'hunting')
  assert.ok(w.resilience)
  w.resilience.noHunting = true
}
const year = yearHours(w), ledger = w.links.wolves
const interval = 30 * DAY, history = []
const targets = [0,1,4,5] // deer, boar, ibex, moose
const sample = { fixes:0, seen:0, evade:0, closer:0, nearCentre:0,
  alone:0, site:0, distance:0, withPrey:0, territory:0, hungry:0, lagging:0, radius:0 }
function observe(wolves) {
  const prey = w.animals.filter(a => !a.dead && targets.includes(a.kind))
  for (const a of wolves) {
    if (w.time-a.born < year) continue
    const range = w.ranges.packs[a.pack], r = patrolRadius(w,range,true)
    sample.fixes++
    sample.territory += Math.PI * (r*w.region.km)**2
    sample.radius += dist(a,range.center)*w.region.km
    sample.hungry += Number(a.condition < 0.7)
    sample.site += Number(!!(a.scoutSite ?? range).mealSite)
    sample.alone += Number(!wolves.some(b=>b!==a && b.pack===a.pack && dist(a,b)<8))
    sample.lagging += Number(a.scoutUntil!=null && a.scoutUntil<=w.time)
    let nearest = Infinity, visible = false, fleeing = false, inRange = false
    for (const b of prey) {
      const d = dist(a,b)
      nearest = Math.min(nearest,d)
      if (!inRange && dist(b,range.center)<=r) inRange = true
      if (d>=13 || !clearPath(a,b)) continue
      if (b.evade>w.time) fleeing = true
      else visible = true
    }
    if (Number.isFinite(nearest)) {
      sample.distance += nearest*w.region.km
      sample.withPrey++
    }
    sample.closer += Number(nearest<13)
    sample.seen += Number(visible)
    sample.evade += Number(!visible && fleeing)
    sample.nearCentre += Number(inRange)
  }
}
function snapshot() {
  return {...sample, eaten:ledger.eaten, spent:ledger.spent, km:w.access.pathKm,
    walk:w.access.walkHours, attacks:w.packs.attempts, search:w.access.search,
    pursuits:w.access.pursuits, turns:w.ranges.turns,
    kills:targets.reduce((s,k)=>s+w.packs.kills[k],0),
    mass:w.packs.meat.wolf.created, spoiled:w.packs.meat.wolf.spoiled,
    calves:w.frontier.youngWolf, mice:w.frontier.mice.energy,
    hours:w.calibration.wolfHours}
}
function report(h, wolves, mark) {
  assert.ok(Math.abs(residual(w)) < 0.1)
  if (omit==='hunting') assert.equal(w.counts.hunts,0)
  for(const key of Object.keys(w.packs.meat))assert.equal(balance(w,key),0)
  const stock=targets.map(k=>{
    const a=w.wildlife[k], wolves=w.packs.kills[k]
    const alive=w.animals.filter(b=>b.kind===k && !b.dead).length
    assert.equal(alive,a.initial+a.born-a.hunted-a.lost)
    return {alive,born:a.born,humans:a.hunted,wolves,other:a.lost-wolves}
  })
  const total = snapshot(), before = history[h%interval] ?? history[0]
  const recent = Object.fromEntries(Object.keys(total).map(k=>[k,total[k]-before[k]]))
  console.log(JSON.stringify({seed,variant,highStrain,omit,mark,h,month:month(w.time,w),wolves:wolves.length,
    stock,total,recent,litters:w.packs.litters,pups:w.wildlife[7].born,
    yearlings:ledger.yearlings,starved:ledger.starved,early:ledger.early,orphaned:ledger.orphaned,
    aged:ledger.age,lastPair,lastLitter,kinOnly,noSex,newPairs:w.fieldwork.pairings}))
}
let lastPair=0, lastLitter=0, kinOnly=0, noSex=0
history[0]=snapshot()
for (let h=1; h<=5*year; h++) {
  const count = w.packs.litters
  tick(w)
  if (count!==w.packs.litters) lastLitter=h
  const wolves=w.animals.filter(a=>a.kind===7 && !a.dead)
  if (!(h%6)) observe(wolves)
  if (!(h%DAY) && wolves.length) {
    const adults = wolves.filter(a=>a.adult(w.time))
    let possible=false, both=false
    for (const a of adults) if (a.sex) for (const b of adults) if (!b.sex) {
      both=true
      if (!closeKin(a,b)) {
        possible=true
        if (a.pack===b.pack && a.partner===b.uid && b.partner===a.uid) lastPair=h
      }
    }
    if (!both) noSex++
    else if (!possible) kinOnly++
  }
  if (!wolves.length || !(h%year) || h===interval)
    report(h,wolves,!wolves.length?'loss':h===interval?'first':'annual')
  if (!wolves.length) break
  history[h%interval]=snapshot()
}
