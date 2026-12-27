import {corridorKm,falling} from './campNetwork.js'
import {walkKm} from './riverAccess.js'
import { precaution } from './competition.js'
// Voluntary support between occupied camps. See docs/camp-support.md.
// Hourly arrival checks run after ordinary moves and cache dispatch.
import { hostile, leaderOf, localPairs } from './bands.js'
import { DAY, yearHours } from './species.js'
import { dist, returnSteps } from './island.js'
import { mature, relatives } from './networks.js'
import { changeHome } from './settlements.js'
import { historyEffect, seekHelp } from './exchange.js'
import { dayFood, totalKcal, withdraw, returnRations } from './nutrition.js'
import { onSiteDays, riskDays } from './foodOutlook.js'

function count(w,key,n=1) {
  for(const stats of [w.resilience?.stats,w.bands?.stats])if(stats)
    stats[key]=(stats[key] ?? 0)+n
}

function possible(w,first,second) {
  return first.some(p=>mature(w,p) && second.some(q=>p.sex!==q.sex &&
    mature(w,q) && !relatives(w.people,p,q)))
}

// A dated observation is the only address for the travelling group.
// Prefer a previously encountered unrelated adult. Check again on arrival.
function route(w,c,members) {
  const memory=yearHours(w)
  let best,score=Infinity
  for (const [id,seen] of Object.entries(c.contacts)) {
    const host=Number(id)
    if(host===c.id || w.time-seen.at>memory || w.time-seen.triedFusion<90*DAY ||
       (w.bands ? hostile(w,c.id,host) : historyEffect(w,c.id,host)<0)) continue
    if(w.bands?.reports && !(seen.space>=members.length && w.time-seen.reported<=28*DAY))continue
    const site=w.sites.find(s=>s.x===seen.x && s.z===seen.z)
    if(!site)continue
    const steps=returnSteps(site,c)
    if(w.campNetwork ? walkKm(w,c,site)>corridorKm : steps>52)continue
    const contact=members.some(p=>p.lastContact?.camp===host && w.time-p.lastContact.at<memory)
    const cost=steps+(w.time-seen.at)/memory*10-(contact ? 14 : 0)
    if(cost<score) {
      best={host,site:site.index,steps}
      score=cost
    }
  }
  return best
}

function leave(w,c,members,log) {
  if(c.size>8 || w.time-c.lastFusionAttempt<28*DAY || c.outpost || (w.bands && !c.assembly) ||
     members.some(p=>p.restUntil>w.time || p.stay || p.errand || p.expedition || p.trek || p.load ||
       p.raiding || p.returning || p.gatherTrip || dist(c,p)>7))return false
  const year=yearHours(w)
  if(members.some(p=>w.time-p.born<3*year && w.people[p.parents[0]] &&
    !w.people[p.parents[0]].died && w.people[p.parents[0]].tribe!==c.id))return false
  if(w.bands ? !atRisk(w,c,members) : !members.some(p=>mature(w,p)) || possible(w,members,members))return false
  const adults=members.filter(p=>w.time-p.born>=16*year && p.hp>40 && !p.ill &&
    p.energy>=22 && !p.provisions && !p.flask && dist(c,p)<5)
  if(adults.length<Math.ceil(c.size/4))return false
  const trip=route(w,c,members)
  if(!trip || c.water<adults.length || c.food*DAY<c.size*(w.campNetwork?walkKm(w,c,w.sites[trip.site])/1.7:trip.steps/2.5))return false
  // Budget two walking legs at a loaded pace, plus a half-day margin.
  const travel=w.campNetwork ? walkKm(w,c,w.sites[trip.site])/1.7 : trip.steps
  if(w.bands?.reports && Math.min(c.food,adults.length*4)<c.size*(.5+travel/DAY))return false
  delete c.assembly
  c.lastFusionAttempt=c.contacts[trip.host].triedFusion=w.time
  c.relocation={site:trip.site,start:w.time,support:true,host:trip.host}
  // The hearth stays put. Each adult carries at most four reference rations.
  // Excess stock is never credited to the host.
  for(const [i,p] of adults.entries()) {
    const n=adults.length-i
    if(c.diet){
      p.provisions=withdraw(c,Math.min(4*dayFood,Math.ceil(totalKcal(c.diet.stock)/n)))
      p.rations=totalKcal(p.provisions)/dayFood
    }else{
      p.rations=Math.min(4,c.food,Math.ceil(c.food/n))
      c.food-=p.rations
    }
    p.flask=Math.min(3,c.water,Math.ceil(c.water/n))
    c.water-=p.flask
    p.bundleWood=Math.min(1,c.wood)
    c.wood-=p.bundleWood
  }
  for(const p of members) {
    p.dest=p.bed=p.path=p.patch=p.work=p.trail=p.hunting=p.killSite=null
    p.visit=null
    p.settling=w.time-p.born>=3*year
  }
  count(w,'fusionAttempts')
  log(w,adults[0],'Seeking a new home at a known hearth','migration')
  return true
}

function arrival(w,c,members,alive,log) {
  const trip=c.relocation
  if(!members.length) {
    delete c.relocation
    return
  }
  if(w.time-trip.start>2*DAY)trip.returning=true
  const destination=trip.returning ? c : w.sites[trip.site]
  if(members.some(p=>dist(p,destination)>4))return
  const host=trip.returning ? c : w.tribes[trip.host]
  if(!trip.returning) {
    // No remote census or stock lookup while a group is on the road.
    if(!host?.size || host.closed!=null || host.relocation || host.x!==destination.x ||
       host.z!==destination.z || host.size+c.size>18 || host.water<host.size+c.size ||
       host.food+members.reduce((n,p)=>n+(p.rations || 0),0)<host.size+c.size ||
       (w.bands ? hostile(w,host.id,c.id) : historyEffect(w,host.id,c.id)<0)) {
      trip.returning=true
      return
    }
    const residents=alive.filter(p=>!p.died && p.tribe===host.id && dist(host,p)<6)
    // A remnant can also join for care or defence even when no new
    // unrelated pair is possible. At least one adult must receive them.
    if(w.bands && !residents.some(p=>w.time-p.born>=18*yearHours(w) && p.hp>40 && !p.stay))return
    if(!possible(w,members,residents) && !(w.bands && c.size<=4) && !(w.campNetwork && falling(c)))return
  }
  delete c.relocation
  for(const p of members) {
    if(!trip.returning)changeHome(w,p,host)
    if(host.diet)returnRations(host,p)
    else host.food=Math.min(180,host.food+(p.rations||0))
    host.water=Math.min(110,host.water+(p.flask || 0))
    host.wood=Math.min(30,host.wood+(p.bundleWood || 0))
    delete p.bundleWood
    p.flask=p.rations=0
    p.path=p.bed=null
    p.settling=false
  }
  if(trip.returning) {
    count(w,'fusionReturns')
    return
  }
  if(w.campNetwork)w.campNetwork.fusions++
  count(w,'fusions')
  count(w,'fusionPeople',members.length)
  if(w.provisioning)w.provisioning.reunions++
  if(w.bands){
    c.mergedInto=host.id
    c.mergedAt=w.time
    host.lastMerger={from:c.id,at:w.time,n:members.length}
    delete c.guide
    log(w,members[0],c.name+' merged with '+host.name,'migration')
  }
  w.movements.push({at:w.time,kind:'migration',from:c.id,to:host.id,start:trip.start,
    ids:members.map(p=>p.id),km:returnSteps(host,c)*(w.region?.km??.22)})
  log(w,members[0],members[0].name+' joined '+host.name+' from '+c.name,'migration')
}

function atRisk(w,c,members){
  if(!members.length || members.length>8 || c.outpost || members.some(p=>p.stay))return false
  if(w.campNetwork && falling(c) && riskDays(w,c)<3)return true
  const pairs=localPairs(w,members)
  return !pairs || (members.length<=4 && pairs===1 && w.time-(c.lastBirth??c.founded)>2*yearHours(w))
}

function gather(w,c,members,log){
  if(c.assembly){
    if(w.time>c.assembly.until || !atRisk(w,c,members)){
      delete c.assembly
      c.lastFusionAttempt=w.time
    }else if(w.time%DAY>=7 && w.time%DAY<=16)leave(w,c,members,log)
    return
  }
  if(w.time%DAY!==6 || w.time-c.lastFusionAttempt<28*DAY ||
     !atRisk(w,c,members) || !c.contacts || !route(w,c,members) || c.food<c.size*.5)return
  const guide=leaderOf(w,c)
  // A group without a coordinator checks in weekly.
  if((!guide || dist(guide,c)>6) && Math.floor(w.time/DAY)%7!==c.id%7)return
  const speaker=members.find(p=>p===guide && dist(p,c)<6) ??
    members.find(p=>w.time-p.born>=16*yearHours(w) && dist(p,c)<6)
  if(!speaker)return
  c.assembly={at:w.time,until:w.time+36,caller:speaker.id}
  w.bands.stats.assemblies++
  log(w,speaker,speaker.name+' · Gathering for a move','council')
}

export function campSupport(w,alive,log) {
  if(!w.resilience?.support && !w.bands)return
  const dawn=w.time%DAY===6
  for(const c of w.tribes) {
    if(c.relocation?.support) {
      arrival(w,c,alive.filter(p=>!p.died && p.tribe===c.id),alive,log)
      continue
    }
    if(c.assembly && (c.relocation || !c.size))delete c.assembly
    if(w.bands && (dawn || c.assembly) && c.size && c.closed==null && !c.relocation)
      gather(w,c,alive.filter(p=>!p.died && p.tribe===c.id),log)
    // A second departure check after the morning return of foragers.
    // The existing trip cooldown applies to both checks.
    const noon=w.foodAccess && w.time%DAY===12 && c.outlook?.recent<.9
    if(!w.resilience?.support || !(dawn || noon) || !c.size || c.closed!=null || c.relocation || c.assembly || !c.contacts)continue
    const members=alive.filter(p=>!p.died && p.tribe===c.id)
    if(members.some(p=>p.errand))continue
    if(!w.bands && Math.floor(w.time/DAY)%7===c.id%7 && leave(w,c,members,log))continue
    if(!w.exchange || w.exchange.noRequests || (!w.community && c.food<=0) || onSiteDays(w,c)>(precaution(w,c)?7:w.subsistence && c.outlook?.recent<.9 ? 5 : 3))continue
    seekHelp(w,c,members,log,riskDays(w,c))
  }
}
