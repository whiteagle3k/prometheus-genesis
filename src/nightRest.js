import { travelPace } from './walking.js'
// A sleeping interval belongs to the individual, not to the camera or
// global clock. Persist the end hour so a late arrival can sleep past dawn.
import { DAY, yearHours } from './species.js'
import { dist, clearPath, move, spot } from './island.js'

// The strategic cell contains the huts. Individual mats are resolved
// in metres in staging.js, not one to four entire map cells from camp.
export const bedSite = (w,c) => w.metricWalking ? {x:c.x,z:c.z} : spot(w,c,4,1)
export const sleepTarget = (w,p) => w.time-p.born < 18*yearHours(w) ? 8 : 6
export const committed = (w,p) => w.nightRest && p.restUntil>w.time
const danger = (w,p) => p.retreat>w.time || w.predators?.some(a=>!a.dead &&
  a.pursuit?.id===p.id && dist(a,p)<(p.body?.danger??4) && clearPath(p,a))
const urgent = p => p.thirst>=90 || p.hunger>95
export const atBed = p => !!p.bed && dist(p,p.bed)<0.65
export const atHuntingBed = p => !p.returning && p.expedition?.bed && dist(p,p.expedition.bed)<0.65
const atMat = p => atBed(p) || atHuntingBed(p)
export const sleeping = p => p.action==='sleep' && (atMat(p) || p.reason==='Resting on the trail')

// Acute wakefulness and the rolling sleep deficit are distinct. A trail
// nap interrupts a waking streak. It cannot erase an outstanding recovery.
export const recoveryHours=12
// A rescue task may defer sleep for a few hours. An empty store cannot
// force days of unbroken waking. Actual pursuit still takes precedence.
const emergencyBudget=3
const exhausted=(w,p)=>p.recoveryLeft>0 && !w.resilience?.unboundedWake &&
  p.recoveryDelay>=emergencyBudget
export function startWake(p) {
  p.awakeHours=0
  p.stamina??=100
  p.sleepDebt??=0
}
export function recordWake(w,p,asleep=sleeping(p)) {
  if(w.time-p.born<3*yearHours(w))return
  if(asleep) {
    p.awakeHours=0
    if(p.recoveryLeft>0 && --p.recoveryLeft===0) {
      w.recoveryStats.finished++
      delete p.recoveryDelay
    }
  } else {
    p.awakeHours++
    if(p.recoveryLeft>0 && !w.resilience?.unboundedWake)p.recoveryDelay=(p.recoveryDelay??0)+1
    if(p.awakeHours===48 && !p.recoveryLeft) {
      p.recoveryLeft=recoveryHours
      w.recoveryStats.due++
    }
  }
  // An exploratory ceiling. It begins to constrain sustained wakefulness
  // well before the hard scheduling threshold and lifts as sleep is paid.
  const strain=Math.max(Math.min(1,(p.awakeHours-16)/32),(p.recoveryLeft||0)/recoveryHours)
  p.stamina=Math.min(p.stamina,100-65*strain)
}

export function recover(w,p,c) {
  if(!p.recoveryLeft || danger(w,p))return false
  const stop=exhausted(w,p)
  if(!stop && (urgent(p) || c.relocation || p.settling))return false
  const atHome=dist(p,c)<6 && !p.expedition && !c.relocation && !p.settling
  if(!atHome && w.predators?.some(a=>!a.dead && !(a.flee>w.time) &&
      a.adult(w.time) && dist(p,a)<(p.body?.danger??4) && clearPath(p,a)))return false
  p.hunting=null
  p.action='sleep'
  if(atHome && !stop) {
    p.bed??=bedSite(w,c)
    p.reason='Recovering energy'
    if(!move(p,p.bed,w.metricWalking ? travelPace(w,p) : (p.body?.pace??2.55)*(p.wound>w.time ? 0.65 : 1)) && !atMat(p))return true
  }
  p.fieldRecovery=(!atHome || stop) && !atMat(p)
  p.reason=p.fieldRecovery?'Resting on the trail':'Recovery sleep'
  p.restStart=w.time
  p.restUntil=w.time+p.recoveryLeft
  p.energy=Math.min(100,p.energy+(p.body?.recovery??19))
  count(w,'started')
  return true
}

function count(w,key) {
  const stats=w.restStats??={}
  stats[key]=(stats[key]??0)+1
}

// Run after the hourly needs, care, injury and survival checks but before
// any new social or work choices. Energy recovery cannot end a bout.
export function continueRest(w,p,c) {
  if(p.restUntil==null)return false
  const completed=w.time>=p.restUntil
  if(!completed && !danger(w,p) &&
      (exhausted(w,p) || (!urgent(p) && !c.relocation && !p.settling)) &&
      p.action==='sleep' && (p.fieldRecovery || atMat(p))) {
    p.energy=Math.min(100,p.energy+(p.body?.recovery??19))
    return true
  }
  finishRest(w,p,completed?null:p.thirst>=90?'water':p.hunger>95?'food':danger(w,p)?'danger':'displaced')
  return false
}

export function finishRest(w,p,reason) {
  if(!reason) {
    count(w,'completed')
    p.lastRest=w.time
  } else {
    if(p.recoveryLeft>0)w.recoveryStats.interrupted++
    p.restBreak=reason
    p.restBreakAt=w.time
    count(w,p.restBreak)
  }
  delete p.restUntil
  delete p.restStart
  delete p.fieldRecovery
}

// Only ordinary residents at a hearth head to bed on this schedule.
// Trips, children in arms and people still carrying food keep their own rules.
export function bedtime(w,p,c,years) {
  const h=w.time%DAY
  if(years<3 || p.load || p.errand || p.expedition || p.trek || p.returning || p.settling ||
     c.relocation || p.raiding || p.retreat>w.time || p.lastRest>w.time-6 || urgent(p))return false
  if(h>=6 && h<(years<18?20+p.id%2:21+p.id%3))return false
  if(dist(p,c)>6)return false
  // Leave time to drink or eat before lying down. The ordinary decision
  // path actually withdraws these resources and preserves food priority.
  if((p.thirst>58 && c.water>=1) || (p.hunger>65 && c.food>0.45))return false
  p.bed??=bedSite(w,c)
  p.hunting=null
  p.action='sleep'
  p.reason='Recovering energy'
  if(move(p,p.bed,w.metricWalking && years>=12 ? travelPace(w,p) : (years<12 ? 1.65 : p.body?.pace??2.55)*(p.wound>w.time ? 0.65 : 1)))
    p.energy=Math.min(100,p.energy+(p.body?.recovery??19))
  return true
}

export function startRest(w,p,c) {
  if(p.action!=='sleep' || p.restUntil!=null || w.time-p.born<3*yearHours(w) ||
      c.relocation || p.settling || p.reason==='Resting on the trail' || !atMat(p))return
  // Count genuine shelter sleep. A day spent recovering from exhaustion
  // may start late, and a night that starts before midnight can span days.
  const h=w.time%DAY
  const untilDawn=h>=18?DAY-h+5:h<5?5-h:0
  p.restStart=w.time
  p.restUntil=w.time+Math.max(untilDawn,sleepTarget(w,p))
  p.reason='Sleeping at the shelter'
  count(w,'started')
}
