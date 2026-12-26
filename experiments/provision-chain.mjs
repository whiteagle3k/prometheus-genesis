import {edibleKg,fieldMeatKcal} from '../src/calibration.js'

// External counters only. No random draws or enumerable state added to the replay.
export function observeChain(w){
  const n={liveKg:0,packDays:0,wolfDays:0,animalKills:0,wolfLive:0,packAdultDays:0,
    meatPrep:0,pantryRot:0,returnTrips:0,extraPorters:0,proteinDays:0,fatDays:0,
    mixedDays:0,excessDays:0,helpDepartures:0,helpReceived:0,helpKcal:0}
  const strike=w.onStrike
  w.onStrike=(a,success)=>{
    strike(a,success)
    if(success){n.liveKg+=edibleKg(w,a,true);n.animalKills++}
  }
  w.onPredation=a=>{n.wolfLive+=edibleKg(w,a,true)}
  w.onChain=(key,value=1)=>{n[key]+=value}
  return {
    day(){
      const packs=new Set()
      for(const a of w.animals)if(a.kind===7 && !a.dead){
        n.wolfDays++
        if(w.time-a.born>=8760){packs.add(a.pack);n.packAdultDays++}
      }
      n.packDays+=packs.size
      for(const c of w.tribes)if(c.size && c.diet.mix?.kcal){
        const m=c.diet.mix
        n.mixedDays++
        if(m.protein<.15*m.kcal)n.proteinDays++
        if(m.fat<.18*m.kcal)n.fatDays++
        if(m.protein>.35*m.kcal)n.excessDays++
      }
    },
    census(){
      const m=w.packs.meat.human,f=w.fieldwork,s=w.exchange.stats
      const humanField=w.carcasses.reduce((t,k)=>t+(k.origin==='human'?k.available:0),0)
      const collected=Object.values(w.packs.meat).reduce((t,k)=>t+k.human,0)
      const carried=w.people.reduce((t,p)=>t+(p.cargo==='meat'?p.load:0),0)
      const stored=w.tribes.reduce((t,c)=>t+c.diet.stock[1],0)+
        w.region.caches.reduce((t,c)=>t+c.stock[1],0)+
        w.people.reduce((t,p)=>t+(p.provisions?.[1]??0)+(p.loot?.[1]??0),0)
      const {departures=0,arrivals=0,...stats}=w.habitat?.stats??{}
      return {...n,...stats,shiftStarts:departures,shiftEnds:arrivals,
        expeditionDepartures:w.expeditions?.departures??0,shelters:w.expeditions?.opened??0,
        fieldNights:w.expeditions?.nights??0,expeditionLoads:w.expeditions?.delivered??0,
        unusedProtein:w.tribes.reduce((t,c)=>t+(c.diet.unusedProtein??0),0),humanYield:m.created,cutOwn:m.human,humanSpoiled:m.spoiled,humanFox:m.fox,humanField,
        collected,carried,deliveredKg:f.deliveredKg,transit:f.transitLoss,stranded:f.stranded,
        cutHours:f.cuttingHours,haulHours:f.carryHours,loads:f.trips,spill:f.spillKcal,
        storedMeat:stored,meatWaste:w.tribes.reduce((t,c)=>t+c.diet.waste[1],0),
        grossMeat:f.deliveredKg*fieldMeatKcal,requests:s.requests,refused:s.refused,unavailable:s.unavailable,
        aidLost:s.lost,aidSent:s.sent,missed:s.missed,aidReturning:s.sent-s.delivered-s.lost}
    }
  }
}
