import {seasonalEstimate,hostRisk} from './settlement.mjs'
import {familyBudget} from './weeklyCalibration.mjs'
import {carryLots} from './weeklyStores.mjs'
// Quarterly approximation of social transfers. Never allocate residents or
// rations twice. The detailed world retains its individual couriers and walks.
import {clamp,dist,rand} from '../src/island.js'
import {walkKm} from '../src/riverAccess.js'
import {corridorKm} from '../src/campNetwork.js'
import {campHabitat} from './seasonalAccess.mjs'
import {grantChance,historyEffect} from '../src/exchange.js'
import {obligation} from '../src/community.js'

// Mean delivered energy per arrival, 256 deliveries on the first eight
// hourly A islands, divided by 2,400 kcal. Applied to both seasonal continuations.
const parcel=5.64
const age=(w,p)=>(w.time-p.born)/8760
const adult=(w,p)=>age(w,p)>=18 && age(w,p)<65 && p.energy>20
const residents=(w,id)=>w.people.filter(p=>p.tribe===id && !p.died)
const quarterDays=q=>[92,92,91,90][q%4]

export function seasonalNetwork(world,camps){
  const sites=world.sites.filter(s=>s.spring).map(s=>{
    const location={x:s.x,z:s.z,id:s.index}
    const {potential}=campHabitat({...world,time:0},{...location,diet:{delivered:[0,0],stock:[0,0,0]}})
    return {...location,potential}
  })
  const quarter=Math.floor(world.time/8760)*4
  const ties={}
  for(const [i,c] of camps.entries()){
    const src=world.tribes[i]
    c.routes={}
    for(const [id,r] of Object.entries(src.contacts??{})){
      if(world.time-r.at>8760)continue
      c.routes[id]={x:r.x,z:r.z,at:quarter}
      ties[i+'/'+id]={credit:clamp(obligation(world,i,+id)/4800),hostile:historyEffect(world,i,+id)<0?quarter+4:0}
    }
    c.review=quarter
    c.lastGap=1-(src.outlook?.recent??1)
    c.cost=0
  }
  return {sites,ties,seed:(world.origin^0x726f7574)>>>0,
    stats:{shipments:0,sent:0,received:0,travel:0,mergers:0,moves:0,splits:0,
      taught:0,reused:0,abandoned:0,donorChecks:0,donorShort:0}}
}

const same=(a,b)=>a.x===b.x && a.z===b.z
function corridor(w,i,j){
  const c=w.camps[i], t=w.camps[j], note=c.routes[j]
  if(!note || w.quarter-note.at>4 || !same(note,t))return
  const km=walkKm(w,c,t)
  if(km>corridorKm || w.social.ties[i+'/'+j]?.hostile>w.quarter ||
     w.social.ties[j+'/'+i]?.hostile>w.quarter)return
  return km
}

// Budgets are daily equivalents. Cap each visit by portable rations and
// work time. Count the collector's outward and loaded return journey.
export function distribute(w,rows){
  const {ties,stats}=w.social
  for(const r of rows){
    r.balance=r.land+r.fish+.7*r.c.store+r.c.dried*2**(-r.days/60)-r.need
    if(r.c.donated){
      stats.donorChecks++
      if(r.balance<0)stats.donorShort++
      delete r.c.donated
    }
  }
  for(const row of rows.slice().sort((a,b)=>a.balance-b.balance)){
    const {i,band,days}=row
    if(row.balance>=0 || band.filter(p=>adult(w,p)).length<2)continue
    const contacts=rows.filter(t=>t!==row && corridor(w,i,t.i)!=null)
      .sort((a,b)=>walkKm(w,row.c,a.c)-walkKm(w,row.c,b.c))
    for(const donor of contacts){
      const j=donor.i, key=j+'/'+i
      const spare=Math.min(donor.balance*days-2*donor.need,(donor.land+donor.fish)*days)
      if(spare<.5 || !donor.band.some(p=>adult(w,p)))continue
      const kin=band.some(p=>donor.band.some(q=>p.parents.includes(q.id) ||
        q.parents.includes(p.id) || p.parents.some(k=>q.parents.includes(k))))
      const prior=ties[key]?.credit??0
      const acceptance=grantChance(.24,prior,clamp(-row.balance/row.need*5),.5,+kin,0,0)
      const km=corridor(w,i,j)
      const trips=Math.min(6,Math.ceil(-row.balance*days/parcel))
      const passage=(km/3.5+km/2.8+1)/8
      let gross=0,cost=0
      for(let n=0;n<trips;n++){
        const give=Math.min(parcel,spare-gross,-row.balance*days+cost-gross)
        if(give<.5 || cost+passage>row.land*days)break
        cost+=passage
        if(rand(w.social)>=acceptance)break
        gross+=give
        stats.shipments++
      }
      stats.travel+=cost
      row.land-=cost/days
      row.balance-=cost/days
      if(!gross)continue
      // Draw only from new deliveries. Never debit a preserved fraction twice.
      const debit=gross/days, fromLand=Math.min(donor.land,debit)
      donor.land-=fromLand
      donor.fish=Math.max(0,donor.fish-(debit-fromLand))
      donor.balance-=debit
      donor.c.donated=true
      row.land+=debit
      row.balance+=debit
      stats.sent+=gross
      stats.received+=debit*days
      ties[i+'/'+j]={credit:clamp(gross/2)}
      ties[key]={credit:clamp(prior-gross/2)}
      break
    }
  }
  for(const r of rows)r.c.lastGap=-r.balance/r.need
}

function relocate(w,party,from,to,whole,km){
  const c=w.camps[from], d=w.camps[to], stats=w.social.stats
  const carriers=party.filter(p=>adult(w,p)).length
  const previous=quarterDays((w.quarter+3)%4)
  const share=party.length/residents(w,from).length
  const stock=(c.store+c.dried)*previous*share
  const carried=Math.min(stock,4*carriers)
  const fraction=stock>0?share*carried/stock:0
  carryLots(c,d,fraction,whole)
  d.store+=c.store*fraction
  d.dried+=c.dried*fraction
  c.store*=whole ? 0 : 1-fraction
  c.dried*=whole ? 0 : 1-fraction
  // Stores left by a group that split remain at its original hearth.
  if(whole)stats.abandoned+=stock-carried
  d.cost+=party.length*km/1.7/8
  if(whole){d.cost+=c.cost;c.cost=0}
  for(const p of party)Object.assign(p,{tribe:to,x:d.x,z:d.z})
  d.received=d.review=c.review=w.quarter
  if(!whole){
    c.routes[to]={x:d.x,z:d.z,at:w.quarter}
    d.routes[from]={x:c.x,z:c.z,at:w.quarter}
  }
}

// A remembered destination is a survey, not a recurrent food grant.
// An elder must pass it on to another resident before their death.
function survey(w,c,band){
  const adults=band.filter(p=>adult(w,p))
  const q=w.quarter%4
  const options=w.social.sites.filter(s=>dist(s,c)>=14 && walkKm(w,c,s)<=15)
  if(adults.length>=2 && options.length){
    const who=adults[w.quarter%adults.length]
    const s=options[Math.floor(rand(w.social)*options.length)]
    c.cost+=2*walkKm(w,c,s)/(3.5*8)
    ;(who.routes??={})[q]={site:s.id,at:w.quarter,estimate:s.potential*(.8+.4*rand(w.social))}
  }
  const known=band.filter(p=>p.routes?.[q] && w.quarter-p.routes[q].at<=16)
    .sort((a,b)=>b.routes[q].estimate-a.routes[q].estimate)
  const teacher=known.find(p=>age(w,p)>=18)
  const learner=band.find(p=>age(w,p)>=8 && age(w,p)<18 &&
    (!p.routes?.[q] || w.quarter-p.routes[q].at>16))
  if(teacher && learner){
    ;(learner.routes??={})[q]={...teacher.routes[q],taught:true}
    w.social.stats.taught++
  }
  for(const p of known){
    const r=p.routes[q], site=options.find(s=>s.id===r.site)
    if(site && !w.camps.some((h,i)=>residents(w,i).length && dist(h,site)<17)){
      if(!w.weekly?.landscape)return {site,r}
      const estimate=Math.min(seasonalEstimate(w,r.estimate,q),seasonalEstimate(w,r.estimate,(q+1)%4))
      return {site,r:{...r,estimate}}
    }
  }
}

// Select a household with dependants. Preserve a working party at each end.
function splitParty(w,band){
  const adults=band.filter(p=>adult(w,p))
  if(adults.length<6)return []
  const group=adults.slice(0,Math.floor(adults.length/2))
  if(w.weekly)for(const p of group.slice()){
    const mate=band.find(q=>q.id===p.partner)
    if(mate && !group.includes(mate))group.push(mate)
  }
  for(const p of band){
    if(age(w,p)>=12)continue
    const carer=band.find(a=>a.id===(p.carer??p.guardian))??band.find(a=>a.id===p.parents[0])
    if(carer && group.includes(carer))group.push(p)
  }
  if(group.length<5 || band.length-group.length<6)return []
  return group
}

// Evaluate a proposed split before moving parents, children and supplies.
// Use the scout's estimate and the most recent fitted seasonal labour rate.
// This is a feasibility check, never a delivery or a guarantee of success.
export function viableParty(w,party,estimate){
  if(party.filter(p=>adult(w,p)).length<2)return false
  const need=familyBudget(w,party).reduce((s,x)=>s+x.food/2400,0)
  const work=party.reduce((s,p)=>{
    const a=age(w,p)
    return s+(a<10 || p.energy<=20?0:a<16 || a>=55?.58:1)
  },0)
  return Math.min(estimate,work*w.weekly.catchment.effort[w.quarter%4].rate)>=need
}

export function seasonalCouncil(w){
  const {stats,ties}=w.social
  for(const t of Object.values(ties))t.credit*=2**(-.25)
  const occupied=w.camps.map((c,i)=>i).filter(i=>!w.camps[i].outside && residents(w,i).length)
  for(const i of occupied){
    const c=w.camps[i], band=residents(w,i)
    if(!band.some(p=>adult(w,p)) || c.received===w.quarter)continue
    // A fresh start can double the number of families at a hearth.
    // Fund an immediate survey before charging the first season's meals.
    if(w.weekly?.found && band.length>18 && (c.review===w.quarter || w.quarter-c.review>=2)){
      const options=w.social.sites.filter(s=>walkKm(w,c,s)<=15 &&
        !w.camps.some((h,j)=>residents(w,j).length && dist(h,s)<17))
        .sort((a,b)=>walkKm(w,c,a)-walkKm(w,c,b))
      const workers=band.filter(p=>adult(w,p)).length
      let founded=false
      for(const site of options.slice(0,Math.min(3,Math.floor(workers/2)))){
        const km=walkKm(w,c,site)
        c.cost+=2*km/(3.5*8)
        const party=w.weekly.found(w,band,c,site,c.lastGap>.1,viableParty)
        if(!party)continue
        w.camps.push({...site,store:0,dried:0,routes:{},cost:0,lastGap:0})
        relocate(w,party,i,w.camps.length-1,false,km)
        stats.splits++
        founded=true
        break
      }
      if(founded)continue
    }
    const rounds=w.weekly?.rounds
    const seasonal=rounds && w.quarter-c.review>=2 ?
      rounds.circuit(w,c,band,w.camps.filter((h,j)=>!h.outside && residents(w,j).length)):null
    const scout=seasonal??survey(w,c,band)
    const teacher=band.find(p=>age(w,p)>=18 && p.banks && Object.values(p.banks)
      .some(r=>w.time-r.at<2*8760))
    const pupil=band.find(p=>age(w,p)>=8 && age(w,p)<18)
    if(teacher && pupil){
      const sites=Object.entries(teacher.banks).filter(([id,r])=>w.time-r.at<2*8760 &&
        !(pupil.banks?.[id]?.at>=r.at))
      if(sites.length){
        const [id,r]=sites.sort((a,b)=>b[1].at-a[1].at)[0]
        ;(pupil.banks??={})[id]={...r,taught:true}
        stats.taught++
      }
    }
    const early=w.weekly?.reunion && band.length<=8 &&
      !band.some(p=>p.partner!=null && p.sex && age(w,p)>=18 && age(w,p)<45 &&
        band.some(q=>q.id===p.partner && age(w,q)<55))
    if(w.weekly?.reunion)c.isolated=early?(c.isolated??0)+1:0
    const endangered=early && c.isolated>=2
    const study=w.weekly?.rangeStudy
    const pressure=study?.active && c.pressure && c.lastGap>.02
    const hosts=[]
    for(const j of occupied){
      if(i===j)continue
      const km=corridor(w,i,j)
      if(km==null)continue
      const h=w.camps[j], group=residents(w,j)
      if(!group.some(p=>adult(w,p)))continue
      // One paid visit refreshes an existing route in both directions.
      if(w.quarter-c.routes[j].at>=3){
        c.cost+=2*km/(3.5*8)
        c.routes[j].at=w.quarter
        h.routes[i]={at:w.quarter,x:c.x,z:c.z}
      }
      // A prospective host must have actual stores and enough room.
      // Moving the whole group preserves dependants and existing unions.
      const supported=endangered && h.lastGap<.02 &&
        (h.store+h.dried)*quarterDays(w.quarter+3)>=7*(group.length+band.length)
      const room=pressure && h.support>=group.length+band.length &&
        (h.store+h.dried)*quarterDays(w.quarter+3)>=7*(group.length+band.length)
      const usual=(band.length<=4 || c.lastGap>.1 || room) && h.lastGap<=0
      const proactive=rounds && early && !endangered && !usual && band.length>4 &&
        !w.weekly.relief.trips.some(t=>t.from===i || t.from===j) &&
        h.lastGap<.02 && (h.store+h.dried)*quarterDays(w.quarter+3)>=7*(group.length+band.length) &&
        rounds.complementary(w,band,group)
      if((usual || supported || proactive) && group.length+band.length<=Math.min(18,h.potential*1.1))
        hosts.push({j,km,proactive,risk:w.weekly?.landscape?hostRisk(w,h,group.concat(band)):0})
    }
    if(c.review>=w.quarter)continue
    const strained=c.lastGap>.1 || pressure
    const normal=strained || band.length<=4 || endangered
    const willing=normal?hosts:hosts.filter(h=>h.proactive)
    if(band.length<=8 && willing.length){
      if(endangered && !strained && band.length>4)w.weekly.reunion.early++
      const {j,km,proactive}=willing.sort((a,b)=>a.risk-b.risk || a.km-b.km)[0]
      if(pressure)study.pressureMoves++
      if(proactive)rounds.mergers++
      relocate(w,band,i,j,true,km)
      stats.mergers++
      continue
    }
    if(!scout || w.quarter-c.review<2)continue
    const {site,r}=scout
    const split=!w.weekly?.found && band.length>(strained?14:18) && c.store+c.dried>=2*band.length/90
    if(!split && !seasonal && (!strained || r.estimate<c.potential*1.1))continue
    const party=split?splitParty(w,band):band
    if(!party.length)continue
    if(w.weekly?.landscape && !viableParty(w,party,r.estimate)){
      w.weekly.landscape.declines++
      continue
    }
    if(split && w.weekly?.reunion?.sites &&
      (!viableParty(w,party,r.estimate) || !viableParty(w,band.filter(p=>!party.includes(p)),c.potential))){
      w.weekly.reunion.deferred++
      continue
    }
    const dest={...site,store:0,dried:0,routes:{},cost:0,lastGap:0}
    if(pressure)study.pressureMoves++
    if(r.taught)stats.reused++
    if(split){
      w.camps.push(dest)
      relocate(w,party,i,w.camps.length-1,false,walkKm(w,c,site))
      stats.splits++
    }else{
      const days=quarterDays((w.quarter+3)%4)
      const stock=(c.store+c.dried)*days
      const carried=Math.min(stock,4*band.filter(p=>adult(w,p)).length)
      const share=stock>0?carried/stock:0
      carryLots(c,null,share,false)
      stats.abandoned+=stock-carried
      c.cost+=band.length*walkKm(w,c,site)/1.7/8
      Object.assign(c,{x:site.x,z:site.z,potential:site.potential,store:c.store*share,dried:c.dried*share,banks:{},review:w.quarter})
      if(study){
        if(w.weekly?.landscape)c.lastGap=0
        delete c.capacityHistory
        delete c.support
        delete c.pressure
      }
      for(const p of band)Object.assign(p,{x:c.x,z:c.z})
      if(seasonal){
        rounds.moves++
        rounds.returns+=Number(seasonal.returning)
        rounds.km+=seasonal.km
      }
      stats.moves++
    }
  }
}
