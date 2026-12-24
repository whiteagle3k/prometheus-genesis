import { hearthReport } from './community.js'
import { leaderOf, hostile, reserveProvider } from './bands.js'
import { welcome } from './alliances.js'
import { hearReport } from './exchange.js'
import { DAY, yearHours } from './species.js'
import { dist, returnSteps } from './island.js'
import { depart } from './encounters.js'

// Pedigrees stay in the world after death. Unknown founders are assumed unrelated.
export function relatives(people, p, q) {
  const line = (a) => [a.id, ...a.parents, ...a.parents.flatMap((id) => people[id]?.parents ?? [])]
  const maternal = line(p)
  return line(q).some((id) => maternal.includes(id))
}
export function mature(w, p) {
  const age = (w.time - p.born) / yearHours(w)
  return !p.died && age >= 18 && age < (p.sex ? 40 : 54)
}
export function meet(w, p, q) {
  if (p.tribe === q.tribe || p.raiding || q.raiding || !mature(w, p) || !mature(w, q)) return
  const site = w.tribes[q.tribe]
  if (dist(p, site) > 7 || dist(q, site) > 7) return
  if (w.exchange?.informed) hearReport(w, p, site)
  if (w.alliances) welcome(w,p,q)
  const contacts = (w.tribes[p.tribe].contacts ??= {})
  contacts[q.tribe] = { ...(w.community ? contacts[q.tribe] : {}), at: w.time, x: site.x, z: site.z }
  if(w.bands?.reports){
    const address=contacts[q.tribe]
    address.reported=w.time
    address.space=hearthReport(w,site).space
  }
  if (p.sex === q.sex || relatives(w.people, p, q)) return
  if(w.bands && p.visit===q.tribe && p.trek){
    p.lastContact={camp:q.tribe,at:w.time,person:q.id}
    q.lastContact={camp:p.tribe,at:w.time,person:p.id}
  }
  if(w.community && p.visit===q.tribe && p.trek && p.pairVisitAt!==p.visited) {
    p.pairVisitAt=p.visited
    w.community.stats.visitingPairs++
  }
  if ((w.households?.local || w.community) && !(w.bands && p.visit===q.tribe && p.trek)) p.lastContact = { camp:q.tribe, at:w.time }
  q.bonds[p.id] = Math.min(100, (q.bonds[p.id] || 0) + 1)
  if (p.visit === q.tribe && p.trek) {
    p.bonds[q.id] = Math.min(100, (p.bonds[q.id] || 0) + 2)
    q.bonds[p.id] = Math.min(100, q.bonds[p.id] + 2)
  }
}
// A known hearth is a location, not a live feed of the other camp's residents.
// One visitor leaves at a time, carrying the same rations as other travellers.
export function visit(w, c, members) {
  // Scale the interval between opportunities, never travel or the carried ration.
  const month = Math.round(yearHours(w) / 12)
  const quarter = Math.round(yearHours(w) / 4)
  const guide=w.bands && leaderOf(w,c)
  const directed=guide && dist(guide,c)<6 && !guide.ill
  const gap=directed ? Math.round(yearHours(w)/24) : month
  const shorter = (w.provisioning || w.bands) && !w.yearDays
  if (
    !c.contacts ||
    members.some((p) => p.visit != null && p.trek) ||
    c.food < c.size + 2 ||
    c.water < 6 ||
    w.time - (c.lastVisit ?? 0) < (directed ? gap : shorter ? month : 28 * DAY)
  )
    return
  const seeking=p=>!members.some(q=>q.sex!==p.sex && mature(w,q) && !relatives(w.people,p,q))
  const ready = members.filter(
    (p) =>
      mature(w, p) &&
      (!w.bands || !reserveProvider(w,p,c)) &&
      !p.stay &&
      !p.due &&
      !p.load &&
      !p.ill &&
      !p.settling &&
      !p.returning &&
      !p.trek &&
      p.hp > 70 &&
      p.energy > 45 &&
      dist(p, c) < 5 &&
      (!w.community || (!p.errand && !p.expedition && !p.gatherTrip && !(p.wound>w.time) && !(p.stamina<35))) &&
      w.time - (p.visited ?? 0) > (shorter ? quarter : w.community && seeking(p) ? 42*DAY : 90 * DAY) &&
      !members.some((q) => q.parents[0] === p.id && w.time - q.born < 8 * yearHours(w)),
  )
  if (!ready.length) return
  const single = (p) =>
    !members.some(
      (q) =>
        p.sex !== q.sex && mature(w, q) && !relatives(w.people, p, q) && (p.bonds[q.id] || 0) > 5,
    )
  const reunion=p=>w.community && single(p) && p.lastContact &&
    w.time-p.lastContact.at<yearHours(w) && c.contacts[p.lastContact.camp]?1:0
  ready.sort((p, q) => Number(single(q)) - Number(single(p)) || reunion(q)-reunion(p) ||
    (p.visited ?? 0) - (q.visited ?? 0))
  const p = ready[0]
  if (!single(p) && w.time - (c.lastVisit ?? 0) < (shorter ? quarter : 90 * DAY)) return
  // Fixed settlements on the short calendar can be revisited across
  // multiple winters. A report never reveals who still lives there.
  const memory = (shorter ? 5 : 1) * yearHours(w)
  const preferred = (w.households?.local || w.community) && p.lastContact && w.time-p.lastContact.at<memory && single(p)
    ? p.lastContact.camp : -1
  const route = Object.entries(c.contacts)
    .filter(
      ([id, s]) =>
        (!w.bands || !hostile(w,c.id,+id)) &&
        +id !== c.id && w.time - s.at < memory && dist(s, c) > 10 && returnSteps(s, c) <= 52,
    )
    .sort((a,b)=>Number(+b[0]===preferred)-Number(+a[0]===preferred) ||
      (a[1].tried ?? 0) - (b[1].tried ?? 0))[0]
  if (!route) return
  const [id, s] = route
  depart(w, p, c, s, false)
  if (!p.trek) return
  if(directed){
    w.bands.stats.initiatives++
    c.guide.visit={at:w.time,person:p.id,host:+id}
  }
  if(w.community && +id===preferred) w.community.stats.repeatVisits++
  p.visit = +id
  p.visited = c.lastVisit = s.tried = w.time
  if (w.links) w.links.trips++
  else if(w.provisioning)w.provisioning.trips++
}
export function pairCounts(w) {
  const alive = w.people.filter((p) => mature(w, p))
  let local = 0,
    away = 0
  for (const p of alive)
    if (p.sex)
      for (const q of alive)
        if (!q.sex && !relatives(w.people, p, q)) {
          if (p.tribe === q.tribe) local++
          else away++
        }
  return { local, away }
}
