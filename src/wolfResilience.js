// Experimental seasonal runs only. See docs/wolf-resilience.md.
import { legRatio } from './bottlenecks.js'
import { clearPath, dist, spot } from './island.js'
import { DAY, season, yearHours } from './species.js'
import { packStep } from './disturbance.js'
import { wolfStride } from './access.js'
import { markRange } from './territory.js'

export function startWolfResilience(w) {
  if (!w.resilience?.wolves) return
  w.resilience.pack ??= { revisits:0, recoveredKg:0, restingHours:0, trailHours:0, ungulateKills:0 }
}

// Keep the annual GPS-derived reference at 17.8 km/day. Count only the last
// completed leg, including a failed chase or a trip to a previous kill.
export function movementCost(w,a) {
  if (!w.resilience?.wolves || w.time-a.born < yearHours(w)) return 1
  const km = a.lastWolfFix ? dist(a,a.lastWolfFix)*w.region.km : 0
  a.lastWolfFix = { x:a.x, z:a.z }
  const stats = w.resilience.pack
  if (km > 0) stats.trailHours++
  else stats.restingHours++
  const chasing=w.limits && a.chasingAt===w.time-1
  const ratio=w.limits?.travel?legRatio(km,chasing):(9.9 + (15.8-9.9)*km*DAY/17.8)/15.8
  if(chasing){
    const s=w.limits.stats
    s.pursuitSteps++
    s.pursuitKm+=km
    s.pursuitKcal+=a.daily/DAY*ratio
  }
  w.onWolfLeg?.(km,a.daily/DAY*ratio,!!a.pursuit,a)
  return ratio
}

// Large kills are finite and open to all consumers. Save the location and
// date of the last kill. A wolf must return to learn whether food remains.
export function markCarcass(w,a,meat) {
  if (meat.kind===2) return
  w.resilience.pack.ungulateKills++
  if (meat.available<(w.winterDiet?5:20)) return
  if(meat.available>=20)meat.expires=w.time+DAY*[5,3,6,10][season(w)]
  meat.killedAt=w.time
  const range=a.scoutSite ?? w.ranges.packs[a.pack]
  range.mealSite={x:meat.x,z:meat.z,source:meat.source,expires:meat.expires}
}

export function handleCarcass(w,a,nearby,feed) {
  const range=a.scoutSite ?? w.ranges.packs[a.pack]
  const target=range.mealSite
  if (!target) return false
  if (target.expires<=w.time) {
    delete range.mealSite
    return false
  }
  // Crepuscular patrols leave the carcass unguarded. Other scavengers
  // can remove every portion while the party is away.
  const hour=w.time%DAY
  if ((hour===5 || hour===18) && a.condition>0.7 && dist(a,target)<=1.5) {
    markRange(w,a)
    const step=wolfStride(w,a)
    packStep(w,a,spot(w.packs,target,step,step*0.75),step)
    return true
  }
  if (dist(a,target)>1.5 || !clearPath(a,target)) {
    packStep(w,a,target,wolfStride(w,a))
    return true
  }
  const meat=w.carcasses.find(c=>c.source===target.source && c.available && c.expires>w.time)
  if (!meat) {
    delete range.mealSite
    return false
  }
  const before=meat.available
  feed(w,nearby.filter(b=>dist(b,meat)<5 && clearPath(b,meat)),meat)
  if (before>meat.available) {
    w.access.meals++
    w.resilience.pack.revisits++
  } else w.access.resting++
  if (!meat.available) delete range.mealSite
  return true
}
