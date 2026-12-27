import {falling} from './campNetwork.js'
import { travelPace } from './walking.js'
// Residential mobility. Timing, range, carrying limits and
// choice weights are scenario assumptions, separate from the regional model.
import { dist, move, returnSteps } from './island.js'
import { dayFood, draw, eat, returnRations, totalKcal, withdraw } from './nutrition.js'
import { regionalDestination, scout } from './seasons.js'
import { cacheCapacity } from './cacheTrips.js'
import { riskDays, onSiteDays } from './foodOutlook.js'
import { DAY, season, YEAR, yearHours } from './species.js'

export const seasonalRules = () => ({ moves: 0, moveHours: 0, bySeason: [0, 0, 0, 0], cancelled: 0 })

// Use the existing field survey, but a distant observer has to return before
// the household can use their report. No live lookup of distant prey or food.
function observe(w, p, c) {
  if (dist(p,c) < 5) {
    if (p.siteNotes) {
      const reports = c.reports ??= {}
      for (const [site, report] of Object.entries(p.siteNotes))
        if (report.at > (reports[site]?.at ?? -1)) reports[site] = report
      delete p.siteNotes
    }
  } else if (c.known.length && w.time - p.born >= 14 * yearHours(w)) {
    // Nearby residents need not re-survey the home site. Respect the
    // existing observation window for reports already shared at the hearth.
    const known = []
    for (const index of c.known) {
      const site = w.sites[index]
      if (Math.abs(site.x-p.x)>9 || Math.abs(site.z-p.z)>9 ||
          c.reports?.[index]?.at > w.time-7*DAY || dist(c,site)<14) continue
      known.push(index)
    }
    if (!known.length) return
    const notes = p.siteNotes ?? {}
    const survey = {id:c.id, known, reports: notes}
    scout(w,p,survey)
    if (survey.scanned) p.siteNotes = notes
  }
}

function occupied(w,c,site) {
  return w.tribes.some(other => other !== c && other.size && (
    dist(other,site) < 16 || (other.outpost && dist(other.outpost,site) < 12) ||
    (other.relocation && !other.relocation.returning && dist(w.sites[other.relocation.site],site) < 16)
  ))
}

function selectSite(w,c,urgent) {
  if (!c.reports) return
  const home = w.sites.find(s => s.x === c.x && s.z === c.z)
  if (!home) return
  const survey = {known:[home.index]}
  scout(w,c,survey)
  const here = c.reports[home.index] = survey.reports[home.index]
  if (w.persistence?.mobility) return regionalDestination(w,c,urgent)
  const winter = season(w) === 3
  const value = r => winter ? r.hardy + r.value * 0.25 : r.value
  let score = value(here) * (urgent ? 0.8 : 1.25)
  let best
  for (const [index,r] of Object.entries(c.reports)) {
    const site = w.sites[index]
    const age = (w.time-r.at)/DAY
    if (!site || !site.spring || age > 12 || r.water < c.size || dist(site,c) < 14 || occupied(w,c,site)) continue
    const steps = returnSteps(site,c)
    if (steps > 40) continue
    const net = value(r) * (1-age/24) - steps * c.size / 48
    if (net > score) {
      best = site
      score = net
    }
  }
  return best
}

// Departing carriers can use spare carrying capacity for their own stored
// food. Retain the same four-ration cap used to admit a move. A cancelled
// move returns what's left, via the usual provisions ledger.
export function packForMove(w,c,carriers){
  const cache=w.region.caches.find(s=>s.owner===c.id && s.x===c.x && s.z===c.z)
  if(!cache)return
  for(const p of carriers){
    const limit=w.steward?Math.min(6*dayFood,cacheCapacity(p)):4*dayFood
    const used=totalKcal(p.provisions)
    const food=draw(cache.stock,Math.max(0,limit-used))
    if(w.steward)w.steward.stats.extraPacked+=Math.max(0,used+totalKcal(food)-4*dayFood)
    for(let i=0;i<food.length;i++)p.provisions[i]=(p.provisions[i]??0)+food[i]
    p.rations=totalKcal(p.provisions)/dayFood
    w.region.retrieved+=totalKcal(food)
    w.range.stats.packedKcal+=totalKcal(food)
  }
  // Update the departing camp's memory to avoid chasing its own cargo.
  const report=c.cacheReports?.find(s=>s.x===c.x && s.z===c.z)
  if(report)Object.assign(report,{at:w.time,kcal:totalKcal(cache.stock)})
}

// A week of expected losses is already estimated from observed deliveries.
// Review daily while food remains and the next two days' margin is at risk.
export function considerMove(w,c){
  if(!w.subsistence || !c.outlook || c.outlook.recent>=.9 || c.ledger.leanStreak>=2)return false
  const days=onSiteDays(w,c)
  return days>=1 && days<c.outlook.gap+(w.steward && c.outlook.strain>=7?5:2)
}

function depart(w,c,members) {
  const early=considerMove(w,c) || !!(w.campNetwork && falling(c) && onSiteDays(w,c)>.5 && riskDays(w,c)<4)
  const urgent = early || c.ledger.leanStreak >= 2 || (w.resilience?.migration && riskDays(w,c)<1)
  if (!urgent && members.some(p=>p.restUntil>w.time)) return
  // In the regional experiment review at dawn every week and respect
  // the existing residence and scarcity windows. The short calendar
  // still reviews at a seasonal boundary or after repeated shortages.
  if (w.persistence?.mobility) {
    if (!w.region.mobile || (!early && w.time % (7*DAY) !== 6) ||
        w.time - (c.relocated ?? c.founded) < (urgent ? w.campNetwork ? 10 : 18 : 55) * DAY) return
  } else if ((!urgent && w.time % (YEAR/4) >= 2 * DAY) ||
      w.time - (c.relocated ?? c.founded) < 9 * DAY) return
  if (c.outpost || members.some(p => p.expedition || p.stay || p.errand || p.raiding ||
      dist(p,c) > 14 || (p.settling && (!w.persistence?.mobility || w.time-p.born >= 3*yearHours(w))))) return
  // Infants follow their carer before they can process a settling flag.
  // Do not lead a group away while a child's mother is in a different band.
  if (w.persistence?.mobility && members.some(p => {
    if (w.time-p.born >= 3*yearHours(w)) return false
    const mother = w.people[p.parents[0]]
    if(w.foodAccess && w.time-p.born<yearHours(w)/2 && (!mother || mother.died)){
      const carer=w.people[p.guardian]
      if(!carer || carer.died || carer.tribe!==c.id || !(carer.lactatingUntil>w.time) ||
         carer.hunger>=70 || carer.ill || dist(carer,p)>5)return true
    }
    return mother && !mother.died && mother.tribe !== c.id
  })) return
  const carriers = members.filter(p => w.time - p.born >= 14 * yearHours(w) && p.hp > 35 && !p.load &&
    !p.provisions && !p.rations && !p.flask && dist(p,c) < 5)
  if (carriers.length < Math.ceil(members.length/4) || c.food > carriers.length * 4) return
  const site = selectSite(w,c,urgent)
  if (!site) return
  c.relocation = {site:site.index, start:w.time}
  if(early){
    c.relocation.early=true
    w.subsistence.stats.earlyMoves++
  }
  // The hearth stays at the old coordinates until the walk finishes. All
  // portable stock travels with living carriers, including after a save.
  for (const [i,p] of carriers.entries()) {
    const n = carriers.length - i
    if (c.diet) {
      p.provisions = withdraw(c, Math.ceil(totalKcal(c.diet.stock)/n))
      p.rations = totalKcal(p.provisions)/dayFood
    } else {
      p.rations = Math.min(c.food, Math.ceil(c.food/n))
      c.food -= p.rations
    }
    p.flask = Math.min(3, c.water, Math.ceil(c.water/n))
    c.water -= p.flask
    p.bundleWood = Math.min(1,c.wood)
    c.wood -= p.bundleWood
  }
  if(w.range?.logistics)packForMove(w,c,carriers)
  // Excess water and wood stay at the old location until the move succeeds.
  c.fire = 0
  for (const p of members) {
    p.settling = w.time - p.born >= 3 * yearHours(w)
    p.dest = p.patch = p.path = p.bed = p.work = p.trek = p.hunting = p.trail = p.killSite = null
    p.visit = null
    p.returning = false
  }
}

export function seasonalStep(w,p,c) {
  const destination = c.relocation.returning ? c : w.sites[c.relocation.site]
  if (p.thirst > 54 && p.flask >= 1) {
    p.flask--
    p.thirst = 0
  }
  if (p.hunger > 53 && p.rations) {
    if (c.diet) eat(c,p,true)
    else {
      const portion = Math.min(1,p.rations)
      p.rations -= portion
      p.hunger = Math.max(0,p.hunger - 62*portion)
    }
  }
  if (p.energy < 10 || dist(p,destination) < 3) {
    p.action = 'sleep'
    p.reason = 'Resting on the trail'
    p.energy = Math.min(100,p.energy + (p.body?.recovery ?? 19))
  } else {
    p.action = 'settle'
    p.reason = 'Moving to ' + c.name
    const loaded = p.load || p.flask || p.rations || p.bundleWood
    const pace = w.time-p.born < 12*yearHours(w) ? (w.campNetwork?1.7/w.region.km:1.65) : (p.body?.pace ?? 2.5)
    const transit = w.metricWalking && w.time-p.born >= 12*yearHours(w)
    move(p,destination,transit ? travelPace(w,p) * (loaded && !p.load ? .8 : 1) : pace * (loaded ? 0.8 : 1))
    if (loaded) p.energy = Math.max(0,p.energy-1)
  }
  return true
}

function advance(w,c,members,log) {
  const {site,start,early} = c.relocation
  const destination = w.sites[site]
  w.seasonalMoves.moveHours++
  // A rival group could have settled here since the last field report.
  // On cancellation, provisions remain on each traveller until they get home.
  if (!members.length) {
    delete c.relocation
    return
  }
  if (!c.relocation.returning && (occupied(w,c,destination) || w.time-start > 2*DAY || c.food > 0)) {
    c.relocation.returning = true
    w.seasonalMoves.cancelled++
  }
  const returning = c.relocation.returning
  if (members.some(p => dist(p,returning ? c : destination) > 4)) return
  const origin = {x:c.x,z:c.z}
  const { x, z, spring } = destination
  // Displacement is a lower bound. Measured walking, including detours
  // and a cancelled move, already contributes to walkKm and expenditure.
  const km = returnSteps(destination,c)*(w.persistence?.mobility ? w.region.km : 0.22)
  if (!returning) Object.assign(c,{x,z,spring:{...spring},relocated:w.time,wood:0,water:0})
  delete c.relocation
  for (const p of members) {
    if (c.diet) returnRations(c,p)
    else c.food = Math.min(180,c.food + (p.rations || 0))
    c.water = Math.min(110,c.water + (p.flask || 0))
    c.wood = Math.min(30,c.wood + (p.bundleWood || 0))
    delete p.bundleWood
    p.flask = p.rations = 0
    p.settling = false
    p.path = p.bed = null
  }
  if (returning) return
  if (w.persistence?.mobility) {
    w.region.moves++
    w.region.moveDays[season(w)]++
    w.region.moveKm += km
  }
  if(early)w.subsistence.stats.earlyArrivals++
  w.seasonalMoves.moves++
  w.seasonalMoves.bySeason[season(w)]++
  w.movements.push({at:w.time,kind:'seasonal',from:c.id,to:c.id,origin,destination:{x,z},
    km,ids:members.map(p=>p.id),start})
  log(w,members[0],c.name+' · seasonal move · '+km.toFixed(1)+' km','migration')
}

export function seasonalMoves(w,alive,log) {
  if (!w.seasonalMoves || !w.network || (w.yearDays === 365 && !w.persistence?.mobility)) return
  const hour = w.time % DAY
  if (hour >= 6 && hour < 20 && hour%3 === 0)
    for (const p of alive) {
      const c = w.tribes[p.tribe]
      if (!p.died && !c.relocation) observe(w,p,c)
    }
  for (const c of w.tribes) {
    if (!c.relocation && (hour !== 6 || !c.size || c.closed != null)) continue
    const members = alive.filter(p => !p.died && p.tribe === c.id)
    if (c.relocation?.support || c.assembly) continue
    if (c.relocation) advance(w,c,members,log)
    else if (members.length) depart(w,c,members)
  }
}
