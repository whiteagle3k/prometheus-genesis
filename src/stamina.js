import { burden } from './recessive.js'
import { clamp } from './island.js'
import { yearHours } from './species.js'

// Mobilisable energy only. Structural mass is never consumed or added
// back as food. See docs/stamina.md for assumptions and sensitivity checks.
export function capacity(w,p) {
  const age=(w.time-p.born)/yearHours(w)
  const fraction = age<3 ? 0.02+0.01*age : 0.05+clamp((age-7)/11)*(p.sex?0.075:0.045)
  return Math.round(9400*p.body.mass*fraction)
}
export function startCondition(w,p,newborn=false) {
  if(!w.resilience.noStamina) {
    p.stamina=100
    p.sleepDebt=0
  }
  p.fatLimit=capacity(w,p)
  p.reserve=Math.floor(p.fatLimit*0.8)
  const stats=w.resilience.stats
  const key=newborn?'neonatalKcal':'initialKcal'
  stats[key]=(stats[key]??0)+p.reserve
}

export const sleepReference=age=>age<12?9:age<18?8:6.5

// Sleep requires a resting hour. Walking to bed is still walking. No
// additional calorie charge here, since spend() priced the same journey.
export function endurance(w,p,distance,haul,rested=p.action==='sleep' && distance<0.7) {
  const s=w.resilience?.stats??w.recoveryStats
  const age=(w.time-p.born)/yearHours(w)
  if (w.resilience?.physiology && w.time%24===0) p.fatLimit=capacity(w,p)
  if (age<3 || p.stamina==null) return
  const need=sleepReference(age)
  // The original sensitivity run accumulated every missed hour forever
  // and used map units as a distance. Keep it reproducible for comparison.
  const pilot=w.resilience?.highStrain
  const retention=pilot?1:Math.pow(0.5,1/72)
  p.sleepDebt=clamp(retention*p.sleepDebt+(rested?-1:need/(24-need)),0,24)
  const missed=Math.max(0,p.sleepDebt-need)
  const depleted=p.fatLimit?clamp(1-p.reserve/p.fatLimit):0
  const hungry=clamp((p.hunger-48)/48)
  const ceiling=Math.max(25,100*(1-burden(p))-1.6*missed-18*depleted-14*hungry-(p.ill?8:0))
  if(rested) {
    p.stamina=Math.min(ceiling,p.stamina+12*(1-0.3*hungry-0.25*depleted))
    s.restHours=(s.restHours??0)+1
  } else {
    const run=distance>0.5 && (p.action==='flee'||p.action==='hunt'||p.action==='withdraw')
    const labour=p.action==='wood'||p.action==='butcher'||p.action==='forage'
    const km=p.tracking?.at===w.time ? p.tracking.metres/1000 : distance*(w.region?.km??0.22)
    // The energy meter already creates pressure to sleep every evening.
    // Pace and loads affect stamina per kilometre, plus hourly exertion.
    const effort=pilot ? 1.35+distance*(run?2.5:0.65)+(haul?.load?1:0)+(labour?0.8:0) :
      0.65+km*((run?(p.tracking?.at===w.time?2.65:4.5):1)+(haul?.load?0.7:0))+(labour?0.8:0)+0.08*missed
    const rest=!pilot && !labour && !haul?.load && km<0.05 && !run && missed<need ? 2 : 0
    const cost=effort*(p.body?.fatigue??1)*(1+0.035*missed+0.28*hungry+0.2*depleted)
    p.stamina=clamp(p.stamina+rest-cost,0,ceiling)
    if(run) s.runHours=(s.runHours??0)+1
  }
  if(p.stamina<20) s.fatiguedHours=(s.fatiguedHours??0)+1
  // Collapse needs continuing exertion under severe sleep debt or
  // starvation. An empty stamina bar alone is never a cause of death.
  if(!rested && p.stamina===0 && (missed>8 || p.hunger>95) && p.hp>0) {
    p.hp-=0.18
    s.collapseHours=(s.collapseHours??0)+1
    if(p.hp<=0 && !p.fatal && p.hunger<=95 && p.thirst<=95) p.fatal='Exhaustion'
  }
}

export function hungerDamage(w,p) {
  if(w.resilience?.ageDamage===false)return 0.32
  const a=(w.time-p.born)/yearHours(w)
  return a<0.5 ? 1.7 : a<3 ? 1.15 : a<12 ? 0.7 : a<18 ? 0.5 : 0.40
}
