// AC and AD island studies only. See docs/recovery for empirical anchors and scenarios.
import {clearPath,dist} from './island.js'
import {DAY,yearHours,season} from './species.js'
import {terrain} from './herds.js'

// A locally known second caregiver stays available if the mother dies.
// No reserve is transferred at assignment. The normal nursing ledger, milk
// capacity and prior claim of the donor's own child still apply.
export function arrangeCare(w,p,alive){
  const mother=w.people[p.parents[0]]
  if(!mother || p.passage)return
  const eligible=q=>q && q!==mother && q!==p && q.sex && q.tribe===p.tribe &&
    !q.died && q.hp>0 && q.hunger<70 && !q.ill && !q.errand && !q.expedition &&
    !q.raiding && !q.passage && q.lactatingUntil>w.time && dist(p,q)<=3 && clearPath(p,q)
  let donor=w.people[p.backup]
  if(!eligible(donor)){
    donor=undefined
    delete p.backup
    let best=-Infinity
    for(const q of alive){
      if(!eligible(q))continue
      const own=w.people[q.youngest]
      const busy=own && !own.died && w.time-own.born<yearHours(w)/2
      const kin=mother.parents[0]===q.id || q.parents.some(i=>mother.parents.includes(i))
      const weight=(busy?0:6)+(kin?2:0)-dist(p,q)
      if(weight>best){best=weight;donor=q}
    }
    if(!donor)return
    p.backup=donor.id
    w.recovery.matches++
  }
  if(mother.died){
    p.relief=donor.id
    p.guardian=donor.id
  }
}

// Each season is represented separately. Keep the last eight
// distinct successful patches per season, only within a pack's own data.
export function noteKill(w,a){
  const r=w.ranges.packs[a.pack],s=season(w)
  const memory=(r.grounds??={})
  memory[s]=[...(memory[s]??[]).filter(p=>dist(p,a)>12 && w.time-p.at<1.25*yearHours(w)).slice(-7),
    {x:a.x,z:a.z,at:w.time}]
  r.lastSuccess=w.time
}
export function recallGround(w,a,r,reach,ranging,penalty,threshold){
  const s=season(w)
  let result
  for(const p of r.grounds?.[s]??[]){
    const days=(w.time-p.at)/DAY,d=dist(a,p)
    if(days>1.25*yearHours(w)/DAY || days<1 || d<13 ||
      d>reach*(ranging?2:1.5) || !clearPath(a,p))continue
    const annual=days>=yearHours(w)/DAY-92
    const reward=(annual ? .8 : 2*Math.exp(-days/1.5))/(1+d/reach)
    const cost=penalty(p)+.1-reward
    if(cost<threshold){result={x:p.x,z:p.z,annual};threshold=cost}
  }
  return result
}

// Sheltered browsing trades distance and food against cover and disturbance.
// The animal still has to walk to a stocked patch and compete for its share.
export function shelter(w,a,patches,disturbed){
  let best,score=0
  for(const g of patches){
    const d=dist(a,g)
    if(d>14 || disturbed(g) || !clearPath(a,g))continue
    const food=g.browse+(season(w)===3?g.dormant||0:0)
    if(food<1 || terrain(w,g)!==0)continue
    const value=Math.min(5,food)/(2+d)
    if(value>score){best=g;score=value}
  }
  if(best){
    a.shelter={x:best.x,z:best.z,until:w.time+6}
    w.recovery.avoidSites++
  }
}

// One bundle travels with the fisher. Do not spend the camp's last fuel.
// Any unused bundle stays with its carrier until returned at a hearth.
export function brushTrip(w,p,c,target){
  const home=dist(p,c)<=3 && clearPath(p,c)
  if(p.brush && home && p.action!=='fish' && c.wood<30){
    c.wood++
    delete p.brush
    w.recovery.brushReturned++
  }
  if(p.action==='fish' && target && !target.marine && home && !p.load &&
     !p.brush && c.wood>=4 && (p.practice?.fish??0)+(p.bankLessons??0)>=6 &&
     !(target.barrier?.until>w.time+DAY)){
    c.wood--
    p.brush=true
    w.recovery.packedBrush++
  }
  if(p.brush)p.brushLeg=true
}
export function useBrush(w,p,r){
  if(p.brush){
    delete p.brush
    w.recovery.brushUsed++
    return true
  }
  const b=w.wood.find(b=>b.available && dist(b,r)<=Math.min(4,(p.body?.pace??2)*1.5) && clearPath(r,b))
  if(!b?.take(1)){w.recovery.noBrush++;return false}
  p.energy=Math.max(0,p.energy-2*Math.ceil(dist(b,r)))
  return true
}
