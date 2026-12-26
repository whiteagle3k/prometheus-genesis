import {onSiteDays} from '../src/foodOutlook.js'
import {season} from '../src/species.js'

// All observations are external to the world, including the control.
export function observeLimits(w,start){
  const n={adultWolfHours:0,wolfKm:0,adultWolfCost:0,chaseKm:0,chaseCost:0,chaseHours:0,
    springDays:0,summerDays:0,autumnDays:0,winterDays:0,
    springEmpty:0,summerEmpty:0,autumnEmpty:0,winterEmpty:0,
    emptySeven:0,emptyWithRemote:0}
  const streak=new Map()
  // The old pursuit property means attacks on people. A prey pursuit
  // is a different event, observed on the leader who chose the target.
  const pursued=new WeakMap()
  if(!w.limits){
    Object.assign(n,{pursuitKm:0,pursuitSteps:0,pursuitKcal:0})
    w.onPursuePrey=a=>pursued.set(a,w.time)
  }
  w.onWolfLeg=(km,cost,chase,a)=>{
    if(!w.limits && pursued.get(a)===w.time-1){
      n.pursuitSteps++
      n.pursuitKm+=km
      n.pursuitKcal+=cost
    }
    n.adultWolfHours++
    n.wolfKm+=km
    n.adultWolfCost+=cost
    if(chase){n.chaseHours++;n.chaseKm+=km;n.chaseCost+=cost}
  }
  return {
    day(){
      const key=['spring','summer','autumn','winter'][season(w)]
      for(const c of w.tribes)if(c.size && c.closed==null){
        n[key+'Days']++
        const empty=onSiteDays(w,c)===0
        if(empty){
          n[key+'Empty']++
          if(w.region.caches.some(a=>a.owner===c.id && (a.x!==c.x || a.z!==c.z) &&
            (a.stock[0] || a.stock[1] || a.stock[2])))n.emptyWithRemote++
        }
        const days=empty && streak.get(c.id)?.at===w.time-24?streak.get(c.id).days+1:Number(empty)
        streak.set(c.id,{days,at:w.time})
        if(days>=7)n.emptySeven++
      }
    },
    census(){
      const r={...n}
      for(const [name,lo,hi] of [['baby',0,.5],['wean',.5,3],['small',3,6],['junior',6,12],['teen',12,15],['older',15,Infinity]]){
        let hours=0,deaths=0
        for(const p of w.people){
          const from=p.born+lo*8760,to=p.born+hi*8760
          hours+=Math.max(0,Math.min(p.died??w.time,w.time,to)-Math.max(start,from))
          if(p.died && p.reason==='Hunger' && p.died>=from && p.died<to)deaths++
        }
        r[name+'Hours']=hours
        r[name+'Loss']=deaths
      }
      return r
    }
  }
}
