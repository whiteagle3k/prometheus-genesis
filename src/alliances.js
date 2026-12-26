import { leanSeason } from './winterAccess.js'
import { riskDays } from './foodOutlook.js'
import { DAY, yearHours } from './species.js'
import { dist, returnSteps } from './island.js'
import { foodSecurity } from './provisioning.js'

export function alliances() {
  return {
    ties: {},
    stats: {
      agreements: 0,
      reports: 0,
      jointHunts: 0,
      jointKills: 0,
      stays: 0,
      guests: 0,
      returns: 0,
      absorbed: 0,
      earlyMergers: 0,
    },
  }
}

const pair = (a, b) => (a < b ? a + '/' + b : b + '/' + a)
export function partners(w, a, b) {
  return a === b || !!(w.alliances?.ties[pair(a, b)]?.until > w.time)
}

export function breach(w, a, b) {
  if (!w.alliances) return
  const tie = w.alliances.ties[pair(a, b)]
  if (tie) {
    tie.until = 0
    tie.last = null
    tie.avoid = w.time + 14 * DAY
  }
}

// Meetings at a hearth on two different days, or a previous gift and
// a meeting. Persist only observations, never a reference to a remote stock.
export function welcome(w, p, q) {
  const a = p.tribe,
    b = q.tribe
  const tie = (w.alliances.ties[pair(a, b)] ??= {})
  if (tie.avoid > w.time) return
  const year = yearHours(w)
  const gift = Math.max(
    w.exchange.ties[a + '/' + b]?.help ?? -Infinity,
    w.exchange.ties[b + '/' + a]?.help ?? -Infinity,
  )
  const active = tie.until > w.time
  if (
    active ||
    w.time - gift < year ||
    (tie.last != null && w.time - tie.last >= DAY && w.time - tie.last <= year)
  ) {
    if (!active) w.alliances.stats.agreements++
    tie.until = w.time + year
  }
  if (tie.last == null || w.time - tie.last >= DAY) tie.last = w.time
  const host = w.tribes[b]
  const news = p.provisionNews
  if (!news || !partners(w, a, b)) return
  news.x = host.x
  news.z = host.z
  news.invited = host.food >= host.size && host.water >= host.size && host.size < 18
  if(w.winter && news.invited)news.seats=Math.floor(Math.min(18,host.water)-host.size)
  // A hunter marks the last sighting, not the current position of a herd.
  if (host.game && w.time - host.game.at < 2 * DAY) news.game = { ...host.game }
}

export function huntingGround(w, p, c, prey) {
  if (prey) p.game = { at: w.time, x: prey.x, z: prey.z }
  if (p.game && dist(p, c) < 5) {
    if (!c.game || c.game.at < p.game.at) c.game = p.game
    p.game = null
  }
  if (
    prey ||
    p.trek ||
    p.returning ||
    p.load ||
    p.energy < 35 ||
    p.skills.spear < 0.08 ||
    c.food >= c.size ||
    !c.provisionNews
  )
    return
  for (const r of Object.values(c.provisionNews)) {
    if (
      r.game &&
      partners(w, c.id, r.donor) &&
      w.time - r.game.at < 3 * DAY &&
      dist(c, r.game) < 34 &&
      dist(p, r.game) > 4 &&
      (!r.scout || r.scout === p.id + 1)
    ) {
      r.scout = p.id + 1
      return r.game
    }
  }
}

const free = (p, c) =>
  !p.errand &&
  !p.load &&
  !p.trek &&
  !p.provisions &&
  !p.settling &&
  !p.returning &&
  !p.raiding &&
  dist(p, c) <= 7

// Affiliation follows the travelling household. Changing camps carries no
// pantry. The host now has more mouths to feed and more workers on arrival.
export function hospitality(w, living, relocate) {
  const s = w.alliances.stats,
    year = yearHours(w)
  const visits = new Map()
  for (const p of living)
    if (p.stay && !p.passage) {
      const key = p.stay.party
      if (!visits.has(key)) visits.set(key, [])
      visits.get(key).push(p)
    }
  for (const group of visits.values()) {
    const first = group[0],
      { home, until } = first.stay
    const host = w.tribes[first.tribe],
      base = w.tribes[home]
    if(first.stay.seasonal){
      for(const p of group)if(dist(p,host)<=5){
        if(!p.stay.arrived){
          p.stay.arrived=w.time
          w.winter.stats.guestArrivals++
        }
        w.winter.stats.guestDays++
      }
    }
    if (host.relocation || base.relocation) continue
    if (base.size && w.time < until && partners(w, home, host.id)) continue
    // An abandoned home cannot be resurrected. Allow a grace period
    // to regroup, then settle locally if the return route has been lost.
    if (base.size && w.time < until + 14 * DAY) {
      if (
        base.size + group.length > 18 ||
        returnSteps(base, host) > 52 ||
        !group.every((p) => free(p, host))
      )
        continue
      if(first.stay.seasonal)w.winter.stats.guestReturns+=group.length
      relocate(group, host, base)
      s.returns++
      if(first.passage)continue
    } else s.absorbed++
    for (const p of group) {
      delete p.stay
      p.lastStay = w.time
    }
  }
  for (const c of w.tribes) {
    // At a lean-season warning, visiting households can accept a dated
    // invitation before a final crisis. A surplus lead alone is insufficient.
    const warning=w.foodAccess && c.outlook?.recent<.9 && riskDays(w,c)<3
    const seasonal=w.winter && c.size>=4 && (warning || (leanSeason(w) && riskDays(w,c)<2))
    if (
      c.relocation || c.size < 4 ||
      !c.provisionNews ||
      (!seasonal && foodSecurity(w, c) >= 0.75) ||
      w.time - c.lastStay < 7 * DAY
    )
      continue
    const reports = Object.values(c.provisionNews)
      .filter((r) => r.invited && w.time - r.at <= 7 * DAY && partners(w, c.id, r.donor) &&
        (!seasonal || (r.surplus && r.seats>0)))
      .sort((a, b) => b.at - a.at)
    if (!reports.length) continue
    const members = living.filter((p) => p.tribe === c.id)
    if (members.some((p) => p.stay || p.passage)) continue
    const adults = members.filter((p) => w.time - p.born >= 18 * year)
    if (adults.length < 3) continue
    const children = (p) =>
      members.filter((q) => (seasonal ? (q.guardian??q.parents[0]) : q.parents[0]) === p.id && w.time - q.born < 12 * year)
    const candidates = adults.filter(
      (p) => free(p, c) && !(w.time - p.lastStay < 14 * DAY) && p.hp > 40,
    )
    candidates.sort((a, b) => children(b).length - children(a).length)
    for (const r of reports) {
      const host = w.tribes[r.donor]
      if (host.relocation || !host.size || host.x !== r.x || host.z !== r.z || returnSteps(r, c) > (w.foodAccess && seasonal ? 52 : 35)) continue
      const parent = candidates.find(
        (p) =>
          children(p).every((q) => free(q, c) && (!w.foodAccess || w.time-q.born>=year/2 ||
            (p.lactatingUntil>w.time && p.hunger<70 && !p.ill))) &&
          children(p).length + 1 <= Math.min(18 - host.size, c.size - 3, seasonal?r.seats:18),
      )
      if (!parent) continue
      if(w.crossing && children(parent).filter(p=>w.time-p.born<3*year).length>1)continue
      const group = [parent, ...children(parent)]
      const stay = {
        home: c.id,
        party: parent.id,
        until: w.time + Math.max(14 * DAY, Math.round(year / 8)),
      }
      if(seasonal){
        if(w.foodAccess && group.some(q=>w.time-q.born<year/2))w.foodAccess.milkVisits++
        stay.seasonal=true
        stay.until=w.time+21*DAY
        w.winter.stats.winterParties++
        w.winter.stats.winterGuests+=group.length
      }
      for (const p of group) p.stay = { ...stay }
      relocate(group, c, host)
      s.stays++
      s.guests += group.length
      c.lastStay = w.time
      r.invited = false
      break
    }
  }
}
