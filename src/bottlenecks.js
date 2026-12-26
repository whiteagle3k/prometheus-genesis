import {expeditionStats} from './huntingCamp.js'
import {DAY,month,yearHours} from './species.js'

// Research variants of AD. The rules use only information at a camp or
// observed by a forager. No access to the experiment's census.
export const webArms=['AFcache','AFherd','AFpressure','AFprey','AFdiet','AF']
export const limitArms=['AEtravel','AEhunt','AEfish','AEstore','AEchild','AEcare','AE']
export const chainArms=['AGyield','AGhaul','AGdiet','AGwolf','AGaid','AG']
export const habitatArms=['AHherd','AHmove','AHflora','AHstore','AHspace','AH']
export const adaptationArms=['AJview','AJmemory','AJchoice','AJdiet','AJpack','AJ']
export const allLimitArms=[...limitArms,...webArms,...chainArms,...habitatArms,...adaptationArms]
export function limitArm(rules){
  if(adaptationArms.includes(rules.adaptation))return rules.adaptation
  if(habitatArms.includes(rules.habitat))return rules.habitat
  if(chainArms.includes(rules.chain))return rules.chain
  if(webArms.includes(rules.foodWeb))return rules.foodWeb
  const active=limitArms.filter(a=>a!=='AE' && rules[a.slice(2)])
  if(active.length===1)return active[0]
  if(active.length===limitArms.length-1)return 'AE'
  throw Error('Unrecognised experiment settings')
}

export function configureLimits(w,arm){
  if(!allLimitArms.includes(arm)||!w.recovery||w.limits)throw Error('Invalid limits study')
  if(adaptationArms.includes(arm)){
    configureLimits(w,'AH')
    w.limits.adaptation=arm
    w.adaptation={stats:{sightChecks:0,woodChecks:0,woodSeen:0,openSeen:0,seenKm:0,
      warnings:0,detours:0,repeatWarnings:0,choiceChecks:0,choicePasses:0,wolfRanks:0,
      foodChecks:0,leanChecks:0,fishBoost:0,plantBoost:0,smallBoost:0,
      forays:0,splitHunts:0,smallSearch:0,missedLitters:0}}
    for(const a of adaptationArms.slice(0,-1))w.adaptation[a.slice(2)]=arm==='AJ'||arm===a
    return
  }
  if(habitatArms.includes(arm)){
    configureLimits(w,'AG')
    w.limits.habitat=arm
    w.habitat={stats:{lightSows:0,boarDays:0,extraBatches:0,extraDry:0,
      departures:0,arrivals:0,seasonKm:0,oakUnits:0,protectedRoots:0,
      wolfChecks:0,wolfTurns:0,humanChecks:0,humanTurns:0}}
    for(const a of habitatArms.slice(0,-1))w.habitat[a.slice(2)]=arm==='AH'||arm===a
    return
  }
  if(chainArms.includes(arm)){
    configureLimits(w,'AF')
    w.limits.chain=arm
    w.chain={}
    for(const key of chainArms.slice(0,-1))w.chain[key.slice(2)]=arm==='AG'||key===arm
    if(w.chain.haul)w.expeditions=expeditionStats()
    if(w.chain.diet)for(const c of w.tribes)c.diet.proteinLimit=true
    return
  }
  if(webArms.includes(arm)){
    configureLimits(w,'AE')
    w.limits.foodWeb=arm
    w.trophic={stats:{priorityDraws:0,rootDraw:0,herdDays:0,pressurePass:0,adultHareTries:0,
      adultHareKills:0,scavengeLegs:0,dietUpdates:0}}
    for(const key of webArms.slice(0,-1))w.trophic[key.slice(2)]=arm==='AF'||key===arm
    return
  }
  if(arm==='AEfish'||arm==='AE'){
    // Same starting adults, eggs and cohorts. Raise only the ceiling
    // for future recruitment. Catchability uses the original area scale.
    for(const r of w.fish){
      r.referenceCapacity=r.capacity
      r.capacity=Math.round(50*r.ha/(r.grayling?.350:.1875))
    }
  }
  const active=name=>arm==='AE'||arm==='AE'+name
  w.limits={
    travel:active('travel'),hunt:active('hunt'),fish:active('fish'),
    store:active('store'),child:active('child'),care:active('care'),
    stats:{pursuitKm:0,pursuitKcal:0,pursuitSteps:0,passes:0,leanExceptions:0,
      smallBatches:0,packedKcal:0,helperKcal:0,earlyFeeds:0,declinedTrips:0}
  }
}

// Net northern-dog locomotion cost as a sensitivity bound. Conserve the
// existing Denali reference at 17.8 km/day, concentrating extra effort
// on observed pursuit legs. Units are MJ/day for a reference adult.
export function legRatio(km,chasing){
  const perKm=40*2.1/1000
  return (15.8-17.8*perKm+perKm*km*DAY*(chasing?2:1))/15.8
}

// Up to 16 distinct animals seen during the preceding 30 days. Use a
// recent shortage of calves as an additional reason to spare a hind.
export function passDeer(w,c,a,p){
  const now=w.time,year=yearHours(w)
  const sightings=c.deerSightings??=[]
  while(sightings.length && sightings[0].at<now-30*DAY)sightings.shift()
  if(!sightings.some(s=>s.id===a.uid)){
    if(sightings.length===16)sightings.shift()
    sightings.push({id:a.uid,at:now,calf:now-a.born<year})
  }
  if(!a.sex || now-a.born<2*year)return false
  const m=month(now,w)
  if(!(m>=4 && m<=8) && !(sightings.length>=6 && !sightings.some(s=>s.calf)))return false
  if(p.hunger>=65 || c.food<c.size){
    w.limits.stats.leanExceptions++
    return false
  }
  w.limits.stats.passes++
  return true
}
