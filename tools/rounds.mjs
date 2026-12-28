// Research continuation only. Derive a seasonal turnover curve for each
// of the 15 foods from the same two hourly years as the earlier projection.
import {fieldEnergy} from '../web/fieldDiet.mjs'
import {walkKm} from '../src/riverAccess.js'
import {dist} from '../src/island.js'
import {fertile,excluded,age} from '../web/weeklyFamilies.mjs'

const length=[92,92,91,90]
const key=c=>c.x+':'+c.z

export function fitTurnover(histories){
  if(histories.length!==2 || histories.some(h=>h.length!==366))throw Error('Two complete years required')
  let day=0
  return length.map(n=>Array.from({length:13},(_,week)=>{
    const start=day
    day+=week===12?n-84:7
    return Array.from({length:15},(_,i)=>{
      const unit=fieldEnergy(i)
      let net=0,vacancy=0,standing=0
      for(const h of histories){
        const a=h[start],b=h[day],picked=(b.crops[i]-a.crops[i])/2400
        if(!(picked>=0 && a.standing[i]>=0 && a.limit[i]>=a.standing[i]-1e-6))throw Error('Invalid plant observation')
        // Net replacement already includes grazing, decay and other losses.
        net+=picked+unit*(b.standing[i]-a.standing[i])
        standing+=unit*a.standing[i]
        vacancy+=unit*Math.max(0,a.limit[i]-a.standing[i])+picked
      }
      const rate=net>=0?Math.min(1,net/(vacancy||1)):Math.max(-1,net/(standing||1))
      if(!Number.isFinite(rate))throw Error('Invalid turnover')
      return rate
    })
  }))
}

export function seasonalSupply(grounds,site,field,season){
  const j=grounds.site(site)
  let supply=0
  // Scout's estimate of a single season with no prior claims on this
  // site. Never write the forecast to a plot or to a camp's pantry.
  for(const [i,rows] of grounds.groups.entries()){
    // Estimate a harvest ceiling by collecting what is ripe every week.
    // Composition and turnover come only from the two fitting years.
    let stock=0,cap=0
    for(const row of rows)if(row.reach[j]){stock+=row.stock;cap+=row.capacity}
    for(const [k,rate] of field.turnover[season].entries()){
      const f=rate[i]
      stock+=f*(f>=0?cap-stock:stock)
      if(field.seasons[season].weeks[k].share[i]>0){supply+=stock;stock=0}
    }
  }
  return supply
}

export function complementary(w,band,host){
  const waiting=p=>fertile(w,p) && p.partner==null && !(p.seekAfter>w.time) && !p.delivery
  return band.some(p=>waiting(p) && host.some(q=>waiting(q) && p.sex!==q.sex && !excluded(w,p,q)))
}

export function circuit(w,c,band,occupied){
  const v=w.weekly,round=v.rounds,q=w.quarter%4
  const adults=band.filter(p=>age(w,p)>=18 && age(w,p)<65 && p.energy>20)
  if(adults.length<2 || v.relief.trips.some(t=>w.camps[t.from]===c))return
  const memory=c.roundSites??={}
  for(const [k,s] of Object.entries(memory))if(w.quarter-s.at>16)delete memory[k]
  memory[key(c)+'/'+q]={x:c.x,z:c.z,potential:c.potential,at:w.quarter}
  const known=Object.values(memory)
  const seasonal=known.filter(s=>s.at%4===q)
  const options=[...new Map([...seasonal,...known,...w.social.sites].map(s=>[key(s),s])).values()]
    .filter(s=>walkKm(w,c,s)<=15 && occupied.every(h=>dist(s,h)>=17))
  if(!options.length)return
  const repeat=options.find(s=>seasonal.some(t=>key(s)===key(t)))
  const site=repeat??options[(Math.floor(w.quarter/4)+q)%options.length]
  const km=walkKm(w,c,site)
  if(!Number.isFinite(km))return
  c.cost+=2*km/(3.5*8)
  round.scouts++
  const yieldAt=s=>Math.min(s.potential*length[q],seasonalSupply(v.catchment.grounds,s,v.field.field,q))
  const daysHere=yieldAt(c),daysThere=yieldAt(site)
  const cost=band.length*km/(1.7*8)
  if(daysThere<=daysHere*1.1+cost || daysThere<7*band.length)return
  return {site,r:{estimate:site.potential},returning:known.some(t=>key(t)===key(site)),km}
}

export function startRounds(w,histories){
  const v=w.weekly
  v.field.field.turnover=fitTurnover(histories)
  v.rounds={circuit,complementary,scouts:0,moves:0,returns:0,km:0,mergers:0,
    meetings:0,contacts:0,unions:0}
}

export function roundMetrics(w){
  const s=w.weekly.stats,r=w.weekly.rounds
  return {seasonScouts:r?.scouts??0,seasonMoves:r?.moves??0,seasonReturns:r?.returns??0,
    seasonKm:r?.km??0,earlyMergers:r?.mergers??0,extraMeetings:r?.meetings??0,
    extraGuests:r?.contacts??0,extraUnions:r?.unions??0,
    gatherings:s.gatherings,assemblyUnions:s.assemblyUnions,meetingCost:s.meetingCost,
    plants:w.weekly.field.field.picked}
}
