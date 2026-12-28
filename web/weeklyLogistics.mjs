import {incomingMix} from './fieldDiet.mjs'
// The fine model measures completed trips. The projection uses that
// lag only for local land food. Fish already make a daily round trip.
export function beginLogistics(w,ledger,sharing){
  if(!w.weekly?.calibration?.milk || w.weekly.logistics)throw Error('Missing family budget or repeated handoff')
  const hours=ledger.timed?ledger.travelHours/ledger.timed:0
  if(!(hours>=0 && Number.isFinite(hours)))throw Error('Invalid observed trip duration')
  // Only the last day's load can cross the boundary of a week.
  w.weekly.logistics={hours:Math.min(24,hours),sharing}
  Object.assign(w.weekly.stats,{lagHours:Math.min(24,hours),deferred:0,arrived:0,abandonedLoads:0,
    reliefGiven:0,reliefReceived:0,reliefServings:0})
}

export function settleLoads(w){
  for(const c of w.camps){
    const load=c.inTransit
    if(!load)continue
    if(c.x!==load.x || c.z!==load.z || load.due!==w.weekly.weeks){
      w.weekly.stats.abandonedLoads+=load.amount
      delete c.inTransit
    }
  }
}

export function deliverLand(w,row){
  const c=row.c
  if(c.outside && !w.weekly.corridor)return
  const {stats,logistics,weeks}=w.weekly
  const arriving=c.inTransit?.amount??0
  stats.arrived+=arriving
  row.grossLand=row.production
  const held=row.production*logistics.hours/(24*row.span)
  stats.deferred+=held
  const prior=c.inTransit
  c.inTransit={amount:held,x:c.x,z:c.z,due:weeks+1}
  if(row.foodMix){
    c.inTransit.mix=row.foodMix
    incomingMix(row,prior,row.production-held)
  }
  row.production+=arriving-held
}

// Move at most six hours of solid food per donor per weekly decision.
// Work in 2,400 kcal rations. A milk-only infant cannot take a solid ration.
// No donor can give away a milk allocation or draw on future production.
export function shareShortfall(w,r,accounts){
  if(r.balance>=0 || (r.c.outside && !w.weekly.corridor))return
  const {stats}=w.weekly
  const dailyLimit=.25/(r.schedule?.days.length??1)
  const remaining=x=>x.start-x.gap
  const receivers=accounts.filter(x=>x.a>=.5 && remaining(x)<.25 && x.gap>0)
    .sort((a,b)=>remaining(a)-remaining(b)||a.a-b.a||a.p.id-b.p.id)
  if(!receivers.length)return
  const givers=accounts.filter((x,i)=>x.a>=18 && remaining(x)>1 && !r.family[i].production)
    .sort((a,b)=>remaining(b)-remaining(a)||a.p.id-b.p.id)
  let index=0
  for(const giver of givers){
    let spare=Math.min(dailyLimit,remaining(giver)-1,r.span-giver.gap)*giver.unit
    while(spare>1e-10 && index<receivers.length){
      const x=receivers[index]
      const need=Math.min(.25-remaining(x),x.gap)*x.unit
      const amount=Math.min(need,spare)
      giver.gap+=amount/giver.unit
      x.gap-=amount/x.unit
      spare-=amount
      stats.reliefGiven+=amount
      stats.reliefReceived+=amount
      stats.reliefServings++
      if(need<=amount+1e-10)index++
    }
  }
}
