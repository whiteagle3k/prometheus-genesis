import { intercept, breakAway } from './running.js'
// Wood mice are counted in local colonies. Hares remain individual animals.
// See docs/island-hunting.md for the evidence and the modelling choices.
import {rand, clamp, clearPath, dist} from './island.js'
import {DAY, yearHours, month} from './species.js'
import {fieldMeatKcal} from './calibration.js'
import {canEat, consume, transferMeal, mealCapacity} from './reserves.js'

const cell=p=>Math.floor(p.x/12)+':'+Math.floor(p.z/12)
const mass=0.020, edible=mass*0.9
export const mouseKcal=Math.round(edible*fieldMeatKcal)

export function startMice(w){
  const patches={}
  for(const g of w.groves){
    const id=cell(g)
    // Each grove represents a hectare of mouse habitat within a larger cell.
    const patch=patches[id]??={area:0,adults:0,nests:0,weaned:0,older:0,litters:0}
    patch.area++
    patch.adults+=20
  }
  return {patches,seed:w.origin^0x7ab3191,initial:w.groves.length*20,born:0,lost:0,
    attempts:0,caught:0,pupAttempts:0,pupCaught:0,energy:0}
}
export const mouseCount=m=>Object.values(m.patches).reduce((n,p)=>n+p.adults+p.nests+p.weaned+p.older,0)

function sample(m,n){
  const floor=Math.floor(n)
  return floor+(rand(m)<n-floor?1:0)
}

// Cohorts advance every 24 days. Adult deaths include non-wolf predation.
// Only mature local survivors can produce litters. No minimum population.
export function mouseDay(w){
  const m=w.frontier.mice
  if(!m || w.time%(24*DAY))return
  const monthNow=month(w.time,w),year=Math.floor(w.time/yearHours(w))
  for(const p of Object.values(m.patches)){
    if(year!==p.year){p.year=year;p.litters=0}
    const capacity=p.area*86
    const before=p.adults+p.nests+p.weaned+p.older
    if(!before)continue
    const survival=monthNow>=4 && monthNow<=10?0.86:0.78
    p.adults=sample(m,(p.adults+p.older)*survival)
    p.older=sample(m,p.weaned*survival)
    p.weaned=sample(m,p.nests*0.7)
    const remaining=p.adults+p.older+p.weaned
    m.lost+=before-remaining
    p.nests=0
    if(monthNow<3 || monthNow>10 || p.adults<2 || p.litters>=4 || w.time<(p.next??0))continue
    const breeding=sample(m,Math.floor(p.adults/2)*clamp(1-remaining/capacity))
    if(!breeding)continue
    p.nests=sample(m,breeding*5.5)
    p.litters++
    p.next=w.time+48*DAY
    m.born+=p.nests
  }
}

// Weaned pups can receive regurgitated food in person. A well-fed adult
// must actually have eaten. Count the transfer only once in the pack budget.
export function shareWithPup(w,a,group){
  const age=w.time-a.born
  if(age<56*DAY || age>=180*DAY || a.condition>=0.9 || w.time<(a.nextShare??0))return false
  const giver=group.find(b=>b!==a && !b.dead && b.pack===a.pack && b.adult(w.time) &&
    b.meal>=1 && (b.given??0)<Math.floor(b.meal) && b.kcal>b.normal+fieldMeatKcal &&
    dist(a,b)<2 && clearPath(a,b))
  if(!giver)return false
  const portion=Math.min(fieldMeatKcal,a.normal-a.kcal,(mealCapacity(a)-a.meal)*fieldMeatKcal)
  if(portion<=0)return false
  transferMeal(w,giver,a,portion)
  giver.given=(giver.given??0)+1
  a.nextShare=w.time+DAY
  w.frontier.sharedKcal+=portion
  return true
}

// A pounce uses this hour instead of a pack move. Do not divert a wolf
// from a fresh kill or let dependent young forage by themselves.
export function pounce(w,a){
  const m=w.frontier.mice,age=w.time-a.born
  if(!m || age<90*DAY || a.fedUntil>w.time || a.meal+edible>mealCapacity(a))return false
  const hour=w.time%DAY
  const weak=w.trophic?.prey && age>=yearHours(w) && a.condition<.8 && canEat(a)
  if(hour!==5 && hour!==20 && !(weak && (hour===4 || hour===21)))return false
  const p=m.patches[cell(a)]
  if(!p?.adults)return false
  const pup=age<yearHours(w)
  const encounter=clamp(p.adults/(p.area*60))*(pup?0.7:0.2)*(p.agent?.goal==='shelter'?.5:1)
  if(rand(m)>=encounter)return false
  m.attempts++
  if(pup)m.pupAttempts++
  a.mouseHunt=w.time
  if(p.agent){p.agent.disturbed=w.time;p.agent.source='a'+a.uid}
  const skill=clamp((age/DAY-90)/180)
  if(rand(m)<0.14+0.32*skill){
    p.adults--
    m.caught++
    if(pup)m.pupCaught++
    a.mouseCatch=w.time
    m.energy+=mouseKcal
    consume(w,a,edible,mouseKcal)
  }
  return true
}

// A pup old enough to run with the pack can make a short independent
// strike. Normal carcass accounting handles the portion and any leftovers.
export function chaseHare(w,a,near){
  const age=w.time-a.born
  // Hungry adult followers can also break formation for a nearby hare.
  // Never start a second chase while still processing a meal.
  const adult=age>=yearHours(w)
  if(age<120*DAY || (adult && !(w.trophic?.prey && a.condition<.8)) || a.fedUntil>w.time || !canEat(a) ||
      w.time<(a.nextHare??0) || (w.time+a.uid)%4)return
  const hare=near(a,w.animals,2.4,b=>b.kind===2 && !b.dead && !(b.evade>w.time) && clearPath(a,b))
  if(!hare)return
  a.nextHare=w.time+6
  if(w.metricWildlife && !intercept(w,a,hare,2.4))return null
  if(adult){
    w.trophic.stats.adultHareTries++
    a.chasingAt=w.time
  }
  w.frontier.hareAttempts++
  w.packs.attempts++
  if(rand(w.frontier)<0.05+0.12*clamp((age/DAY-120)/245)){
    if(adult)w.trophic.stats.adultHareKills++
    w.frontier.hareCatches++
    return hare
  }
  if(w.metricWildlife)breakAway(w,hare)
  hare.evade=w.time+DAY
  hare.flee=w.time+8
  return null
}
