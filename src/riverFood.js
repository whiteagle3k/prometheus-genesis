import { trapEffort, running, spearOpenings } from './competition.js'
import { tripRate } from './access.js'
import { driveAttempts } from './winterDiet.js'
// J is a matched counterfactual to P. See docs/river-food for sources and limits.
import { DAY, month, season, yearHours } from './species.js'
import { clamp, dist, rand } from './island.js'

export const riverStudy=()=>({stats:{
  multiple:0,runCatch:0,trapCatch:0,driveCatch:0,pits:0,pitDays:0,
  jointOffers:0,stalkOffers:0,splitReviews:0,splitDeferred:0,
  wolfBoar:0,wolfDeer:0,boarFallbacks:0
}})

// A seasonal migrant is represented by the midpoint of two observed
// sex-specific riverine medians. Keep the resident reference year-round
// outside the run. The same adult is charged exactly once per catch.
export function spawningRun(w,r){
  return running(w,r??{})
}
export function troutPortion(w,r){
  if(r?.grayling)return {grams:350,kcal:Math.round(350*.6785*(4*17.36+9*2.71)/100)}
  const run=w.foodAccess && [10,11].includes(month(w.time,w))
  const grams=run?270:187.5
  return {grams,kcal:Math.round(grams*.6785*(4*17.36+9*2.71)/100)}
}

// The river population is unchanged. Autumn movement increases the number
// of opportunities per two-hour visit, subject to the same adult stock.
export function attempts(w,reach,method){
  const run=spawningRun(w,reach)
  const trap=method==='trap'||method==='both'
  const drive=method==='drive'||method==='both'
  if(w.timedFishing && !trap)return spearOpenings(w,reach,drive)*(!w.shoreFishing && reach.agent?.goal==='shelter'?.65:1)
  // An undisturbed fence concentrates fish over time but holds no food
  // outside the population ledger. Checking it resets the shared clock.
  const soak=w.foodAccess && trap ? Math.min(3,Math.floor(Math.max(0,
    w.time-(reach.barrier?.checked??w.time))/4)) : 0
  const extra=trap ? (w.competition?trapEffort(w,reach):3+soak) : 0
  return Math.min(reach.available,2+(run?2:0)+extra+(drive ? (w.winterDiet?driveAttempts(w,reach,run):2) : 0))
}

// Conditional accuracy once a fish is in reach. Stock controls the supply
// of targets, not a second penalty on the accuracy of the same thrust.
export function spearAccuracy(w,p,technique=0){
  const practice=clamp(((p.practice?.fish??0)+(p.bankLessons??0))/24)
  const aim=p.body ? .16*(p.genes.aim-.525) : 0
  return clamp((.10+.32*p.skills.spear+.20*p.genes.dexterity+aim+
    .08*practice+.06*technique)*(w.weather?.82:1),.05,.8)
}

// Plan approaches before rolling accuracy. Gaps represent fish outside
// spear range. The same schedule drives the observer and the harvest.
export function spearTargets(w,p,r,method,arrival=0){
  const clock={seed:(w.origin ^ Math.imul(w.time,0x85ebca6b) ^ Math.imul(p.id,0xc2b2ae35) ^ r.uid)>>>0}
  const span=3600-arrival, supply=attempts(w,r,method)
  if(span<10 || !supply)return []
  const count=Math.min(Math.floor(span/10),Math.floor(supply*span/3600+rand(clock)))
  if(!count)return []
  const interval=span/count
  const targets=[]
  for(let i=0;i<count;i++){
    // A close first target permits a reaction in seconds. A sparse pool
    // may only offer one much later in the visit, or none at all.
    const offset=i===0 ? (supply>=8 ? 0 : rand(clock)*.7) : i-.35+.6*rand(clock)
    // The first two fish in a dense shoal can approach together. Leave
    // enough time to retrieve a catch before attempting the second.
    const second=i===1 && supply>=8 && interval>50 ?
      targets[0]+10+Math.floor(rand(clock)*15) : Math.ceil(arrival+offset*interval+3+rand(clock)*2)
    if(second<=3596)targets.push(second)
  }
  return targets
}

export function takeSession(w,r,method,chance,room=Infinity,shots,targets){
  const spear=w.timedFishing && (method==='solo'||method==='drive')
  const openings=attempts(w,r,method)
  // Stochastic rounding allows sparse water to offer no target at all.
  const limit=targets ? targets.length : spear ? Math.floor(openings+rand(w)) : Math.min(room,openings)
  if(w.foodAccess && (method==='trap'||method==='both') && r.barrier){
    if(w.competition){
      w.competition.trapHours+=w.time-r.barrier.checked
      w.competition.trapChecks++
    }
    r.barrier.checked=w.time
    w.foodAccess.checks++
  }
  const initial=r.available
  let caught=0
  for(let i=0;i<limit && caught<room && r.available>0;i++){
    const hit=rand(w)<(spear?chance:chance*Math.sqrt(r.available/initial)) && !!r.take(1)
    if(hit)caught++
    if(shots)shots.push(hit)
  }
  if(w.competition){
    if(method==='trap'||method==='both')w.competition.trapFish+=caught
    if(spawningRun(w,r))w.competition.runChecks++
  }
  w.onCatchSession?.(method,caught)
  if(!w.riverFood)return caught
  const stats=w.riverFood.stats
  if(caught>1)stats.multiple++
  if(spawningRun(w,r))stats.runCatch+=caught
  if(w.balance){
    if(r.grayling){
      w.balance.grayling+=caught
      if(spawningRun(w,r))w.balance.graylingRun+=caught
    }
    if(method==='drive'||method==='both')w.balance.sweeps++
  }
  if(method==='drive'||method==='both')stats.driveCatch+=caught
  if(method==='trap'||method==='both')stats.trapCatch+=caught
  return caught
}

export function mealChoices(w,p,c,options){
  if(p.load)return
  const gap=clamp(1-c.food/Math.max(1,c.size*2))
  for(const o of options){
    const t=o[3]
    if(!t?.uid)continue
    const working=p.work?.uid===t.uid && p.work.action===o[0] && p.work.at===w.time-1
    if(o[0]==='fish' && !t.marine){
      const trap=t.barrier?.until>w.time && (!w.foodAccess || t.barrier.camp===p.tribe)
      const sessions=attempts(w,t,trap?'trap':'solo')
      const local=Math.sqrt(t.available/t.capacity)/(1+dist(p,t)/4)
      // Compare a potential catch with a two-hour gathering bout. The
      // fallback term is for an empty pantry, especially at the water.
      const kcal=w.foodAccess?troutPortion(w,t).kcal:119
      o[1]*=Math.sqrt(sessions*kcal/1200)
      if(w.foodAccess && !working){
        // A visible second fisher must still work at the bank to help.
        const joining=t.fisher && t.fisher.id!==p.id && t.fisher.camp===p.tribe &&
          w.time-t.fisher.at<=1 && dist(p,t)<=4 && t.available>.25*t.capacity
        if(joining)o[1]*=Math.sqrt(attempts(w,t,trap?'both':'drive')/Math.max(1,sessions))
      }
      if(p.energy>=20 && p.thirst<=75 && p.stamina>=20)o[1]+=local*(.7*gap+(working?.6:0))
      if(w.returns && !working){
        // Compare expected gross catch net of walking with a typical
        // hourly expense. Keep an option of last resort at an empty camp.
        const paired=t.fisher && t.fisher.id!==p.id && t.fisher.camp===p.tribe &&
          w.time-t.fisher.at<=1 && dist(p,t)<=4 && t.available>.25*t.capacity
        const n=paired?attempts(w,t,trap?'both':'drive'):sessions
        const chance=w.timedFishing && !trap ? spearAccuracy(w,p) : clamp(.18+.35*p.skills.spear+.28*p.genes.dexterity+(trap?.15:paired?.10:0))*
          Math.sqrt(t.available/(t.referenceCapacity??t.capacity))*(w.weather?.7:1)
        const load=n*chance*troutPortion(w,t).grams/1000
        const rate=tripRate(w,p,c,t,n*chance*kcal,w.shoreFishing && !trap ? 1 : 2,1+1.6*load/(p.body?.mass??60))
        o[1]*=clamp(rate/100,.35+.35*gap,1.5)
        if(w.limits?.fish){
          // An unprofitable solo trip can still be worthwhile when starving.
          // Preserve trap construction, learning and a genuine last resort.
          if(rate<90 && !trap && !paired && !p.brush && p.hunger<70 && c.food>0){
            o[1]*=Math.max(.05,rate/90)
            w.limits.stats.declinedTrips++
          }else if(rate>=90){
            o[1]*=Math.min(2,rate/90)
          }
        }
        if(w.crossing && rate>=75){
          const practice=(p.practice?.fish??0)+(p.bankLessons??0)
          o[1]*=1+.25*clamp(practice/12)
          if(trap && trapEffort(w,t)>=4)o[1]+=.45
        }
      }
    }else if(o[0]==='hunt' && t.profile){
      const joint=p.drive?.uid===t.uid && p.drive.until>w.time
      if(working || joint){
        o[1]+=(working?.42:.22)*(1-t.profile.risk)
        if(working)w.riverFood.stats.stalkOffers++
        if(joint)w.riverFood.stats.jointOffers++
      }
    }
  }
}

// Insulation is paid for at a real cache, lasts one season and protects
// a finite root load. Use a weighted hazard for overflow.
export function linePit(w,c,a,food,keeper){
  if(food[3]<1200 || a.linedUntil>w.time || c.wood<2 || keeper.energy<15)return
  c.wood--
  keeper.energy-=5
  a.linedUntil=w.time+90*DAY
  w.riverFood.stats.pits++
}
export function rootLife(w,a){
  if(!(a.linedUntil>w.time) || !a.stock[3])return 45
  w.riverFood.stats.pitDays++
  const covered=Math.min(1,36000/a.stock[3])
  const life=w.weather?70:season(w)===3?150:100
  return 1/(covered/life+(1-covered)/45)
}

// A potential daughter camp needs enough hands and dependants must
// have a resident carer. Acute food stress still allows a move or merger.
export function viableSplit(w,c,members,group){
  const stats=w.riverFood.stats
  stats.splitReviews++
  const left=members.filter(p=>!group.includes(p))
  const adult=p=>w.time-p.born>=18*yearHours(w) && p.hp>=45 && !p.ill
  const viable=party=>party.length>=5 && party.filter(adult).length>=3 &&
    party.every(p=>w.time-p.born>=12*yearHours(w) ||
      !members.some(q=>q.id===(p.guardian??p.parents[0])) ||
      party.some(q=>q.id===(p.guardian??p.parents[0])))
  const nursing=party=>!w.foodAccess || party.every(p=>w.time-p.born>=yearHours(w)/2 ||
    party.some(q=>q.id===(p.guardian??p.parents[0]) && q.lactatingUntil>w.time && !q.ill && q.hunger<70))
  const ok=viable(group) && viable(left) && nursing(group) && nursing(left) && c.food>=2*c.size
  if(!ok)stats.splitDeferred++
  return ok
}

// This signal is only applied to visible quarry. Small piglets can be
// well guarded and yield little. Hungry packs relax the seasonal penalty
// on boar, without a bonus to strike probability.
export function boarWeight(w,leader,prey,baseline){
  if(prey.kind!==1)return baseline
  if(w.time-prey.born<45*DAY)return baseline*.45
  const hungry=clamp((.9-leader.condition)/.45)
  const winter=season(w)===3
  return Math.max(baseline,1+hungry*.5+(winter?.25:0))
}

// Sub-hour timing is interpolated within the paid working hour. Fish pass
// in small groups with gaps in between. An occupied, rich shoal already
// has fish in view. This clock consumes no additional world random draws.
export function spearPasses(w,p,reach,hits){
  const clock={seed:(w.origin ^ Math.imul(w.time,0x85ebca6b) ^ Math.imul(p.id,0xc2b2ae35) ^ reach.uid)>>>0}
  const groups=Math.ceil(hits.length/2)
  const density=clamp(reach.available/(reach.referenceCapacity??reach.capacity))
  let second=0
  return hits.map((hit,i)=>{
    if(!i)second=5+rand(clock)*9+Math.max(0,.45-density)*rand(clock)*1800
    else if(i%2)second+=12+rand(clock)*37
    else second=3600*(i/2-.28+.56*rand(clock))/groups
    return {second:Math.round(second),hit}
  })
}
