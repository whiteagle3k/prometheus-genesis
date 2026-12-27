// AA and its derivatives. See docs/field-trial for the distinction between field observations
// and sensitivity parameters. All durations use the 365-day hourly clock.
import {clearPath,clamp,dist,spot} from './island.js'
import {rememberRisk} from './foragingRisk.js'
import {terrain} from './herds.js'
import {DAY,month,yearHours} from './species.js'

export const competitionStudy=()=>({
  alarmed:0, waryChecks:0, earlyAsks:0, earlyLoads:0, earlyKcal:0,
  winterLoads:0, winterAid:0, trapHours:0, trapChecks:0, trapFish:0, runChecks:0
})

// A close strike warns visible neighbours. No teleportation, permanent flight
// or immunity. A calf follows its mother under the normal movement rules.
export function markHunt(w,target,success){
  if(target.kind>1)return
  for(const a of w.animals){
    if(a.dead || a.kind!==target.kind || (a===target && success) ||
       a.dependent(w.time) || dist(a,target)*w.region.km>1.5 || !clearPath(a,target))continue
    a.waryUntil=w.time+(a.kind===0?6*DAY:26)
    if(w.adaptation?.memory)rememberRisk(w,a,target)
    w.competition.alarmed++
    if(a===target || a.flee>w.time)continue
    const radius=(a.kind===0?2.5:1.8)/w.region.km
    let exit=spot(w.herds,a,radius*1.25,radius*.75)
    // An alarmed adult hind can compare two additional nearby escape
    // routes for cover. Her calf still follows under ordinary herd rules.
    if(w.crossing && a.kind===0 && a.sex && w.time-a.born>=2*yearHours(w)){
      for(let i=0;i<2;i++){
        const cover=spot(w.herds,a,radius*1.25,radius*.75)
        if(dist(target,cover)<=dist(target,a) || !clearPath(a,cover) || terrain(w,cover)!==0)continue
        exit=cover
        w.crossing.refugeFlights++
        break
      }
    }
    if(dist(target,exit)<=dist(target,a) || !clearPath(a,exit))continue
    a.dest=exit
    a.waterhole=null
    a.flee=w.time+8
  }
}

// A month of winter preparation, winter and the first 45 days of spring.
// The only information used at home is local production and remembered ties.
export function precaution(w,c){
  if(!w.competition || !(c.outlook?.recent<1))return false
  const d=Math.floor(w.time/DAY)%365
  return d>=245 || d<45
}

export function running(w,r){
  const m=month(w.time,w)
  return r.grayling?m===3||m===4:m===10||m===11
}

// Traps concentrate a limited share of an existing shoal. No inventory or
// calories are credited until a fisher returns and tests capture at the bank.
export function trapEffort(w,r){
  if(!(r.barrier?.until>w.time))return 0
  const h=Math.max(0,w.time-r.barrier.checked)
  const scale=running(w,r)?16:10
  return Math.floor(Math.min(scale,r.available*.15)*(1-Math.exp(-h/8)))
}

// Only live, timed spear bouts use this encounter budget. The historical
// arms and passive trap checks retain their original effort and yields.
// These are scenario parameters, not measured Pleistocene catch rates.
export function spearOpenings(w,r,drive=false) {
  const density=clamp(r.available/(r.referenceCapacity??r.capacity))
  if(w.shoreFishing){
    // Scenario parameters for shallow water. Target supply saturates at
    // high density and falls when nearby fishing has scattered the shoal.
    const disturbed=r.agent?.goal==='shelter' ? .65 : 1
    const passing=(24+(drive?4:0)+(running(w,r)?6:0))*1.5*density/(.5+density)
    return Math.min(r.available,passing*disturbed*(w.weather?.7:1))
  }
  const passing=(6+(drive?2:0)+(running(w,r)?2:0))*density
  return Math.min(r.available,passing*(w.weather?.7:1))
}

// Rank visible reaches by obtainable kcal per return trip. Keep the same
// line of sight, work, weather, skill, load, and shared stock at capture.
export function chooseReach(w,p,c,visible,allowed){
  let best,score=-1
  for(const r of w.fish){
    const d=dist(p,r)
    if(d>=visible || !r.available || !clearPath(p,r) || !allowed(r))continue
    if(p.work?.action==='fish' && p.work.at===w.time-1 && p.work.uid===r.uid)return r
    const trap=r.barrier?.camp===c.id?trapEffort(w,r):0
    const paired=r.fisher && r.fisher.camp===c.id && r.fisher.id!==p.id && w.time-r.fisher.at<=1 && d<=4
    const run=running(w,r)
    const n=Math.min(r.available,(run?4:2)+trap+(paired?2:0))
    const kcal=r.grayling?223:run?172:119
    const visibleFish=w.timedFishing && !trap ? spearOpenings(w,r,paired) : n*Math.sqrt(clamp(r.available/r.capacity))
    const rate=kcal*visibleFish/((w.shoreFishing && !trap ? 1 : 2)+(d+dist(c,r))/(p.body?.pace??2))
    if(rate>score){score=rate;best=r}
  }
  return best
}
