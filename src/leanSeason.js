import {useBrush} from './recovery.js'
import { running } from './competition.js'
import { fishRatio } from './stewardship.js'
// L extends W only on matched research islands. Scenario assumptions and
// validation targets are documented in docs/lean-years.
import {clamp,dist,clearPath} from './island.js'
import {DAY,month,season,yearHours} from './species.js'

export const leanStudy=()=>({stats:{
  fallbackCasts:0, fallbackCatch:0, jointCasts:0, jointCatch:0,
  barriers:0, barrierCasts:0, barrierCatch:0, fishSites:0, familyKcal:0,
  nursingKcal:0, autumnBatches:0, winterDraw:0, dryFish:0
}})

// Only an adult with a visible opportunity and few alternatives will
// relax the low-stock penalty. The physical catch test always uses density.
export function scarcity(p,c,options,night){
  if(night || p.load || p.trek || p.returning || p.energy<20 || p.thirst>75 ||
     p.stamina<20 || !c.size || c.food>=c.size)return 0
  const gap=1-c.food/c.size
  const urgent=clamp((p.hunger-48)/37)
  const other=options.some(o=>(o[0]==='forage'||o[0]==='butcher') &&
    o[3]?.available && dist(p,o[3])<=3)
  return gap*(other ? .25 : 1)*(.35+.65*urgent)
}

export function localChoices(w,p,c,options,need){
  for(const o of options){
    const t=o[3]
    if(need && (o[0]==='forage'||o[0]==='butcher') && t?.available){
      o[1]+=need*.45/(1+dist(p,t)/3)
    }
    if(o[0]!=='fish'||t.marine)continue
    const share=t.available/t.capacity
    const signal=t.fisher
    if(need && share<.4){
      o[1]+=.38*need/(1+dist(p,t)/3)
      o[2]='Trying the shallows as stores run low'
    }
    if(share>.25 && signal && signal.id!==p.id && signal.camp===c.id &&
       w.time-signal.at<=1 && dist(p,t)<=4 && c.food<c.size*2){
      o[1]+=.32
      o[2]='Joining a fishing drive'
    }
    if(t.barrier?.until>w.time && t.barrier.camp===c.id)o[1]+=.14
    if(share<.15 && p.hunger<70 && !need)o[1]*=.5
  }
}

// A call lasts one hour. Work has to overlap at the same reach. One
// completed two-hour work unit can help at most one other angler.
export function bankWork(w,p,r){
  if(p.driveWith && (p.driveWith.at<w.time-1 || p.driveWith.uid!==r.uid))delete p.driveWith
  const first=r.fisher
  if(first && first.id!==p.id && first.camp===p.tribe && w.time-first.at<=1){
    const q=w.people[first.id]
    if(q && !q.died && q.hp>0 && q.tribe===p.tribe && q.action==='fish' && !q.load &&
       dist(q,r)<=.7 && (q.work?.uid===r.uid || first.at===w.time) &&
       !p.driveWith && !(q.driveWith?.at>=w.time-1)){
      if(w.crossing){
        const [mentor,learner]=(q.practice?.fish??0)>(p.practice?.fish??0)?[q,p]:[p,q]
        if(mentor.practice?.fish>=12 && (learner.practice?.fish??0)<12 &&
           learner.lessonAt!==w.time && (learner.bankLessons??0)<4){
          learner.bankLessons=(learner.bankLessons??0)+1
          learner.lessonAt=w.time
          w.crossing.coached++
          if(w.recovery && learner.born-mentor.born>=15*yearHours(w))w.recovery.olderLessons++
        }
      }
      p.driveWith={uid:r.uid,at:w.time,id:q.id}
      q.driveWith={uid:r.uid,at:w.time,id:p.id}
    }
  }
  r.fisher={id:p.id,camp:p.tribe,at:w.time}
}

// A small brush trap replaces one cast, consumes nearby deadwood and
// expires. No unattended catch. A later fisher must work and check it.
export function fishingMethod(w,p,r,canBuild=true){
  const stats=w.lean.stats
  const pair=p.driveWith
  delete p.driveWith
  const partner=pair && w.people[pair.id]
  const joint=pair && pair.uid===r.uid && w.time-pair.at<=1 &&
    partner && !partner.died && partner.tribe===p.tribe && dist(partner,r)<=.7 &&
    partner.action==='fish' && r.available/r.capacity>.25
  const trap=r.barrier?.until>w.time
  const camp=w.foodAccess && w.tribes[p.tribe]
  const experience=p.practice.fish+(w.crossing?(p.bankLessons??0):0)
  const trained=w.foodAccess && experience>=12 &&
    ((w.competition?running(w,r):[10,11].includes(month(w.time,w))) || camp.food<2*camp.size)
  if(w.recovery && trap && r.barrier.camp===p.tribe && !p.load && experience>=6 &&
      r.barrier.until-w.time<=DAY && !w.weather && useBrush(w,p,r)){
    // Repair takes the same two paid hours as construction. No free catch.
    r.barrier.until=w.time+7*DAY
    r.barrier.checked=w.time
    w.recovery.repairs++
    p.reason='Repairing a brush trap'
    return 'build'
  }
  if(canBuild && !(w.returns && p.load) && (joint || trained || (w.recovery && p.brush)) && !trap && experience>=6 && r.available>.4*r.capacity && !w.weather){
    // Two paid hours include a short return walk to accessible brush.
    if(w.crossing)w.crossing.trapPlans++
    const brush=!w.recovery && w.wood.find(b=>b.available && dist(b,r)<=(w.crossing?Math.min(4,(p.body?.pace??2)*1.5):2.5) && clearPath(r,b))
    if(w.recovery?useBrush(w,p,r):brush?.take(1)){
      if(!w.recovery)p.energy=Math.max(0,p.energy-2*Math.ceil(dist(brush,r)))
      r.barrier={camp:p.tribe,until:w.time+(w.recovery?7:3)*DAY}
      if(w.recovery)r.barrier.builder=p.id
      if(w.foodAccess)r.barrier.checked=w.time
      stats.barriers++
      if(w.crossing && p.bankLessons)w.crossing.assistedBuilds++
      p.reason='Building a brush trap in the shallows'
      return 'build'
    }
  }
  if(joint)stats.jointCasts++
  if(trap && r.barrier.camp===p.tribe){
    if(w.recovery && r.barrier.builder!==p.id){
      w.recovery.sharedChecks++
      const builder=w.people[r.barrier.builder]
      if(builder && p.born-builder.born>=15*yearHours(w))w.recovery.youngerChecks++
    }
    stats.barrierCasts++
    p.reason='Checking a brush trap'
    return joint?'both':'trap'
  }
  if(joint)p.reason='Driving trout through the shallows'
  return joint?'drive':'solo'
}

// The same observers report fish at the same sites. Retain the old
// contribution in summer and when a report is more than a month old.
export function fishingValue(w,r){
  if(!w.lean || !r?.shallows || w.time-r.at>30*DAY)return 0
  return (season(w)===3 || month(w.time,w)===3) ? Math.min(20,.15*r.shallows)*(w.steward?fishRatio:1) : 0
}

// Raise the priority of a lactating adult by at most half a day of
// the co-located infant's unmet milk cost. Solid food still only pays
// the adult's own debt. A dependent child receives a smaller buffer.
export function familyClaim(w,p,hungerKcal){
  const child=w.people[p.youngest]
  if(p.lactatingUntil>w.time && child && !child.died && child.tribe===p.tribe &&
     w.time-child.born<4380 && dist(p,child)<=5){
    return Math.min(450,Math.floor(child.hunger*hungerKcal/.8))
  }
  const years=(w.time-p.born)/8760
  return years<3?300:years<15?180:0
}
