import {visibleGame,hunterPreference,recordSearch} from './foragingRisk.js'
import {contested} from './habitat.js'
import { passDeer } from './bottlenecks.js'
import { terrain, screened } from './herds.js'
import { partners as allied } from './alliances.js'
import { tripRate } from './access.js'
import { portableKg, fieldMeatKcal } from './calibration.js'
import { dist, clearPath, clamp, returnSteps, passable } from './island.js'
import { yearHours } from './species.js'

export function annualStudy(cycle) {
  return {
    winter: cycle !== 'calendar',
    winterGrazed: 0,
    winterGrowth: 0,
    hunting: cycle === 'full' || cycle === 'hunt',
    logistics: cycle === 'full' || cycle === 'haul',
    kinship: cycle === 'full' || cycle === 'packs',
    tracks: 0,
    pursuits: 0,
    ambushes: 0,
    teamAttempts: 0,
    teamKills: 0,
    trips: 0,
    porters: 0,
    deliveredKg: 0,
    transitLoss: 0,
    stranded: 0,
    spillKcal: 0,
    driedKcal: 0,
    campMeatWaste: 0,
    carryHours: 0,
    carryDistance: 0,
    cuttingHours: 0,
    pairings: 0,
    widowed: 0,
    newPacks: 0,
    nextPack: 2,
    noMateDays: 0,
  }
}

export function huntable(w, a) {
  // Headless diagnostic for the zero human deer harvest bound.
  if(w.deerRest && a.kind===0)return false
  return !a.dead && !!a.profile.party && (a.adult(w.time) ||
    (!!w.frontier && a.kind<2 && !a.dependent(w.time)))
}

// A hunter can follow fresh tracks or a partner in sight. Once contact is
// lost the target is a fixed point, never a reference to an invisible animal.
export function quarryFor(w, p, alive, local, visibility, patches) {
  const now = w.time,
    camp = w.tribes[p.tribe]
  if (p.trail?.until < now || (p.trail && dist(p, p.trail) < 0.7)) p.trail = null
  const join = new Set()
  const helpers=w.riverFood?new Map():null
  let partners = 0
  for (const q of alive) {
    if (
      q === p ||
      q.died ||
      !allied(w,q.tribe,p.tribe) ||
      q.load ||
      q.energy < 25 ||
      q.skills.spear < 0.08 ||
      dist(q, p) > 8 ||
      !clearPath(p, q)
    )
      continue
    partners++
    if (q.action === 'hunt' && q.hunting){
      join.add(q.hunting)
      if(helpers && q.stamina>=25 && q.thirst<65 && !q.ill)
        helpers.set(q.hunting,(helpers.get(q.hunting)??0)+carryingLimit(q))
    }
  }
  let best,
    score = 0,
    sign, encounter
  for (const a of local) {
    if (!huntable(w,a) || (w.handSpears && a.kind===9)) continue
    const gap = dist(p, a)
    if(w.recovery && a.kind===0 && gap<visibility && gap>visibility*.5 &&
       a.shelter?.until>now && dist(a,a.shelter)<1 && terrain(w,a)===0){
      w.recovery.coverSkips++
      continue
    }
    if(w.crossing && a.kind===0 && gap<visibility && gap>visibility*.68 &&
        a.waryUntil>now && terrain(w,a)===0){
      w.crossing.refugeScreens++
      continue
    }
    if (gap >= visibility || a.flee > now || !clearPath(p, a)) {
      if (a.print && a.print.at > now - 5 && dist(p, a.print) < 3 && clearPath(p, a.print))
        sign = a.print
      continue
    }
    if(screened(w,a,gap,visibility))continue
    if(w.adaptation?.view && a.kind<2 && !visibleGame(w,p,a,gap,patches))continue
    if(w.adaptation?.diet && a.kind<2 && !encounter)encounter=a
    if(w.limits?.hunt && a.kind===0 && passDeer(w,camp,a,p))continue
    const team = join.has(a.uid) || (w.subsistence && p.drive?.until>now && p.drive.uid===a.uid && partners+1>=a.profile.party)
    if (a.profile.party > partners + 1 && !team) continue
    if(w.habitat?.space && a.kind<2 && !team && contested(w,p,a,local,false))continue
    const preference=w.adaptation?.choice && a.kind<2 ? hunterPreference(w,p,a,local) : 1
    if(!preference)continue
    const value =
      ((team ? 2 : 1) * (p.trail?.uid === a.uid ? 1.5 : 1) * Math.min(16, a.profile.meat)) /
      ((gap + 3 + dist(a, camp) * 0.4) * (1 + a.profile.risk))
    // Rank by a feasible first load, including the walk home. Later loads
    // require another actual trip. A sighting is not a guaranteed kill.
    const yieldKg = w.access?.people ? portableKg(w,a) : 0
    const load = w.access?.people ? Math.min(carryingLimit(p), yieldKg) : 0
    const dressing = w.frontier && yieldKg>20 ? (yieldKg>65 ? 2 : 1) : 0
    const benefit = w.access?.people
      ? tripRate(
          w,
          p,
          camp,
          a,
          load * fieldMeatKcal,
          (a.profile.party >= 3 ? 3 : 2) + dressing + Math.ceil(load / (2 + 2 * p.genes.dexterity)),
          1 + (1.6 * load) / (p.body?.mass ?? 60),
        )
      : 0
    // Count only visible hunters already committed to this animal.
    // Discount a potential second load for field loss and coordination.
    const extra=helpers && load?Math.min(load,yieldKg-load,helpers.get(a.uid)??0)/load:0
    let reward=w.riverFood ? 1+.6*extra : team?2:1
    // Rank observed game by past camp strikes, including misses. A
    // four-strike prior prevents a single failure from excluding a species.
    const record=w.foodAccess && camp.huntRecord?.[a.kind]
    if(record)reward*=clamp((record.wins+1)/(.25*(record.tries+4)),.5,1.5)
    const rank = w.access?.people
      ? (benefit * reward * (p.trail?.uid === a.uid ? 1.5 : 1)) / (1 + a.profile.risk)
      : value
    if (rank*preference > score) {
      best = a
      score = rank*preference
    }
  }
  if(w.adaptation?.diet && now%24>=6 && now%24<20)recordSearch(w,p,encounter)
  if (best) return best
  if (!p.trail && sign && sign.at !== p.lastPrint && dist(p, sign) > 0.7) {
    p.trail = { ...sign, until: sign.at + 5 }
    p.lastPrint = sign.at
    w.fieldwork.tracks++
  }
  return null
}

// A flanker aims ahead of the observed movement. A successful ambush
// requires actual positions on opposite sides at the moment of attack.
export function approach(w, p, target, alive) {
  const was = p.trail?.uid === target.uid
  if (!was) w.fieldwork.pursuits++
  p.trail = { uid: target.uid, x: target.x, z: target.z, until: w.time + 6 }
  if (dist(p, target) < 2.5) return target
  const other = alive.find(
    (q) =>
      q !== p &&
      !q.died &&
      allied(w,q.tribe,p.tribe) &&
      q.action === 'hunt' &&
      q.hunting === target.uid &&
      q.id < p.id &&
      dist(q, p) < 9 &&
      clearPath(q, p),
  )
  if (!other) return target
  const gap = dist(other, target) || 1
  const flank = {
    x: target.x + ((target.x - other.x) * 1.25) / gap,
    z: target.z + ((target.z - other.z) * 1.25) / gap,
  }
  if (!passable(flank.x, flank.z) || !clearPath(p, flank)) return target
  p.reason = 'Moving into ambush'
  return flank
}
export function encircled(party, target) {
  return party.some((a) =>
    party.some(
      (b) => (a.x - target.x) * (b.x - target.x) + (a.z - target.z) * (b.z - target.z) < -0.05,
    ),
  )
}

export function carryingLimit(p) {
  const mass = p.body?.mass ?? 60
  const fraction = 0.12 + 0.1 * (p.body?.power ?? p.genes.strength) + (p.know?.carrier ? 0.04 : 0)
  return Math.max(2, Math.floor(mass * fraction * clamp(p.energy / 60, 0.55, 1)))
}
export function cuttingTime(p, carcass) {
  return Math.ceil(Math.min(carryingLimit(p), carcass.available) / (2 + 2 * p.genes.dexterity))
}

// Reports spread only between people within earshot. A carrier can bring
// the location to the hearth, allowing a return trip before the carcass expires.
export function reportKill(w, p, site, alive) {
  const note = {
    x: site.x,
    z: site.z,
    uid: site.uid,
    expires: site.expires,
    remaining: site.available ?? site.remaining,
  }
  p.killSite = note
  let remaining = site.available ?? site.remaining
  for (const q of alive) {
    if (remaining <= 0) break
    if (
      q.died ||
      q === p ||
      !allied(w,q.tribe,p.tribe) ||
      q.load ||
      q.killSite?.uid === site.uid ||
      w.time - q.born < 12 * yearHours(w) ||
      dist(q, p) > 6 ||
      !clearPath(p, q)
    )
      continue
    if (w.chain?.haul && (w.time-q.born < 16*yearHours(w) || q.ill || q.due ||
        q.errand || q.trek || q.returning || q.wound>w.time || q.stamina<35 ||
        q.energy<30 || q.hunger>75 || q.thirst>70 || q.killSite?.expires>w.time)) continue
    q.killSite = { ...note }
    if (w.chain?.haul) q.killSite.porter=true
    remaining -= carryingLimit(q)
    w.fieldwork.porters++
  }
}
export function recallKill(w, p, c, visibility) {
  const site = p.killSite
  if (!site) return
  const distance = dist(p, site)
  const pace = p.body?.pace ?? 2.6
  const cutting = w.access?.people
    ? Math.ceil(Math.min(site.remaining, carryingLimit(p)) / (2 + 2 * p.genes.dexterity))
    : 1
  const hours = distance / pace + cutting + returnSteps(site, c) / (pace * 0.8)
  if (site.expires <= w.time + hours) {
    p.killSite = null
    return
  }
  if (distance >= visibility || !clearPath(p, site)) return site
  const meat = w.carcasses.find((a) => a.uid === site.uid && a.available)
  if (!meat) p.killSite = null
  return meat
}

export function checkLoad(w, p) {
  if (p.cargo !== 'meat' || p.freshUntil > w.time) return
  w.fieldwork.transitLoss += p.load
  p.load = 0
  p.cargo = null
  p.freshUntil = null
  p.killSite = null
}
