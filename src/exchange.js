import {corridorKm,falling} from './campNetwork.js'
import {walkKm} from './riverAccess.js'
import {relatives} from './networks.js'
import { travelPace } from './walking.js'
import { precaution } from './competition.js'
import { partners } from './alliances.js'
import { leanSeason } from './winterAccess.js'
import { obligation, deliveredGift, breakCredit, localSurplus, donorReserve } from './community.js'
import { breach } from './alliances.js'
import { clamp, dist, move, rand, returnSteps } from './island.js'
import { DAY, yearHours } from './species.js'
import { dayFood, deposit, draw, eat, returnRations, totalKcal, withdraw } from './nutrition.js'
import { foodSecurity, shareMeal } from './provisioning.js'
import { cacheCapacity } from './cacheTrips.js'
import { remember } from './mind.js'

export const exchangeSalt = 0x52413e
export function exchangeState(seed, reciprocity = 0.24) {
  if (!Number.isFinite(reciprocity) || reciprocity < 0 || reciprocity >= 1)
    throw Error('Invalid reciprocity effect')
  return {
    seed: seed ^ exchangeSalt, reciprocity, ties: {}, history: [],
    stats: { trips: 0, missed: 0, requests: 0, gifts: 0, trades: 0, refused: 0, unavailable: 0,
      returnedGifts: 0, sent: 0, delivered: 0, lost: 0, deliveries: 0, woodTraded: 0,
      kinRequests: 0, earlierHelp: 0, afterRefusal: 0, interFatal: 0, localFatal: 0 },
  }
}

// Directional, fading memories. No enforceable debt or knowledge of distant stock.
function link(w, from, to) {
  return (w.exchange.ties[from + '/' + to] ??= {})
}
function recent(w, at) {
  return at == null ? 0 : clamp(1 - (w.time - at) / yearHours(w))
}
export function historyEffect(w, from, to) {
  const h = w.exchange.ties[from + '/' + to]
  return h ? recent(w, h.help) + 0.5 * recent(w, h.trade) -
    recent(w, h.raid) - recent(w, h.attack) : 0
}
export function raidMemory(w, victim, raider) {
  const s = w.exchange
  if (recent(w, s.ties[raider + '/' + victim]?.refusal)) s.stats.afterRefusal++
  breakCredit(w,victim,raider)
  breach(w,victim,raider)
  link(w, victim, raider).raid = w.time
}
export function attackMemory(w, victim, attacker) {
  breakCredit(w,victim,attacker)
  breach(w,victim,attacker)
  link(w, victim, attacker).attack = w.time
}
function note(w, p, stage, text, log) {
  const e = w.exchange
  e.history.unshift({ at: w.time, id: p.id, camp: p.tribe, other: p.errand.host, stage })
  if (e.history.length > 40) e.history.pop()
  log(w, p, p.name + ' · ' + text, 'exchange')
}

// Calibrate the maximum reciprocity contrast with a balanced binary reference
// case. The forager food-for-food correlation is not a request success rate.
export function grantChance(r, previous, need, empathy, kin, hostility, barter) {
  const weight = 2 * Math.log((1 + r) / (1 - r))
  const score = weight * (previous - 0.5) + 1.2 * (need - 0.5) +
    1.4 * (empathy - 0.5) + 0.5 * kin - 1.6 * hostility + 0.65 * barter
  return 1 / (1 + Math.exp(-score))
}

// Information arm. A visitor learns about a surplus in person. Its camp
// only learns on the visitor's return, and may act on stale information.
export function hearReport(w, p, host) {
  p.provisionNews = { at: w.time, home: p.tribe, donor: host.id,
    surplus: w.community ? localSurplus(w,host) : host.food >= 1.5 * host.size + 0.5 }
  if(w.campNetwork && p.provisionNews.surplus && host.food>=host.size){
    const space=Math.floor(Math.min(18,host.water)-host.size)
    if(space>0)Object.assign(p.provisionNews,{x:host.x,z:host.z,invited:true,seats:space})
  }
  if(w.winter && (leanSeason(w) || w.foodAccess) && p.provisionNews.surplus && partners(w,p.tribe,host.id) &&
      host.food>=host.size && host.water>host.size){
    const seats=Math.floor(Math.min(18,host.water)-host.size)
    if(seats>0)Object.assign(p.provisionNews,{x:host.x,z:host.z,invited:true,seats})
  }
  if(w.community && p.provisionNews.surplus && host.food<1.5*host.size+.5)
    w.community.stats.cacheReports++
}
export function bringReport(w, p, c) {
  const news = p.provisionNews
  if (!news || dist(p, c) > 5) return
  p.provisionNews = null
  if (news.home !== c.id || w.time - news.at > 7 * DAY) return
  const reports = (c.provisionNews ??= {})
  if (!reports[news.donor] || reports[news.donor].at < news.at) {
    reports[news.donor] = news
    if(w.campNetwork && news.invited){
      const sites=c.contacts??={}
      if(!(sites[news.donor]?.at>news.at)){
        sites[news.donor]={...sites[news.donor],at:news.at,x:news.x,z:news.z,space:news.seats,reported:news.at}
        w.campNetwork.invitations++
      }
    }
    if (w.alliances) w.alliances.stats.reports++
  }
}

// A camp can risk one adult on a request to a known hearth. Do not query
// the recipient's current position, supplies or population before arrival.
export function seekHelp(w, c, members, log, outlook) {
  const early = w.resilience?.support && Number.isFinite(outlook)
  const prepare=early && precaution(w,c) && outlook>0 && outlook<7
  const advance=w.foodAccess && early && c.outlook?.recent<.9 && outlook<5
  const distress=w.chain?.aid && early && outlook<1 && c.outlook?.recent<.9
  const urgent=w.winter && early && outlook<1 && (distress || members.some(p=>p.hunger>=70))
  if (c.water < 3 || (!early && foodSecurity(w, c) >= 0.75) || !c.contacts ||
      w.time - c.lastRequest < (urgent?1:2) * DAY || members.some(p => p.errand)) return
  const adults = members.filter(p => w.time - p.born >= 16 * yearHours(w))
  if (adults.length < 2) return
  if (early && members.some(p=>w.time-p.born<12*yearHours(w)) &&
      adults.filter(p=>dist(p,c)<5 && !p.trek && !p.expedition && !p.raiding).length<2) return
  const ready = adults.filter(p => !(p.restUntil>w.time) && !p.stay && !p.due && !p.ill && !p.load && !p.trek && !p.returning &&
    (!w.resilience?.support || (!p.expedition && !p.raiding && !p.gatherTrip && (p.stamina??100)>=25 && !(p.bringChild>w.time) &&
      !(p.lactatingUntil>w.time) && !(p.wound>w.time) && !members.some(q=>q.guardian===p.id && w.time-q.born<3*yearHours(w)))) &&
    !p.settling && !p.provisions && !p.flask && p.hp > 55 && p.energy >= 32 && p.thirst < 65 &&
    p.hunger < 85 && dist(p, c) < 5 && !members.some(q =>
      q.parents[0] === p.id && w.time - q.born < 3 * yearHours(w)))
  if (!ready.length) return
  const p = ready.sort((a,b) => b.energy - a.energy)[0]
  const logistics=w.range?.logistics
  const memory = (w.region?.mobile ? 1 : 5) * yearHours(w)
  let best, cost = Infinity
  for (const [id, site] of Object.entries(c.contacts)) {
    if (+id === c.id || w.time - site.at > memory)continue
    // A trusted nearby camp may be revisited after one day. A lead
    // is never a guarantee of surplus, acceptance or a safe return.
    const trusted=distress && (partners(w,c.id,+id)||historyEffect(w,c.id,+id)>0) &&
      w.time-site.at<=30*DAY && returnSteps(site,c)*w.region.km<=10
    if(w.time-site.asked<(trusted?1:urgent?2:5)*DAY)continue
    const report = c.provisionNews?.[id]
    const known = report && w.time - report.at <= 7 * DAY && (!w.range?.adaptive || site.at-report.at<=DAY)
    const checkAgain=trusted && known && !report.surplus && w.time-report.at>=2*DAY
    if (!checkAgain && w.exchange.informed && (known ? !report.surplus : !early && c.ledger.leanStreak < 2)) continue
    const steps = returnSteps(site, c)
    const informed=w.subsistence && known && report.surplus && c.food>0
    const rescue=trusted || urgent && known && report.surplus && partners(w,c.id,+id)
    if(w.campNetwork && early){
      const km=walkKm(w,c,site)
      if(km>corridorKm || (c.food<=0 && km>10))continue
    }else if (steps > (informed?60:52) || (w.community && c.food<=0 && steps>(trusted?10/w.region.km:rescue?36:24))) continue
    // Do not wait for an empty pantry if a recent report makes a longer
    // journey worth trying. The traveller still has to find a willing host.
    const allied=prepare && partners(w,c.id,+id) && (informed || historyEffect(w,c.id,+id)>0)
    const ahead=w.campNetwork && early && falling(c)
    const lead=ahead ? 4 : allied ? 6 : advance && (informed || partners(w,c.id,+id)) ? 3.5 :
      logistics && known && report.surplus ? 2.5 : w.community ? 1.5 : 0.5
    // Budget one round trip, rest and a half-day margin. A known location
    // may now be empty. A hostile encounter suppresses anticipatory trips.
    if (early && (outlook > lead + (w.campNetwork?walkKm(w,c,site)/24:steps/DAY) || historyEffect(w,c.id,+id) < 0)) continue
    const score = steps - (trusted?8:0) - (known && report.surplus ? 15 : 0) - historyEffect(w, c.id, +id) * 12
    if (score < cost) {
      cost = score
      best = { host: +id, x: site.x, z: site.z }
      if(trusted)best.relief=true
      if(allied && outlook>3.5+steps/DAY)best.preventive=true
      if(w.range?.adaptive && known && report.surplus)best.informed=true
    }
  }
  if (!best) return
  if(w.campNetwork && early && outlook>=1)w.campNetwork.early++
  if(best.relief)w.onChain?.('helpDepartures')
  if(best.preventive)w.competition.earlyAsks++
  if(w.range?.adaptive && best.informed)
    w.range.stats.informedTrips++
  if(w.community && c.food<=0)w.community.stats.emergencyTrips++
  const wood = c.wood >= 4 ? 1 : 0
  c.wood -= wood
  c.water -= 3
  p.flask = 3
  p.provisions = withdraw(c, Math.min(dayFood / 2, Math.floor(totalKcal(c.diet.stock) / c.size)))
  p.rations = totalKcal(p.provisions) / dayFood
  p.errand = { ...best, wood, until: w.time + 48, need: clamp(1 - c.food / c.size) }
  if(urgent){
    p.errand.urgent=true
    w.winter.stats.urgentTrips++
  }
  if (early) {
    if(w.foodAccess && outlook>=1)w.foodAccess.earlyTrips++
    if(w.subsistence && c.food>0)w.subsistence.stats.earlyRequests++
    p.errand.early = true
    p.errand.need = clamp(1 - Math.max(0, outlook - returnSteps(best,c) / DAY))
    const r = w.resilience.stats
    r.supportAttempts = (r.supportAttempts || 0) + 1
  }
  p.trek = { x: best.x, z: best.z }
  p.untilTrek = p.errand.until
  c.lastRequest = c.contacts[best.host].asked = w.time
  w.exchange.stats.trips++
  note(w, p, 'outbound', 'Seeking help from another camp', log)
}

function turnBack(p) {
  p.errand.back = true
  p.trek = null
  p.returning = true
}
function ask(w, p, host, q, log) {
  const m = p.errand, s = w.exchange.stats
  const to = p.tribe, from = host.id
  const recipient = link(w, to, from), donor = link(w, from, to)
  turnBack(p)
  if (w.exchange.informed) hearReport(w, p, host)
  s.requests++
  if (m.early) {
    const r = w.resilience.stats
    r.supportAsks = (r.supportAsks || 0) + 1
  }
  const kin = w.campNetwork ? relatives(w.people,p,q) : p.parents.includes(q.id) || q.parents.includes(p.id) || p.parents.some(i => q.parents.includes(i))
  if (kin) s.kinRequests++
  // A research arm also permits the host to open its own on-site cache.
  // Never count a distant cache or another camp's stock.
  const stores = w.region ?? w.provisioning
  const cache = (w.community || w.exchange.openCache || m.early) && stores?.caches?.find(a =>
    a.owner === host.id && a.x === host.x && a.z === host.z)
  // Protect 1.5 days at the host's recently observed burn rate. Never
  // pledge a remote cache. The donor still decides whether to give.
  const reserve=w.campNetwork ? Math.max(donorReserve(w,host),
    Math.ceil(host.size*(host.outlook?.perPerson??dayFood)*(2+Math.min(2,host.outlook?.gap??0)))) : donorReserve(w,host)
  const spare = totalKcal(host.diet.stock) + (cache ? totalKcal(cache.stock) : 0) -
    reserve
  if (spare < dayFood / 2) {
    s.unavailable++
    note(w, p, 'shortage', 'Neighbors had no surplus', log)
    return
  }
  const trade = m.wood && host.wood < 8
  const prior = w.community ? clamp(obligation(w,from,to)/(2*dayFood)) : recent(w, donor.help)
  if (prior) s.earlierHelp++
  const hostility = Math.max(recent(w, donor.attack), recent(w, donor.raid))
  const trust=w.campNetwork ? Math.max(prior,clamp((q.bonds[p.id]||0)/60)) : prior
  const chance = grantChance(w.exchange.reciprocity, trust, m.need, q.genes.empathy, +kin, hostility, +trade)
  if (rand(w.exchange) >= chance) {
    recipient.refusal = w.time
    s.refused++
    note(w, p, 'refusal', 'Request declined', log)
    return
  }
  if (trade) {
    host.wood++
    m.wood = 0
    s.woodTraded++
    s.trades++
    recipient.trade = donor.trade = w.time
  } else {
    s.gifts++
    if (prior) s.returnedGifts++
    if (w.community) m.gift=true
    else recipient.help = w.time
  }
  const amount = Math.min(spare, w.range?.logistics ? cacheCapacity(p) : 4 * dayFood)
  const freshSurplus = Math.max(0, totalKcal(host.diet.stock) - reserve)
  p.loot = withdraw(host, Math.min(amount, freshSurplus))
  if (cache && totalKcal(p.loot) < amount) {
    const extra = draw(cache.stock, amount - totalKcal(p.loot))
    stores.retrieved += totalKcal(extra)
    s.cacheKcal = (s.cacheKcal || 0) + totalKcal(extra)
    if(w.foodAccess && extra.length>9)p.loot[9]??=0
    for (let i = 0; i < extra.length; i++) p.loot[i] += extra[i]
  }
  m.kcal = totalKcal(p.loot)
  s.sent += m.kcal
  if(w.campNetwork && m.kcal){
    w.campNetwork.donations++
    ;(host.aidWindows??=[]).push(w.time+7*DAY)
  }
  p.load = m.kcal / dayFood
  p.cargo = 'aid'
  p.bonds[q.id] = Math.min(100, (p.bonds[q.id] || 0) + 15)
  const text = trade ? 'Exchanged firewood for food' : 'Received food from neighbors'
  remember(w, p, text, 0.45)
  note(w, p, trade ? 'barter' : 'gift', text, log)
}

export function lostShipment(w, p) {
  if (!p.errand.back) w.exchange.stats.missed++
  w.exchange.stats.lost += p.errand.kcal ?? 0
  p.errand = null
  p.load = 0
  p.cargo = null
}

// Called after the ordinary danger check. Time, weather, walking, sleep,
// injury and starvation continue to apply on both legs.
export function courier(w, p, c, alive, log) {
  const m = p.errand, s = w.exchange.stats
  if (!m.back && (!p.trek || w.time >= m.until)) {
    s.missed++
    turnBack(p)
    note(w, p, 'missed', 'Returned without reaching a host', log)
  }
  if (m.back && dist(c,p) < 5) {
    returnRations(c, p)
    c.water = Math.min(110, c.water + p.flask)
    c.wood = Math.min(30, c.wood + m.wood)
    if (m.kcal) {
      const empty=w.campNetwork && !totalKcal(c.diet.stock)
      const accepted = totalKcal(deposit(c, p.loot))
      if(w.campNetwork && accepted && !empty)w.campNetwork.relief++
      if(m.gift)deliveredGift(w,c.id,m.host,accepted)
      if(w.competition && accepted){
        if(m.preventive){w.competition.earlyLoads++;w.competition.earlyKcal+=accepted}
        if(Math.floor(w.time/DAY)%365>=275){
          w.competition.winterLoads++
          w.competition.winterAid+=accepted
        }
      }
      s.delivered += accepted
      s.lost += m.kcal - accepted
      if (accepted) {
        if (m.early) {
          const r = w.resilience.stats
          r.supportDelivered = (r.supportDelivered || 0) + accepted
          r.supportArrivals = (r.supportArrivals || 0) + 1
        }
        if(m.relief){
          w.onChain?.('helpReceived')
          w.onChain?.('helpKcal',accepted)
        }
        if(m.urgent){
          w.winter.stats.urgentArrivals++
          w.winter.stats.urgentDelivered+=accepted
        }
        s.deliveries++
        note(w, p, 'arrival', 'Brought food from neighbors', log)
        shareMeal(w, c, alive)
      }
    }
    p.flask = p.load = 0
    p.loot = p.errand = p.cargo = null
    p.returning = false
    p.action = 'home'
    p.reason = 'Returned to the hearth'
    return
  }
  if (p.thirst > 54 && p.flask) {
    p.thirst = 0
    p.flask--
  }
  if (p.hunger > 53 && p.rations) eat(c, p, true)
  if (p.energy < 20) {
    p.action = 'sleep'
    p.reason = 'Resting on the trail'
    p.energy = Math.min(100, p.energy + (p.body?.recovery ?? 19))
    return
  }
  p.action = m.back ? (m.kcal ? 'home' : 'return') : 'request'
  p.reason = m.back ? (m.kcal ? 'Carrying food from neighbors' : 'Returning to camp') : 'Seeking help from another camp'
  const pace = (p.body?.pace ?? 2.6) * (p.wound > w.time ? 0.65 : 1) *
    (p.load || m.wood ? p.body?.loaded ?? 0.86 : 1)
  move(p, m.back ? c : m, w.metricWalking ? travelPace(w,p)*(m.wood && !p.load ? .86 : 1) : pace)
  if (m.back || dist(p,m) > 4) return
  const host = w.tribes[m.host]
  if (!host?.size || dist(p,host) > 5 || (w.resilience?.support && host.relocation)) return
  const q = alive.find(a => a.tribe === m.host && !a.died && a.hp > 0 && !a.raiding &&
    w.time - a.born >= 16 * yearHours(w) && dist(p,a) < 4)
  if (q) ask(w, p, host, q, log)
}
