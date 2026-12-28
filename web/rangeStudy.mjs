// Research continuation only. Never feed projected capacity back as food.
import {rand} from '../src/island.js'
import {familyCalendar} from '../src/demography.js'
import {startClock,coParents} from './clock.mjs'

// A replicate has a new stream for each process, paired across policies.
// Seasonal weather and epidemic invitations use fixed-frequency draws.
// Household decisions deliberately remain contingent on the roster.
function stream(seed,salt,rep){
  const s={seed:(seed^salt^Math.imul(rep,0x9e3779b1))>>>0}
  for(let i=0;i<8;i++)rand(s)
  return s.seed
}
export function startRange(w,arm,rep){
  if(!['A','B'].includes(arm) || !Number.isInteger(rep) || rep<1 || w.weekly.rangeStudy)
    throw Error('Invalid range study')
  startClock(w,'V')
  const s=w.weekly
  const seed=w.seed
  const trial=s.rangeStudy={arm,rep,active:arm==='B',
    weather:{seed:stream(seed,1,rep),calendar:[]},
    terrain:{seed:stream(seed,2,rep)},parallel:0,advanced:0,peakTeams:0,
    pressureDays:0,assessedDays:0,pressureMoves:0,opens:0,maxDepth:0,
    firstExpansion:null,intervals:0,months:0,restored:0}
  for(const [i,state] of [s,s.clock.events,s.panel,s.relief,s.daily,w.social,w].entries())
    state.seed=stream(seed,10+i,rep)
  if(trial.active){
    familyCalendar(w)
    trial.restored=coParents(w)
  }
  return trial
}

export function quarterWeather(w){
  const stream=w.weekly?.rangeStudy?.weather
  const risk=rand(w),normal=rand(w)
  if(!stream)return [risk<.04?.45:1,normal]
  const shock=rand(stream)<.04?.45:1
  const weather=rand(stream)
  stream.calendar.push([shock,weather])
  return [shock,weather]
}

// Express accessible production as the number of people the current mix of
// ages and workers could feed. Leave aid out of local productivity. Price
// weather, spoilage, competition and transport through realised landings.
export function observeSupply(w,r){
  const c=r.c,n=r.band.length
  if(!c.capacityHistory || c.capacityHistory.x!==c.x || c.capacityHistory.z!==c.z)
    c.capacityHistory={x:c.x,z:c.z,quarters:[]}
  const index=w.quarter%4
  const h=c.capacityHistory
  if(h.quarters[index]?.at!==w.quarter)
    h.quarters[index]={at:w.quarter,days:0,net:0,need:0,residents:0}
  const q=h.quarters[index]
  q.net+=r.production+r.fish-r.spoiled
  q.need+=r.need
  q.residents+=n
  q.days++
}

export function assessSupply(w,r){
  const c=r.c,h=c.capacityHistory
  const seasons=h?.quarters.filter(q=>q && w.quarter-q.at<4)
  if(!seasons?.length || !r.band.length)return
  const q=h.quarters[w.quarter%4]
  if(q?.at!==w.quarter)return
  const residents=seasons.reduce((s,v)=>s+v.residents,0)
  const daily=seasons.reduce((s,v)=>s+v.need,0)/residents
  if(daily<=1e-6)return
  const production=seasons.reduce((s,v)=>s+v.net,0)/seasons.reduce((s,v)=>s+v.days,0)
  const pantry=(c.stock+c.preserved)/q.days
  const typical=Math.max(0,production)/daily
  const lean=Math.max(0,q.net/q.days+pantry)/daily
  c.support=Math.min(typical,lean)
  c.pressure=r.band.length>c.support
  const study=w.weekly.rangeStudy
  if(!c.outside){
    study.assessedDays+=q.residents
    if(c.pressure)study.pressureDays+=q.residents
  }
}

export function rangeSnapshot(w){
  const t=w.weekly.rangeStudy
  const active=new Set(w.people.map(p=>p.tribe))
  const local=w.camps.filter((c,i)=>!c.outside && active.has(i))
  const outer=w.people.filter(p=>w.camps[p.tribe].depth>4)
  const depth=outer.reduce((d,p)=>Math.max(d,w.camps[p.tribe].depth),4)
  return {parallel:t.parallel,advanced:t.advanced,peakTeams:t.peakTeams,
    capacity:local.reduce((s,c)=>s+(c.support??0),0),measured:local.filter(c=>c.support!=null).length,
    pressureDays:t.pressureDays,assessedDays:t.assessedDays,pressureMoves:t.pressureMoves,
    opens:t.opens,frontierKm:(depth-4)*12,outerPeople:outer.length,
    everKm:Math.max(0,t.maxDepth-4)*12,firstExpansion:t.firstExpansion,
    spacingCount:t.intervals,spacingMonths:t.months,restored:t.restored,
    outsideHunger:w.weekly.stats.externalHunger??0,
    totalPopulation:w.people.length,mergerCount:w.social.stats.mergers,
    expeditions:w.weekly.stats.surveys}
}
