import {appetite} from './fieldDiet.mjs'
import {disperseGrayling} from './weeklyCalibration.mjs'
// Fishing in a demographic projection. Retain the Watch stock ledger, but
// approximate the work day by at most one round trip from a fixed camp.
import {clamp,dist,rand,returnSteps} from '../src/island.js'
import {DAY,firstOfMonth,season} from '../src/species.js'
import {growRiver,TroutReach} from '../src/resources.js'
import {carryingLimit} from '../src/annual.js'
import {attempts,spearTargets,spearAccuracy,takeSession,troutPortion} from '../src/riverFood.js'

export function accessiblePasses(r,day,n,clock){
  const density=clamp(r.available/(r.referenceCapacity??r.capacity))
  // Scenario bounds for deep refuges, recent visits and winter pool use.
  // Some adults remain reachable even at low density.
  const exposed=.15+.85*clamp(density/.18)
  const quiet=clamp((day-(r.lastApproach??-3))/3)
  const winter=r.grayling && day%365>=214 ? .5 : 1
  const probability=exposed*(.1+.9*quiet)*winter
  return Math.min(n,Math.floor(n*probability+rand(clock)))
}

export function restoreRiver(w){
  for(const r of w.fish)Object.setPrototypeOf(r,TroutReach.prototype)
}
const bounds=[0,92,184,275,365]
export function riverQuarter(w,offset=0,span){
  const q=w.quarter%4,days=span??(bounds[q+1]-bounds[q])
  const start=Math.floor(w.quarter/4)*365+bounds[q]+offset
  const b={riverAccess:w.riverAccess,region:w.region,origin:w.origin,fish:w.fish,yearDays:365,riverRecovery:w.riverRecovery,
    timedFishing:true,shoreFishing:true,foodAccess:w.river.portions}
  const field=w.weekly?.field?.arm==='B'?w.weekly.field:null
  const crews=w.camps.map((c,i)=>{
    const crew=w.river.noTake || c.outside?[]:w.people.filter(p=>p.tribe===i && w.time-p.born>=16*8760 && p.energy>20)
    const sites=[]
    if(crew.length)for(const r of w.fish){
      const km=Math.max(dist(c,r),returnSteps(r,c))*w.region.km
      if(km<=7)sites.push({r,hours:1+2*km/3.5,near:km<.5})
    }
    return {crew,sites,kcal:0,hours:0,daily:w.weekly?.daily?Array(days).fill(0):null,book:w.riverAccess?(c.banks??={}):null}
  })
  for(let day=start;day<start+days;day++){
    b.time=day*DAY+8
    for(let i=0;i<crews.length;i++){
      const c=crews[(i+day)%crews.length]
      const {crew,sites}=c
      if(!sites.length)continue
      const pool=[]
      for(const {r,hours,near} of sites){
        if(!r.available && !c.book)continue
        const {kcal,grams}=troutPortion(b,r)
        pool.push({r,hours,kcal,grams,near})
      }
      if(!pool.length)continue
      for(const p of crew){
        if(day-start<3 && w.weekly?.trial?.away?.has(p.id))continue
        b.seed=(w.origin^Math.imul(day+1,0x9e3779b1)^Math.imul(p.id+1,0x85ebca6b))>>>0
        b.time=day*DAY+8+Math.floor(rand(b)*7)
        const fisher=p.skills?p:{...p,skills:{spear:p.skill}}
        const accuracy=spearAccuracy(b,fisher)
        let best,score=0
        for(const site of pool){
          const memo=c.book?.[site.r.uid]
          const lesson=w.social && p.banks?.[site.r.uid]
          const recalled=lesson && day*DAY-lesson.at<2*8760 &&
            season({time:lesson.at,yearDays:365})===q
          const expected=!c.book || site.near ? attempts(b,site.r,'solo') :
            memo && day-memo.day<14 ? memo.targets : recalled ? 4.5+9*lesson.density : 9
          const value=expected*accuracy*site.kcal/site.hours
          if(value>score){best=site;score=value}
        }
        let effort=p.agent.goal==='recover'?.25:p.agent.goal==='provision'?1:.65
        if(field && p.agent.goal!=='recover')effort+=(1-effort)*appetite(p)
        if(!best || rand(b)>=effort/best.hours**1.55*clamp(score/200)**2)continue
        const {r,hours,kcal,grams}=best
        let room=Math.floor(carryingLimit(p)*1000/grams)
        if(w.social){
          const notes=p.banks??={}
          if(notes[r.uid]?.taught && day*DAY-notes[r.uid].at<2*8760)w.social.stats.reused++
          notes[r.uid]={at:b.time,density:r.available/(r.referenceCapacity??r.capacity)}
        }
        if(c.book && !r.available){
          c.book[r.uid]={day,targets:0}
          c.hours+=hours
          continue
        }
        c.hours+=Math.floor((hours-1)/2)+(hours-1)/2
        for(let h=0;h<3 && h+hours<=8 && room && r.available;h++,b.time++){
          const arrival=h===0?Math.round(((hours-1)/2%1)*3600):0
          const targets=spearTargets(b,p,r,'solo',arrival)
          if(field){
            // Disturbance reduces encounters, never the success of a strike
            // against an already visible target. Price even an empty trip.
            const passes=accessiblePasses(r,day,targets.length,b)
            field.totals.skipped+=targets.length-passes
            targets.length=passes
            field.totals.effort++
            if(passes)r.lastApproach=day
          }
          const tool=targets.length && w.weekly?.craft?.strike(p)
          const n=takeSession(b,r,'solo',tool?spearAccuracy(b,fisher,tool):accuracy,room,undefined,targets)
          c.hours++
          c.kcal+=n*kcal
          if(c.daily)c.daily[day-start]+=n*kcal/2400
          w.river.bank++
          w.river.grams+=grams*n
          w.river.catch[+!!r.grayling]+=n
          w.river.kcal+=n*kcal
          room-=n
          if(!n)break
        }
        if(c.book)c.book[r.uid]={day,targets:attempts(b,r,'solo')}
        // This is cumulative pressure over the quarter, not an alarm from
        // an individual. Never replay a previous hourly fisher's identity.
        if(r.agent){
          r.agent.disturbed=w.time+(span?span*24:2190)
          delete r.agent.source
        }
      }
    }
    // March 1 at time zero is the seeded state. Advance exactly one midnight.
    b.time=(day+1)*DAY
    if(firstOfMonth(b))growRiver(b)
    if(w.weekly?.calibration?.drift && (day+1)%365===92)
      w.weekly.stats.juvenileMoves+=disperseGrayling(w)
    w.onRiverDay?.(day+1)
  }
  return crews.map(c=>({work:c.hours/(days*8),food:c.kcal/(days*2400),...(c.daily?{daily:c.daily}:{})}))
}
