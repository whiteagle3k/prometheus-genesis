import { activePace } from './walking.js'
import { rawRootEnergy } from './winterDiet.js'
import { extraPlants } from './craft.js'
// Legacy trials use whole field units. The portions trial divides roots into smaller pieces.
// Rates are gross on-patch estimates. See docs/seasonal-trials/README.md.
import { dist, returnSteps, staminaPace } from './island.js'
import { hungerKcal, plantKcal } from './nutrition.js'

import { startStorage } from './seasonalStorage.js'
import { applyEpoch } from './epochs.js'

export const resilienceVariants = ['resilient','resilientCold']
export const seasonalVariants = ['seasonal', 'coldControl', 'seasonalCold', 'transition',...resilienceVariants]

export function startForaging(w, variant) {
  if (!seasonalVariants.includes(variant) || w.frontier?.mode !== 'closed' ||
      w.setup?.zone !== 'temperate' || w.yearDays !== 365) throw Error('Invalid seasonal island')
  const enabled = variant !== 'coldControl'
  const epoch = variant === 'transition' ? 'transition' : variant === 'seasonal' || variant === 'resilient' ? 'mild' : 'cold'
  w.foraging = {
    variant, epoch, trips: enabled, memory: enabled, reserves: enabled, storage: enabled,
    stats: { starts: 0, workHours: 0, baskets: 0, topUps: 0, plantUnits: 0,
      rootBaskets: 0, rootUnits: 0, harvestKcal: 0 },
  }
  applyEpoch(w)
  startStorage(w)
}

export const underground = kind => kind === 3 || kind === 10 || kind === 12
const preparationShare=kind=>kind===3 ? .05 : kind===10 ? .10 : .15
export const basketSize = p => 3 + Math.floor(3 * p.skills.gather) + extraPlants(p)

export function pickingRate(p, kind) {
  if (underground(kind)) return 1615 + Math.round(340 * p.skills.gather)
  if (kind === 5 || kind === 8 || kind === 14) return 5711
  return 2000
}

// Decide using only the actual sighting or a past observation. Do not query
// the current stock at a distant site. Reserve time to carry the load back.
export function gatherTravel(w,p){
  return w.logisticsStudy && w.metricWalking && w.time-p.born>=12*8760
}

// Charge every started quarter of travel. Disallow a harvest in an
// interval spent entirely in transit. Search decisions retain their pace.
export function workQuarters(w,p,target){
  const approach=dist(p,target)/activePace(w,p)
  return Math.max(0,4-Math.ceil(4*approach-1e-9))
}

export function planBasket(w, p, c, site) {
  const hour = w.time % 24
  if (hour < 6 || hour >= 21) return null
  const age=w.subsistence ? Math.floor((w.time-p.born)/8760) : 18
  const young=age<12
  const pace = (young ? 1.65 : p.body?.pace ?? 2.6) * (p.wound > w.time ? 0.65 : 1) * staminaPace(p)
  const direct=gatherTravel(w,p)
  const speed=direct?activePace(w,p):pace
  const out = direct ? Math.ceil(4*dist(p,site)/speed)/4 : Math.max(0,Math.ceil(dist(p,site)/speed)-1)
  const steps=returnSteps(site,c)
  const back = Math.ceil((direct?Math.max(steps,dist(site,c)):steps)/(speed*(p.body?.loaded??.86)))
  const work = Math.min(4, 21 - hour - out - back)
  if (work < 1) return null
  const kcal = plantKcal(site.kind, c.diet)
  let rate = Math.round(pickingRate(p, site.kind)*(young ? .35+.05*(age-5) : 1))
  if(w.foodAccess && !w.legacyDig && underground(site.kind)){
    // Some labor goes into sorting and removing fibrous tissue.
    // The existing kcal represent edible portions, so charge time only.
    if(young)rate=Math.min(rate,Math.round(163*(1+.1*(age-8))))
    const prep=preparationShare(site.kind)
    rate=Math.round(rate*(1-prep))
  }
  // A fifth of a soft fruit unit is 160–284 kcal. Older children
  // can carry two fifths, or up to a quarter of a tuber unit.
  const limit=young ? (underground(site.kind) ? (age<10 ? .2 : .25) : (age<8 ? .2 : .4)) : basketSize(p)
  if(w.range?.portions && underground(site.kind)){
    // This fraction is a unit of accounting, not an individual root.
    const piece=kcal/20
    const pieces=Math.min(Math.floor(site.available*20+1e-8),limit*20,Math.floor(work*rate/piece))
    if(!pieces)return null
    return {units:pieces/20,hours:Math.ceil(pieces*piece/rate),rate,kcal,pieces,piece}
  }
  if(young){
    if(site.available<1 || work*rate<limit*kcal)return null
    return {units:limit,hours:Math.ceil(limit*kcal/rate),rate,kcal,smallFruit:true}
  }
  const units = Math.min(site.available, limit, Math.floor(work * rate / kcal))
  if (!units) return null
  return { units, hours: Math.ceil(units * kcal / rate), rate, kcal }
}

// Check every hour. A broken sequence loses unfinished work. Anything
// already dug is still on the traveller, vulnerable to the usual hazards.
export function continueBasket(w, p, c, local) {
  const job = p.gatherTrip
  if (!job || job.at !== w.time - 1 || p.wound > w.time || p.energy < 18 ||
      p.thirst > 75 || p.bringChild > w.time || p.returning ||
      (p.load && (p.cargo !== 'fruit' || p.plant !== job.kind))) return null
  // Reserves hold hunger near 85. Aborting every hour at 82 otherwise
  // makes a two-hour dig impossible, even at a stocked patch. Stop with
  // the first unit in hand. Thirst, danger and the walk home still matter.
  const young=w.subsistence && w.time-p.born<12*8760
  if(p.hunger>82 && (!(w.range?.finishUnit || young) || p.load || !(job.credit>0)))return null
  const site = local.find(g => g.uid === job.uid && g.available > 0 && dist(p, g) < 0.7)
  if (!site) return null
  const speed=gatherTravel(w,p)?activePace(w,p)*(p.load?1:(p.body?.loaded??.86)):
    (young ? 1.65 : p.body?.pace ?? 2.6) * (p.body?.loaded ?? 0.86) * staminaPace(p)
  const steps=returnSteps(site,c)
  const back=Math.ceil((gatherTravel(w,p)?Math.max(steps,dist(site,c)):steps)/speed)
  const next = job.pieces ? 1 : Math.ceil((job.kcal - job.credit) / job.rate)
  if (w.time % 24 + next + back > 21) return null
  return site
}

// Run up to four local work intervals per world hour. Credit is in
// quarter-kcal so integer arithmetic preserves even a non-divisible rate.
// Earlier work remains in cargo when the worker is interrupted.
export function digQuarter(w,p,site,job){
  const stats=w.range.stats
  job.credit+=job.rate
  stats.digQuarters++
  const count=Math.min(job.pieces, Math.floor(job.credit/(4*job.piece)))
  const dug=Math.round(site.harvest(w,count/20)*20)
  job.credit-=dug*job.piece*4
  job.pieces-=dug
  stats.dugKcal+=dug*job.piece
  // Only the generic edible tuber is modelled as ready for field consumption.
  // Keep at least one piece to carry, with no credit to the camp until delivery.
  const snack=site.kind===3 && p.hunger>82 && !p.load ? Math.max(0,dug-1) : 0
  if(snack){
    const energy=w.winterDiet ? rawRootEnergy(snack*job.piece) : snack*job.piece
    w.onIntake?.(p,energy,'field')
    stats.fieldKcal+=energy
    p.hunger-=energy/hungerKcal
  }
  if(dug){
    p.load=(Math.round(p.load*20)+dug-snack)/20
    p.plant=site.kind
    p.cargo='fruit'
  }
  return dug
}

function digHour(w,p,site,job,stats,quarters){
  const first=!p.load
  let made=0,ticks=0
  for(;ticks<quarters && job.pieces && site.available;ticks++)
    made+=digQuarter(w,p,site,job)
  const timed=w.returns??w.timedDig
  if(timed){
    p.digTicks=ticks
    timed.digTicks+=ticks
    w.foodAccess.rootPrep+=preparationShare(site.kind)*ticks/4
  }
  if(made){
    if(first){stats.baskets++;stats.rootBaskets++}
    else stats.topUps++
    stats.plantUnits+=made/20
    stats.rootUnits+=made/20
    stats.harvestKcal+=made*job.piece
  }
  if(!site.available || !job.pieces || job.spent>=job.hours)p.gatherTrip=null
  return made/20
}

export function gatherHour(w, p, site, quarters=4) {
  if(!quarters)return 0
  const stats = w.foraging.stats
  let job = p.gatherTrip
  if (!job || job.uid !== site.uid || job.at !== w.time - 1) {
    if (p.load) return 0
    const plan = planBasket(w, p, w.tribes[p.tribe], site)
    if (!plan) return 0
    job = p.gatherTrip = { ...plan, uid: site.uid, kind: site.kind, credit: 0, spent: 0 }
    stats.starts++
  }
  if(w.logisticsStudy)quarters=Math.min(quarters,Math.round((job.hours-job.spent)*4))
  job.at = w.time
  job.spent+=quarters/4
  stats.workHours+=quarters/4
  if(w.onDig && underground(site.kind))w.onDig()
  if(w.foodAccess && !w.legacyDig && underground(site.kind)){
    p.dugAt=w.time
    w.foodAccess.dugHours++
    const timed=w.returns??w.timedDig
    if(!timed || !job.pieces){
      w.foodAccess.rootPrep+=preparationShare(site.kind)
      if(timed){p.digTicks=4;timed.digTicks+=4}
    }
  }
  if(job.pieces)return digHour(w,p,site,job,stats,quarters)
  job.credit += job.rate*quarters/4
  const earned = job.smallFruit ? (job.credit>=job.units*job.kcal ? job.units : 0)
    : Math.min(job.units - p.load, Math.floor(job.credit / job.kcal))
  const n = earned > 0 ? site.harvest(w, earned, job.smallFruit) : 0
  if (n) {
    if (!p.load) {
      stats.baskets++
      if(w.range?.finishUnit && p.hunger>82 && job.spent>1)w.range.stats.hungryUnits+=n
      if (underground(site.kind)) stats.rootBaskets++
    } else stats.topUps++
    job.credit -= n * job.kcal
    p.load += n
    p.plant = site.kind
    p.cargo = 'fruit'
    stats.plantUnits += n
    if (underground(site.kind)) stats.rootUnits += n
    stats.harvestKcal += n * job.kcal
  }
  if (!site.available || p.load >= job.units || job.spent >= job.hours) p.gatherTrip = null
  return n
}
