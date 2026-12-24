// Voluntary support between occupied camps. See docs/camp-support.md.
// Hourly arrival checks run after ordinary moves and cache dispatch.
import { DAY, yearHours } from './species.js'
import { dist, returnSteps } from './island.js'
import { mature, relatives } from './networks.js'
import { changeHome } from './settlements.js'
import { historyEffect, seekHelp } from './exchange.js'
import { dayFood, totalKcal, withdraw, returnRations } from './nutrition.js'
import { onSiteDays, riskDays } from './foodOutlook.js'

function count(w,key,n=1) {
  const stats=w.resilience.stats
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
       historyEffect(w,c.id,host)<0) continue
    const site=w.sites.find(s=>s.x===seen.x && s.z===seen.z)
    if(!site)continue
    const steps=returnSteps(site,c)
    if(steps>52)continue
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
  if(c.size>8 || w.time-c.lastFusionAttempt<28*DAY || c.outpost ||
     members.some(p=>p.restUntil>w.time || p.stay || p.errand || p.expedition || p.trek || p.load ||
       p.raiding || p.returning || p.gatherTrip || dist(c,p)>7))return false
  const year=yearHours(w)
  if(members.some(p=>w.time-p.born<3*year && w.people[p.parents[0]] &&
    !w.people[p.parents[0]].died && w.people[p.parents[0]].tribe!==c.id))return false
  if(!members.some(p=>mature(w,p)) || possible(w,members,members))return false
  const adults=members.filter(p=>w.time-p.born>=16*year && p.hp>40 && !p.ill &&
    p.energy>=22 && !p.provisions && !p.flask && dist(c,p)<5)
  if(adults.length<Math.ceil(c.size/4))return false
  const trip=route(w,c,members)
  if(!trip || c.water<adults.length || c.food*DAY<c.size*trip.steps/2.5)return false
  c.lastFusionAttempt=c.contacts[trip.host].triedFusion=w.time
  c.relocation={site:trip.site,start:w.time,support:true,host:trip.host}
  // The hearth stays put. Each adult carries at most four reference rations.
  // Excess stock is never credited to the host.
  for(const [i,p] of adults.entries()) {
    const n=adults.length-i
    p.provisions=withdraw(c,Math.min(4*dayFood,Math.ceil(totalKcal(c.diet.stock)/n)))
    p.rations=totalKcal(p.provisions)/dayFood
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
       historyEffect(w,host.id,c.id)<0) {
      trip.returning=true
      return
    }
    const residents=alive.filter(p=>!p.died && p.tribe===host.id && dist(host,p)<6)
    if(!possible(w,members,residents))return // wait for workers, then walk home
  }
  delete c.relocation
  for(const p of members) {
    if(!trip.returning)changeHome(w,p,host)
    returnRations(host,p)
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
  count(w,'fusions')
  count(w,'fusionPeople',members.length)
  w.provisioning.reunions++
  w.movements.push({at:w.time,kind:'migration',from:c.id,to:host.id,start:trip.start,
    ids:members.map(p=>p.id),km:returnSteps(host,c)*w.region.km})
  log(w,members[0],members[0].name+' joined '+host.name+' from '+c.name,'migration')
}

export function campSupport(w,alive,log) {
  if(!w.resilience?.support)return
  const dawn=w.time%DAY===6
  for(const c of w.tribes) {
    if(c.relocation?.support) {
      arrival(w,c,alive.filter(p=>!p.died && p.tribe===c.id),alive,log)
      continue
    }
    if(!dawn || !c.size || c.closed!=null || c.relocation || !c.contacts)continue
    const members=alive.filter(p=>!p.died && p.tribe===c.id)
    if(members.some(p=>p.errand))continue
    if(Math.floor(w.time/DAY)%7===c.id%7 && leave(w,c,members,log))continue
    if(!w.exchange || w.exchange.noRequests || (!w.community && c.food<=0) || onSiteDays(w,c)>3)continue
    seekHelp(w,c,members,log,riskDays(w,c))
  }
}
