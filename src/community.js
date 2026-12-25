import { clamp, dist } from './island.js'
import { DAY, season, yearHours } from './species.js'
import { dayFood, totalKcal } from './nutrition.js'

export const communityState=()=>({version:1,stats:{
  strike:0,track:0,retreat:0,scoutTeacher:0,scoutOverrides:0,
  promises:0,returnedAid:0,brokenTies:0,emergencyTrips:0,cacheReports:0,
  routes:0,hazards:0,stories:0,storyVisits:0,repeatVisits:0,visitingPairs:0,
  laterConceptions:0,otherCamp:0,conceptions:0,
  weekReviews:0,monthReviews:0,policyPicks:0,policyChanges:0,adviceReviewed:0,
}})

// Reputation belongs to the pair of camps. It is updated at delivery.
// A gift can repay old help, never create food or a transferable currency.
export function obligation(w,from,to){
  const row=w.exchange.ties[from+'/'+to]
  return row?.owed ? row.owed*2**(-(w.time-row.asOf)/yearHours(w)) : 0
}
export function deliveredGift(w,recipient,donor,kcal){
  if(!w.community || !kcal || recipient===donor)return
  const get=(a,b)=>w.exchange.ties[a+'/'+b]??={}
  const old=obligation(w,donor,recipient)
  const repaid=Math.min(old,kcal)
  const left=kcal-repaid
  const stats=w.community.stats
  if(repaid>0){
    Object.assign(get(donor,recipient),{owed:old-repaid,asOf:w.time})
    stats.returnedAid+=repaid
  }
  if(left>0){
    Object.assign(get(recipient,donor),{owed:obligation(w,recipient,donor)+left,asOf:w.time,help:w.time})
    stats.promises++
  }
}
export function breakCredit(w,a,b){
  if(!w.community)return
  for(const key of [a+'/'+b,b+'/'+a]){
    const row=w.exchange.ties[key]
    if(row?.owed){row.owed=0;w.community.stats.brokenTies++}
    if(row)delete row.help
  }
}
export function donorReserve(w,c){
  return Math.ceil(c.size*1.5*(w.range?.adaptive ? c.outlook?.perPerson??dayFood : dayFood))
}
export function localSurplus(w,c){
  const cache=(w.region??w.provisioning)?.caches?.find(s=>s.owner===c.id && s.x===c.x && s.z===c.z)
  const stock=cache?totalKcal(cache.stock):0
  const threshold=w.range?.adaptive ? donorReserve(w,c)+dayFood/2 : (1.5*c.size+.5)*dayFood
  return stock + (c.diet?totalKcal(c.diet.stock):c.food*dayFood) >= threshold
}

// A traveller can describe only a place they have actually returned to.
// Dates travel with the report. A meeting cannot refresh an old sighting.
export function routeExchange(w,p,q){
  if(p.tribe===q.tribe || p.raiding || q.raiding || p.action==='sleep' || q.action==='sleep')return
  const r=q.homeTrail
  if(!r || r.id!==q.tribe || w.time-r.at>7*DAY || p.grudges?.[q.id]>0 || p.bonds[q.id]<0)return
  if(!p.heardRoute || p.heardRoute.at<r.at)p.heardRoute={...r}
  // Carry at most one second-hand surplus lead. Preserve the witness's
  // date and coordinates, with no onward propagation of relayed leads.
  if(w.subsistence && r.lead && r.lead.id!==p.tribe && (!p.lead || p.lead.at<r.lead.at))
    p.lead={...r.lead}
}
// A dated estimate of space and water at an observed hearth. Visitors
// carry their own food, so only check that residents have a day's supply.
export function hearthReport(w,c){
  const report={id:c.id,x:c.x,z:c.z,at:w.time}
  if(w.range?.adaptive)report.surplus=localSurplus(w,c)
  if(w.subsistence){
    for(const n of Object.values(c.provisionNews??{})){
      const site=c.contacts?.[n.donor]
      if(!n.surplus || n.relayed || !site || w.time-n.at>7*DAY || site.at-n.at>DAY ||
         w.time-site.at>7*DAY || report.lead?.at>=n.at)continue
      report.lead={id:n.donor,x:site.x,z:site.z,at:Math.min(site.at,n.at)}
    }
  }
  if(w.bands?.reports)report.space=c.food<c.size ? 0 :
    Math.max(0,Math.floor(Math.min(18,c.water)-c.size))
  return report
}
export function returnStory(w,p,c){
  if(!c.relocation && (!p.homeTrail || w.time-p.homeTrail.at>=DAY || p.homeTrail.id!==c.id ||
    p.homeTrail.x!==c.x || p.homeTrail.z!==c.z))
    p.homeTrail=hearthReport(w,c)
  if(w.subsistence && p.lead){
    const l=p.lead
    delete p.lead
    if(l.id!==c.id && w.time-l.at<=7*DAY &&
       !(c.contacts?.[l.id]?.at>l.at) && !(c.provisionNews?.[l.id]?.at>=l.at)){
      const sites=c.contacts??={}
      sites[l.id]={...sites[l.id],at:l.at,x:l.x,z:l.z}
      ;(c.provisionNews??={})[l.id]={at:l.at,donor:l.id,surplus:true,relayed:true}
      w.subsistence.stats.relays++
    }
  }
  const r=p.heardRoute
  if(!r)return
  delete p.heardRoute
  if(c.id===r.id || w.time-r.at>14*DAY)return
  if(w.range?.adaptive && typeof r.surplus==='boolean' && w.time-r.at<=7*DAY){
    const news=c.provisionNews??={}
    if(!news[r.id] || r.at>news[r.id].at){
      news[r.id]={at:r.at,donor:r.id,surplus:r.surplus}
      if(w.winter && r.space>0 && r.surplus){
        Object.assign(news[r.id],{invited:true,seats:r.space,x:r.x,z:r.z})
      }
      w.range.stats.foodReports++
    }
  }
  const sites=c.contacts??={}
  const old=sites[r.id]
  if(!old || r.at>old.at){
    sites[r.id]={...old,at:r.at,x:r.x,z:r.z,...(w.bands?.reports?{space:r.space,reported:r.at}:{})}
    w.community.stats.routes++
  }
}

// Two delayed observations per sampled choice. A running mean estimates
// outcomes conditional on context, with shrinkage for sparse observations.
// Each person and council learns independently, including from local choices.
function condition(actor,role){
  if(role==='camp')return .65*clamp(actor.food/(2*Math.max(1,actor.size)))+
    .2*clamp(actor.wood/4)+.15*clamp(actor.water/Math.max(1,actor.size))
  return .4*clamp(actor.hp/100)+.35*clamp(1-actor.hunger/100)+.25*clamp(actor.energy/100)
}
export function updatePolicy(w,actor){
  const queue=actor.followUp
  if(!queue?.length || w.time<actor.nextFeedback)return
  let next=Infinity
  for(let i=queue.length-1;i>=0;i--){
    const r=queue[i]
    if(w.time>=r.due){
      const value=condition(actor,r.role)
      const reward=clamp(.65*(value-r.before)+.35*(value-.65),-1,1)
      const state=actor.policy??={}
      const row=state[r.key]??={}
      const slot=row[r.pick]??={weight:0,total:0,at:w.time}
      const decay=2**(-(w.time-slot.at)/yearHours(w))
      const weight=r.week ? .4 : .6
      slot.total=slot.total*decay+weight*reward
      slot.weight=slot.weight*decay+weight
      slot.at=w.time
      const stats=w.community.stats
      if(r.week){
        stats.weekReviews++
        r.week=false
        r.due=r.at+30*DAY
      }else{
        stats.monthReviews++
        if(r.advised)stats.adviceReviewed++
        queue.splice(i,1)
        continue
      }
    }
    next=Math.min(next,r.due)
  }
  actor.nextFeedback=queue.length?next:null
}
export function decisionContext(w,actor,role,a,b,c,kind=null){
  const key=(kind==null?'':'scout'+kind+'/')+[a,b].sort().join('/')+'/'+season(w)+'/'+Number(c.food<2*c.size)
  const accept=result=>{
    if(actor.lastSample==null || w.time-actor.lastSample>=2*DAY){
      actor.lastSample=w.time
      const due=w.time+7*DAY
      const queue=actor.followUp??=[]
      queue.push({key,role,at:w.time,due,week:true,before:condition(actor,role),
        pick:result.pick,advised:result.source==='teacher'||result.source==='student'})
      actor.nextFeedback=Math.min(actor.nextFeedback??due,due)
    }
    return result
  }
  const row=actor.policy?.[key]
  const estimate=k=>{
    const v=row?.[k]
    if(!v)return
    const f=2**(-(w.time-v.at)/yearHours(w))
    if(f*v.weight>=2)return f*v.total/(2+f*v.weight)
  }
  const gap=estimate(a)-estimate(b)
  return {accept,prefer:Math.abs(gap)>.04?(gap>0?a:b):null}
}
