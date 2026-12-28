import {youthCost} from './clock.mjs'
import {energyAccount} from './weeklyScale.mjs'
// Research-only continuation. One ration = 2,400 kcal. No world RNG here.
import {clamp,dist} from '../src/island.js'
import {milkTarget} from '../src/households.js'
import {age,excluded,fertile,inside} from './weeklyFamilies.mjs'

const kcal=2400
const lengths=[92,92,91,90]
const sum=a=>a.reduce((s,n)=>s+n,0)

// Use the completed hourly year, never the year being predicted. Estimate
// variability within a season separately from its mean, pooling across the
// landscape so an empty or relocated camp cannot become a permanent zero.
export function calendar(days){
  if(days.length!==366 || days.some((d,i)=>d.day!==i))throw Error('Missing daily census')
  const crop=d=>sum(d.camps.map(c=>c[3]))
  const stores=[]
  for(const d of days.slice(1))for(const c of d.camps)
    if(c[0]>0)stores.push((c[1]+c[2])/(kcal*c[0]))
  stores.sort((a,b)=>a-b)
  let start=0
  const shape=lengths.map(length=>{
    const weeks=[]
    for(let i=0;i<13;i++){
      const n=i===12?length-84:7
      const exposure=sum(days.slice(start,start+n).map(d=>d.people))
      const landed=Math.max(0,crop(days[start+n])-crop(days[start]))
      weeks.push({rate:exposure?landed/exposure:null,n})
      start+=n
    }
    const observed=weeks.filter(x=>x.rate!=null)
    const mean=sum(observed.map(x=>x.rate*x.n))/sum(observed.map(x=>x.n))
    return weeks.map(x=>mean && x.rate!=null ? x.rate/mean : 1)
  })
  return {shape,carryDays:Math.max(1,stores[Math.floor(.95*stores.length)]??1)}
}

export function calibrate(w,arm,days){
  if(!w.weekly?.panel || w.weekly.calibration || !['B','C','D','E','F','H','J'].includes(arm))
    throw Error('Expected a new calibration arm')
  w.weekly.calibration={...calendar(days),separate:arm==='J',land:arm!=='C',milk:arm!=='D',aid:arm!=='E',drift:arm!=='F'}
  Object.assign(w.weekly.stats,{milkKcal:0,otherMilkKcal:0,lactationKcal:0,uncoveredKcal:0,
    juvenileMoves:0,refusedTrips:0,excessRations:0})
  // Personal food records use hourly timestamps. Council survey records use quarters.
  for(const p of w.people)if(Array.isArray(p.routes)){
    p.foodRoutes=p.routes
    delete p.routes
  }
}

export function shapeWeek(w,r,q,noise,spans){
  const cfg=w.weekly.calibration
  if(!cfg?.land || (r.c.outside && !w.weekly.corridor))return
  const curve=cfg.shape[q]
  // Equal weight to the former noise profile and relative weekly variation
  // from local plant returns. The caller normalizes the day-weighted total.
  for(let i=0;i<spans.length;i++)noise[i]=(noise[i]+curve[i])/2
}

// Energy transfers are assigned once. A mother has first claim for her own
// infant. Another lactating adult can cover a shortfall from the same pool.
export function familyBudget(w,band){
  const people=band.map(p=>{
    const a=age(w,p)
    const fit=w.weekly?.field
    const measured=fit && fit.arm!=='A' && (inside(w,p) || !!w.weekly.corridor)
    const body=measured && w.weekly.clock?.growth && a<18 && p.body
    const base=body?youthCost(w,p):measured && a>=18 ? fit.adultKcal[p.sex] :
      a<.5?500+140*a:a<.75?615:a<1?686:a<2?894:a<3?1150:
      1.17*kcal*(a<4?.45:a<13?.72:1)*(measured?fit.childScale:1)
    return {p,a,base,food:base,milk:0,other:0,production:0}
  })
  const donors=people.filter(x=>x.p.sex && x.a>=16 &&
    (x.p.lactatingUntil>w.time || w.time-x.p.lastDelivery<3*8760))
  const infants=people.filter(x=>x.a<3).sort((a,b)=>a.a-b.a)
  function feed(child,donor){
    const target=Math.min(child.base,milkTarget(child.a))
    const quantity=Math.min(target-child.milk,Math.max(0,720-donor.production))
    donor.production+=quantity
    donor.food+=quantity/.8
    child.milk+=quantity
    if(child.p.parents[0]!==donor.p.id)child.other+=quantity
  }
  for(const x of infants){
    const mother=donors.find(d=>d.p.id===x.p.parents[0])
    if(mother)feed(x,mother)
  }
  for(const x of infants){
    for(const d of donors)if(d.p.id!==x.p.parents[0])feed(x,d)
    x.food=x.a<.5?0:x.base-x.milk
  }
  return people
}

// A shortage scales donor intake, production and receipt together. Milk is
// never added to the pantry. Very young infants cannot eat missing milk as roots.
export function milkAccounts(w,r){
  const {stats}=w.weekly
  const share=clamp(1+r.balance/(r.need*r.span))
  return r.family.map(({p,a,base,milk,other})=>{
    const unavailable=a<.5?base-milk:0
    const nominal=a<3?4:a<12?8:a<18?15:24
    const unit=base/kcal
    const gap=r.span*(1-share*(base-unavailable)/base)
    const {cap,start}=w.weekly.scale?.reserves ? energyAccount(p,base,nominal) :
      {cap:nominal,start:p.reserveDays??(p.reserve!=null?Math.min(nominal,p.reserve/base):nominal*.8)}
    // An infant can only refill from milk. Never turn camp surplus directly
    // into an infant's body reserve when milk is unavailable.
    const limit=a<.5?Math.min(cap,start):cap
    if(!r.c.outside){
      stats.milkKcal+=share*milk*r.span
      stats.otherMilkKcal+=share*other*r.span
      stats.lactationKcal+=share*milk*r.span/.8
      stats.uncoveredKcal+=unavailable*r.span
    }
    return {p,a,cap,unit,start,gap,limit}
  })
}

// At hatch, move only this year's fry. River IDs define connectivity,
// no flow direction is available. Transfers use a frozen census to avoid
// multiple moves in one season. There is no source outside the basin.
export function disperseGrayling(w){
  const sites=w.fish.filter(r=>r.grayling)
  const changes=new Map(sites.map(r=>[r,0]))
  let moved=0
  for(const r of sites){
    const available=r.young[0]
    if(!available)continue
    let best,distance=Infinity
    for(const t of sites){
      if(r===t || r.river!==t.river || t.young[0]>=available)continue
      const km=dist(r,t)*w.region.km
      if(km<=6 && km<distance){best=t;distance=km}
    }
    if(!best)continue
    const n=Math.floor(.25*(available-best.young[0]))
    changes.set(r,changes.get(r)-n)
    changes.set(best,changes.get(best)+n)
    moved+=n
  }
  for(const [r,n] of changes)r.young[0]+=n
  return moved
}

// A demographic warning indicator, never a filter on births. Count adults
// with at least one potential partner even if the two camps have no contact.
export function demographicCensus(w,people){
  const candidates=people.filter(p=>fertile(w,p))
  const women=candidates.filter(p=>p.sex),men=candidates.filter(p=>!p.sex)
  const potential=women.filter(m=>men.some(f=>m.partner===f.id || !excluded(w,m,f)))
  return {women:women.length,men:men.length,possible:potential.length,
    together:potential.filter(m=>men.some(f=>f.tribe===m.tribe &&
      (m.partner===f.id || !excluded(w,m,f)))).length}
}
