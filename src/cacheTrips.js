// Dispersed food stores require a round trip. See docs/cache-trips.md.
import { dist, move, returnSteps } from './island.js'
import { DAY, yearHours } from './species.js'
import { dayFood, deposit, draw, eat, returnRations, totalKcal, withdraw } from './nutrition.js'
import { riskDays } from './foodOutlook.js'

const same = (a,b) => a.x === b.x && a.z === b.z
function count(w,key,n=1) {
  const stats = w.resilience.stats
  stats[key] = (stats[key] ?? 0) + n
}
function remember(c, site, kcal, at) {
  const reports = c.cacheReports ??= []
  const i = reports.findIndex(r=>same(r,site))
  if (i>=0 && reports[i].at > at) return
  if (i>=0) reports.splice(i,1)
  if (kcal) reports.push({x:site.x,z:site.z,at,kcal})
}
function localCache(w,c,site) {
  return w.region.caches.find(a=>a.owner===c.id && same(a,site))
}

// A camp can survey its home site. The only other inspection happens
// when a traveller stands at the remembered destination.
export function observeCaches(w) {
  if (!w.resilience?.retrieval && !w.resilience?.migration) return
  for (const c of w.tribes) {
    if (!c.size || c.closed!=null || c.relocation) continue
    const a=localCache(w,c,c)
    if (a || c.cacheReports) remember(c,c,a ? totalKcal(a.stock) : 0,w.time)
  }
}
// Returning travellers update a remembered cache only after inspecting it.
// A report is an estimate. It never credits calories to the camp.
export function routeSurvey(w,p,c){
  if(dist(p,c)<5){
    if(p.sawStore?.owner===c.id){
      const r=p.sawStore
      remember(c,r,r.kcal,r.at)
      w.subsistence.stats.routeReports++
    }
    delete p.sawStore
    return
  }
  if(p.errand || p.raiding || p.sawStore?.at>w.time-DAY)return
  const store=w.region.caches.find(s=>s.owner===c.id && !same(s,c) && dist(p,s)<1)
  if(store)p.sawStore={owner:c.id,x:store.x,z:store.z,kcal:totalKcal(store.stock),at:w.time}
}
export function estimateCache(w,c,site) {
  const report=c.cacheReports?.find(a=>same(a,site))
  if (!report || w.time-report.at>=yearHours(w)) return 0
  return Math.floor(report.kcal * 2**(-(w.time-report.at)/(60*DAY)))
}

export const cacheCapacity=p=>Math.floor(Math.min(12,(p.body?.mass??60)*0.16)*1400)
function route(w,c,p) {
  let best, highest=0
  for (const r of c.cacheReports) {
    if (same(r,c)) continue
    const expected=Math.min(estimateCache(w,c,r),cacheCapacity(p))
    if (expected<dayFood) continue
    const steps=returnSteps(r,c)
    const km=steps*w.region.km
    if (km>(w.range?.logistics?14:8) || steps>(w.range?.logistics?56:48)) continue
    const hours=Math.ceil(steps/(p.body?.pace??2.6)*(1+1/(p.body?.loaded??0.86)))+2
    // A longer round trip is only planned before the household runs out.
    if(w.range?.logistics && (km>8 || steps>48) &&
       (hours>60 || totalKcal(c.diet.stock)<Math.max(dayFood,c.size*dayFood/2)))continue
    const net=expected-30*km*2.32-hours*dayFood/DAY
    const value=net/hours
    if (value>highest) {
      highest=value
      best={x:r.x,z:r.z,hours}
    }
  }
  return best
}

export function planCacheTrips(w,alive,log) {
  const early=w.range?.logistics
  if (!w.resilience?.retrieval || (w.time%DAY!==6 && !(early && w.time%DAY===9))) return
  const year=yearHours(w)
  for(const c of w.tribes) {
    if (!c.size || c.closed!=null || c.relocation || !c.cacheReports?.length ||
        c.water<3 || c.lastCacheTrip>w.time-DAY) continue
    if (riskDays(w,c)>=(early?5:2) || (early && c.assembly)) continue
    const members=alive.filter(p=>!p.died && p.tribe===c.id)
    if (members.some(p=>p.errand)) continue
    const children=members.filter(p=>w.time-p.born<12*year)
    const adults=members.filter(p=>w.time-p.born>=18*year && dist(c,p)<5 &&
      !p.expedition && !p.stay && !p.trek && !p.returning && !p.settling && p.hp>0)
    if (children.length && adults.length<2) continue
    const ready=adults.filter(p=>!(p.restUntil>w.time) && !p.load && !p.loot && !p.gatherTrip && !p.provisions && !p.flask &&
      !p.raiding && !p.ill && !p.due && !(p.bringChild>w.time) && !(p.wound>w.time) &&
      p.hp>=55 && p.hunger<70 && p.thirst<65 && p.energy>=32 && (p.stamina??100)>=25 &&
      !alive.some(q=>!q.died && w.time-q.born<3*year && (q.parents[0]===p.id || q.guardian===p.id)))
    const p=ready.sort((a,b)=>b.energy-a.energy)[0]
    if (!p) continue
    const trip=route(w,c,p)
    if (!trip) continue
    const flask=trip.hours>24 ? 3 : 2
    if (c.water<flask+1) continue
    const party=[p]
    if(w.steward && ready[1] && adults.length>=3 && c.water>=2*flask+1){
      const second=Math.min(cacheCapacity(ready[1]),estimateCache(w,c,trip)-cacheCapacity(p))
      const cost=30*returnSteps(trip,c)*w.region.km*2.32+trip.hours*dayFood/DAY
      if(second>Math.max(dayFood,cost)){
        party.push(ready[1])
        w.steward.stats.groupTrips++
      }
    }
    for(const p of party){
      const spare=Math.max(0,totalKcal(c.diet.stock)-children.length*dayFood/2)
      p.provisions=withdraw(c,Math.min(spare,dayFood/2,Math.ceil(trip.hours*dayFood/(2*DAY))))
      p.rations=totalKcal(p.provisions)/dayFood
      c.water-=flask
      p.flask=flask
      p.errand={...trip,host:c.id,cache:true,until:w.time+(early?Math.max(DAY,trip.hours):DAY),kcal:0}
      if(early){
        w.range.stats.cacheDepartures++
        if(returnSteps(trip,c)*w.region.km>8)w.range.stats.cacheLong++
      }
      p.path=null
      p.trek={x:trip.x,z:trip.z}
      p.untilTrek=p.errand.until
      c.lastCacheTrip=w.time
      count(w,'cacheTrips')
      log(w,p,p.name+' · Leaving to retrieve stored food','exchange')
    }
  }
}

function homeward(p) {
  p.errand.back=true
  p.trek=p.path=null
  p.returning=true
}
function arrive(w,p,c,log) {
  const m=p.errand
  returnRations(c,p)
  c.water=Math.min(110,c.water+p.flask)
  if (m.seen!=null) remember(c,m,m.remaining,m.seen)
  if (m.kcal) {
    const accepted=totalKcal(deposit(c,p.loot))
    count(w,'cacheDeliveredKcal',accepted)
    if(w.range?.logistics)w.range.stats.cacheDelivered+=accepted
    count(w,'cacheLostKcal',m.kcal-accepted)
    if (accepted) {
      count(w,'cacheDeliveries')
      c.noRecacheUntil=w.time+DAY
      log(w,p,p.name+' · Brought '+accepted+' kcal from a cache','exchange')
    }
  }
  p.load=p.flask=0
  p.loot=p.cargo=p.errand=p.path=null
  p.returning=false
  p.action='home'
  p.reason='Returned to the hearth'
}

// abandonFood in the world death handler records actual food waste.
// These counters only explain where the picked-up stock ended up.
export function lostCacheTrip(w,p) {
  count(w,'cacheDeaths')
  if (!p.errand.back) count(w,'cacheMissed')
  count(w,'cacheLostKcal',p.errand.kcal)
  p.errand=p.cargo=p.trek=null
  p.load=0
}

export function cacheStep(w,p,c,log) {
  const m=p.errand
  if (!m.back && (w.time>=m.until || !p.trek || p.bringChild>w.time)) {
    count(w,'cacheMissed')
    homeward(p)
  }
  if (m.back && dist(c,p)<3) return arrive(w,p,c,log)
  if (p.thirst>54 && p.flask) {
    p.thirst=0
    p.flask--
  }
  if (p.hunger>53 && p.rations) eat(c,p,true)
  if (p.hunger>53 && m.kcal) {
    // The carrier can eat part of the load. Debit the same food that
    // would otherwise reach camp and preserve all composition tags.
    const carrier={recipient:p,hunger:p.hunger,provisions:p.loot}
    eat(c,carrier,true)
    p.hunger=carrier.hunger
    const remaining=totalKcal(p.loot)
    count(w,'cacheEatenKcal',m.kcal-remaining)
    m.kcal=remaining
    p.load=remaining/dayFood
  }
  if (p.energy<20 || (p.stamina??100)<15) {
    p.action='sleep'
    p.reason='Resting on the trail'
    p.energy=Math.min(100,p.energy+(p.body?.recovery??19))
    return
  }
  p.action=m.back ? (m.kcal ? 'home' : 'return') : 'request'
  p.reason=m.back ? (m.kcal ? 'Carrying stored food' : 'Returning to camp') : 'Walking to a food cache'
  const speed=(p.body?.pace??2.6)*(p.wound>w.time ? 0.65 : 1)*(p.load ? p.body?.loaded??0.86 : 1)
  const before={x:p.x,z:p.z}
  const atSite=move(p,m.back ? c : m,speed)
  count(w,'cacheDistanceKm',dist(before,p)*w.region.km)
  if (m.back || !atSite) return
  const a=localCache(w,c,m)
  if (a) {
    p.loot=draw(a.stock,cacheCapacity(p))
    m.kcal=totalKcal(p.loot)
    w.region.retrieved+=m.kcal
    count(w,'cachePickedKcal',m.kcal)
    p.load=m.kcal/dayFood
    if (m.kcal) p.cargo='aid'
  }
  if (!m.kcal) count(w,'cacheMissed')
  m.seen=w.time
  m.remaining=a ? totalKcal(a.stock) : 0
  homeward(p)
}
