import { travelPace } from './walking.js'
// Emergency drinking shares the river reach's finite water with ordinary
// carriers. A bank is a place to stand, not an extra source of water.
import { clearPath, dist, move, water } from './island.js'
import { yearHours } from './species.js'
import { finishRest } from './nightRest.js'

const reaches=new WeakMap()
function shore(w) {
  const prior=reaches.get(w.springs)
  if(prior?.grid===water)return prior.points
  // The resource generator samples the shore so each fresh bank cell is
  // within 12 units of a spring. Cache geometry only, never availability.
  const points=[]
  for(const bank of water) {
    let source,nearest=Infinity
    for(const spring of w.springs) {
      const gap=dist(bank,spring)
      if(gap<=12 && gap<nearest) {nearest=gap;source=spring}
    }
    if(source)points.push({bank,source})
  }
  reaches.set(w.springs,{grid:water,points})
  return points
}

export function drinkingPlace(w,p,c) {
  if(p.flask>=1)return {kind:'flask'}
  if(p.load<=-1)return {kind:'load'}
  const night=w.time%24<6 || w.time%24>=21
  const sight=night?(p.body?.night??5):(p.body?.day??10)
  const home=dist(p,c)
  // The known hearth and its usual water point remain familiar after dark.
  // A travelling camp has no stationary store at the old coordinates.
  let target,best=Infinity
  if(!c.relocation && home<=14 && c.water>=1 && clearPath(p,c)) {
    target={kind:'hearth',bank:c}
    best=home
  }
  for(const point of shore(w)) {
    const {bank,source}=point
    const d=dist(p,bank)
    if(d>=best || !source.available)continue
    if(d>sight && !(home<=14 && c.spring && !dist(bank,c.spring)))continue
    if(!clearPath(p,bank))continue
    target={kind:'bank',bank,source}
    best=d
  }
  return target
}

export function seekWater(w,p,c,rate) {
  // Before an extended recovery, check whether thirst will become critical
  // during it. A drink does not repay any of the twelve hours owed.
  const beforeSleep=p.recoveryLeft>0 && !(p.restUntil>w.time) &&
    p.thirst+rate*p.recoveryLeft>=90
  if(p.thirst<(p.restUntil>w.time?90:80) && !beforeSleep)return false
  if(w.time-p.born<3*yearHours(w) || p.retreat>w.time || w.predators?.some(a=>
    !a.dead && a.pursuit?.id===p.id && dist(a,p)<(p.body?.danger??4) && clearPath(p,a)))return false
  const target=drinkingPlace(w,p,c)
  if(!target)return false
  if(p.restUntil!=null)finishRest(w,p,p.restUntil>w.time?'water':null)
  p.hunting=null
  p.action='drink'
  p.reason=target.kind==='bank'?'Water at the riverbank':'Thirst'
  if(target.bank) {
    const pace=(w.time-p.born<12*yearHours(w)?1.65:p.body?.pace??2.55)*
      (p.wound>w.time?0.65:1)*(p.load?p.body?.loaded??0.86:1)
    if(!move(p,target.bank,w.metricWalking && w.time-p.born>=12*yearHours(w) ? travelPace(w,p) : pace))return true
  }
  if(target.kind==='bank') {
    if(!target.source.take(1))return true
  } else if(target.kind==='hearth') c.water--
  else if(target.kind==='flask') p.flask--
  else if(++p.load===0)p.cargo=null
  p.thirst=0
  const stats=w.waterRescues??={bank:0,hearth:0,flask:0,load:0}
  stats[target.kind]++
  return true
}
