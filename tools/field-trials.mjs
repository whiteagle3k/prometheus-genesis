// Research hooks for the accelerated projection. One ration = 2,400 kcal.
import {fieldEnergy} from '../web/fieldDiet.mjs'
import {stepKm} from '../web/settlement.mjs'
import {walkKm} from '../src/riverAccess.js'
import {fertile} from '../web/weeklyFamilies.mjs'
import {linkDistance} from '../web/frontier.mjs'

const clamp=x=>Math.max(0,Math.min(1,x))
const sum=a=>a.reduce((s,n)=>s+n,0)
const lengths=[92,92,91,90]

// Retain the delivery-based net ledger. Only the directly observed decrease
// inside Grove.daily is put back before the harvest and debited afterwards.
// The residual includes grazing and the lag between picking and delivery.
export function fitPlots(histories){
  if(histories.length!==2 || histories.some(h=>h.length!==366))throw Error('Two complete crop audits required')
  let day=0
  return lengths.map(n=>Array.from({length:13},(_,week)=>{
    const start=day
    day+=week===12?n-84:7
    return Array.from({length:15},(_,i)=>{
      const unit=fieldEnergy(i)
      let growth=0,shed=0,net=0,standing=0,space=0,peak=0
      for(const h of histories){
        const a=h[start],b=h[day],picked=(b.crops[i]-a.crops[i])/2400
        const gain=(b.grown[i]-a.grown[i])*unit,loss=(b.shed[i]-a.shed[i])*unit
        const cap=a.limit[i]*unit,change=(b.standing[i]-a.standing[i])*unit+picked
        if(!(gain>=0 && loss>=0 && picked>=0 && cap>=0))throw Error('Missing crop flux')
        standing+=a.standing[i]*unit
        space+=Math.max(0,cap-a.standing[i]*unit)+picked
        peak=Math.max(peak,cap?gain/cap:0)
        net+=change
        growth+=gain
        shed+=loss
      }
      const rate=net+shed
      return {rate:rate>=0?clamp(rate/(space||1)):-clamp(-rate/(standing||1)),
        loss:clamp(shed/(standing+growth||1)),peak,shed:shed/2,growth:growth/2,net:net/2}
    })
  }))
}

// Local demand can open vacancies but cannot generate an unbounded
// response. Limit weekly refill to the higher of the two measured rates
// per unit capacity. Uncollected food remains in its original patch.
export function changePlot(row,rate,ceiling){
  const before=row.stock
  const delta=rate<0?rate*before:Math.min((row.capacity-before)*rate,row.capacity*ceiling)
  row.stock=Math.max(0,Math.min(row.capacity,before+delta))
  return row.stock-before
}

function open(w,week,record){
  const v=w.weekly,trial=v.trial,field=v.field.field,q=w.quarter%4
  const crop=trial.crop[q][week],step=field.seasons[q].weeks[week]
  for(const [i,plots] of v.catchment.grounds.groups.entries()){
    const rate=trial.loss?crop[i].rate:field.turnover[q][week][i]
    let delta=0
    for(const row of plots){
      const possible=rate>0?(row.capacity-row.stock)*rate:0
      const gain=changePlot(row,rate,trial.local?crop[i].peak:1)
      if(trial.local && rate>0)trial.stats.capped+=Math.max(0,possible-gain)
      delta+=gain
    }
    record(field,delta>=0?'grown':'loss',Math.abs(delta))
    field.stock[i]+=delta
  }
  return step
}

function close(w,week,record){
  const v=w.weekly,field=v.field.field,trial=v.trial
  if(!trial.loss)return
  const crops=trial.crop[w.quarter%4][week]
  for(const [i,plots] of v.catchment.grounds.groups.entries()){
    const rate=crops[i].loss
    if(!rate)continue
    let amount=0
    for(const row of plots)amount-=changePlot(row,-rate,0)
    field.stock[i]=Math.max(0,field.stock[i]-amount)
    record(field,'loss',amount)
    trial.stats.senesced+=amount
  }
}

// Outside the detailed terrain, use the same annual area budget. Local
// recovery tapers only when the cell is more depleted than the reference.
// Seasonal shedding is explicitly removed from remaining stock.
function renew(w,c,quarter,baseline,weather){
  const {landscape,trial}=w.weekly,profile=trial.profiles[quarter]
  const cap=c.capacity[0]
  const fill=c.wild[0]/cap
  const scale=trial.taper?Math.min(1,fill/profile.reference):1
  // Spread the annual allowance over growing seasons, rather than
  // creating ripe food in the season in which it falls.
  const added=trial.loss?trial.grossAllowance*profile.weight:0
  const incoming=(baseline+added)*weather
  const gain=Math.min(cap-c.wild[0],incoming*scale)
  trial.stats.outerCapped+=Math.min(cap-c.wild[0],incoming)-gain
  c.wild[0]+=gain
  landscape.grown[0]+=gain
}

function closeCells(w){
  const {trial,landscape}=w.weekly,profile=trial.profiles[w.quarter%4]
  const added=profile.shed
  for(const c of w.camps)if(c.outside && c.capacity[0]>0){
    const cap=c.capacity[0]
    // Use the amount of the observed seasonal loss at reference cover,
    // tapering in depleted cells. Vacant cells also lose their crops.
    const loss=Math.min(c.wild[0],added*Math.min(1,c.wild[0]/cap/profile.reference))
    c.wild[0]-=loss
    landscape.shed+=loss
  }
}

// A three-day task group may use only the still unfilled portion of the
// week's gathering effort. It cannot forage twice on the same local plot.
// The group returns before weekly mortality, family visits and relocation.
export function camps(w,targets,taken,share,week){
  const v=w.weekly,{stats}=v.trial,grounds=v.catchment.grounds
  const q=w.quarter%4
  if(q===3 || week%4!==2)return
  const busy=new Set(v.relief.trips.flatMap(t=>t.crew))
  const used=new Set(targets.map(r=>grounds.site(r.c)))
  for(const [j,r] of targets.entries()){
    const spare=r.request-sum(taken[j]),rate=v.catchment.effort[q].rate*r.weatherFactor*r.weights[week]
    if(rate<=0 || spare<6*rate || r.fieldWork<6+sum(taken[j])/rate || r.c.stock+r.c.preserved<3*r.need)continue
    const crew=r.adults.filter(p=>!busy.has(p.id) && !p.careWork && p.energy>40 && p.agent.goal!=='recover')
    if(crew.length<3)continue
    const home=grounds.site(r.c)
    const sites=Object.values(r.c.roundSites??{}).filter(s=>w.quarter-s.at<=16 && !used.has(grounds.site(s)))
      .map(s=>({s,km:walkKm(w,r.c,s)})).filter(a=>a.km>7 && a.km<=18).sort((a,b)=>a.km-b.km)
    if(!sites.length)continue
    const {s,km}=sites[0],dest=grounds.site(s)
    used.add(dest)
    const work=2*(3-(km/3.5+km/2.8+1)/8)
    let room=Math.min(2*5.64,rate*work)
    const limit=room
    for(const [i,plots] of grounds.groups.entries()){
      if(!share[i])continue
      for(const row of plots)if(row.reach[dest] && !row.reach[home] && room>0){
        const n=Math.min(room,row.stock)
        row.stock-=n
        taken[j][i]+=n
        room-=n
      }
    }
    r.fieldParty={crew:crew.slice(0,2).map(p=>p.id),site:dest,load:limit-room}
    stats.trips++
    stats.walkKm+=4*km
    stats.landed+=limit-room
    if(room===limit)stats.emptyTrips++
  }
}

// A messenger can follow two recent, peaceful paths via a mutual contact.
// The far party's roster becomes available only after paying for the visit.
export function referrals(w,rows,links,week){
  if(week!==8)return
  const {trial,relief}=w.weekly
  const busy=new Set(relief.trips.map(t=>t.from))
  for(const key of links.keys())for(const id of key.split('/'))busy.add(+id)
  const peaceful=(a,b)=>!(w.social.ties[a.i+'/'+b.i]?.hostile>w.quarter || w.social.ties[b.i+'/'+a.i]?.hostile>w.quarter)
  function path(a,b){
    const t=a.c.routes[b.i]
    return t && t.x===b.c.x && t.z===b.c.z && w.quarter-t.at<=4 && peaceful(a,b)?linkDistance(w,a.c,b.c):Infinity
  }
  for(const a of rows){
    if(busy.has(a.i) || !a.adults.some(p=>p.partner==null && fertile(w,p) && !p.delivery &&
      !(p.seekAfter>w.time) && w.time-p.unpairedSince>=92*24))continue
    let best
    for(const via of rows){
      if(a===via)continue
      const first=path(a,via)
      if(first>25)continue
      for(const b of rows){
        if(b===via || a===b || busy.has(b.i) || !b.adults.length || !peaceful(a,b))continue
        const km=first+path(via,b)
        if(km>44 || km>=path(a,b) || km>=(best?.km??Infinity))continue
        const cost=1+(km/3.5+km/2.8)/8
        if(cost>rations(a) || cost>(a.schedule?.days.length??a.span) || rations(b)<1)continue
        best={b,km,cost}
      }
    }
    if(!best)continue
    const {b,km,cost}=best
    a.balance-=cost
    b.balance--
    trial.stats.referrals++
    trial.stats.referralCost+=cost+1
    for(const [x,y] of [[a,b],[b,a]]){
      const key=x.i+'/'+y.i
      busy.add(x.i)
      links.set(key,km)
      ;(links.referrals??=new Set()).add(key)
    }
  }
}
function rations(r){return r.balance-2*r.need}

export function startTrial(w,histories,arm){
  if(!['G','L','E','K','X','P','Y','Z','H','T'].includes(arm) || !w.weekly.rounds)throw Error('Expected D continuation')
  const combined=['Z','H','T'].includes(arm)
  const planned=arm==='P'||arm==='Y'||combined
  const on=k=>arm==='X'||arm==='Y'||arm===k||(combined && (k==='K'||k==='L'))
  const v=w.weekly,crop=fitPlots(histories)
  let t=0
  const profiles=lengths.map((days,q)=>{
    let stock=0,capacity=0
    for(const h of histories)for(const d of h.slice(t,t+days)){
      d.limit.forEach((cap,i)=>{stock+=fieldEnergy(i)*d.standing[i];capacity+=fieldEnergy(i)*cap})
    }
    t+=days
    if(!(stock>0 && stock<=capacity+1e-5))throw Error('Missing cover reference')
    return {reference:stock/capacity,shed:sum(crop[q].flat().map(x=>x.shed))*stepKm**2/v.catchment.area}
  })
  const gross=sum(profiles.map(x=>x.shed))
  const weights=crop.map(season=>sum(season.flat().map(x=>x.growth)))
  for(const [q,profile] of profiles.entries())profile.weight=weights[q]/(sum(weights)||1)
  const stats={capped:0,senesced:0,outerCapped:0,trips:0,emptyTrips:0,walkKm:0,landed:0,
    referrals:0,referralCost:0,referralUnions:0,relativesMoved:0}
  v.trial={grossAllowance:gross,stats,crop,profiles,local:on('G')||arm==='H',taper:on('G')||arm==='T',loss:on('L'),open:on('G')||on('L')?open:null,
    close,closeCells:on('L')?closeCells:null,plan:planned?planCamps:null,camps:planned?collect:on('E')?camps:null,referrals:on('K')?referrals:null,renew:on('G')||on('L')?renew:null}
  if(v.landscape)v.landscape.shed=0
}

// A second expedition policy commits the work before any fishing or
// home gathering. Scouts can share routes to previously surveyed springs.
export function planCamps(w,rows,week){
  const v=w.weekly,trial=v.trial,g=v.catchment.grounds
  const away=trial.away=new Set()
  const active=rows.filter(r=>!r.c.outside && w.people.some(p=>p.tribe===r.i))
  const used=new Set(active.map(r=>g.site(r.c)))
  const busy=new Set(v.relief.trips.flatMap(t=>t.crew))
  for(const r of rows)r.fieldParty=null
  if(w.quarter%4===3 || week%4!==2)return
  for(const r of active){
    const c=r.c,band=w.people.filter(p=>p.tribe===r.i)
    const days=(c.stock+c.preserved)/Math.max(.01,r.need)
    if(!(days>=3) || days>14 || c.cost>0)continue
    const crew=band.filter(p=>fertile(w,p) && p.energy>40 && !p.careWork && !p.delivery &&
      p.agent.goal!=='recover' && !busy.has(p.id) && !band.some(q=>q.carer===p.id))
    if(crew.length<2 || !band.some(p=>!crew.slice(0,2).includes(p) && !busy.has(p.id) &&
      w.time-p.born>=18*8760 && p.energy>20))continue
    const sites=Object.values(c.roundSites??{}).filter(s=>w.quarter-s.at<=16)
    for(const p of band)for(const route of Object.values(p.routes??{})){
      if(w.quarter-route.at>16)continue
      const s=w.social.sites.find(t=>t.id===route.site)
      if(s)sites.push(s)
    }
    const route=sites.filter(s=>!used.has(g.site(s))).map(s=>({s,km:walkKm(w,c,s)}))
      .filter(x=>x.km>7 && x.km<=18).sort((a,b)=>a.km-b.km)[0]
    if(!route)continue
    const site=g.site(route.s)
    used.add(site)
    const ids=crew.slice(0,2).map(p=>p.id)
    for(const id of ids)away.add(id)
    r.fieldParty={crew:ids,site,load:0,km:route.km}
  }
}

function collect(w,targets,taken,share,week){
  const v=w.weekly,{stats}=v.trial,g=v.catchment.grounds
  for(const [j,r] of targets.entries()){
    if(!r.fieldParty)continue
    const {km,site}=r.fieldParty,home=g.site(r.c)
    const work=2*(3-(km/3.5+km/2.8+1)/8)
    const rate=v.catchment.effort[w.quarter%4].rate*r.weatherFactor*r.weights[week]
    const max=Math.min(2*5.64,rate*work)
    let room=max
    for(const [i,plots] of g.groups.entries()){
      if(!share[i])continue
      for(const row of plots)if(row.reach[site] && !row.reach[home] && room>0){
        const n=Math.min(room,row.stock)
        row.stock-=n
        taken[j][i]+=n
        room-=n
      }
    }
    r.request+=max
    r.fieldParty.load=max-room
    stats.trips++
    stats.walkKm+=4*km
    stats.landed+=max-room
    if(room===max)stats.emptyTrips++
  }
}
