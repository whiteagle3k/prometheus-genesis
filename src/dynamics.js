import { packStep } from './disturbance.js'
import { clamp, dist, rand, spot, clearPath, move, land } from './island.js'
import { DAY, yearHours, month, firstOfMonth, season } from './species.js'

export const dynamicModes = [
  'wildlands',
  'fixedTerritory',
  'stablePacks',
  'fixedDiet',
  'siteFaithful',
]
export const warmMonths = (w) => month(w.time, w) >= 5 && month(w.time, w) <= 9
export function dynamics(seed) {
  return {
    seed: seed ^ 0x763ab5,
    cells: {},
    events: {
      scouts: 0,
      rejoined: 0,
      mergers: 0,
      relocated: [0, 0],
      departed: [0, 0],
      failed: [0, 0],
      vacant: [0, 0],
      returned: [0, 0],
      recruited: [0, 0],
      movesKm: [0, 0],
    },
  }
}

// A circular search budget, not the measured polygon of visited points.
// Estimate encounter probability from actual search hours. Drift back
// toward the field mean in the absence of new observations.
export function updateRange(r) {
  const rate = ((r.contacts || 0) + 1) / ((r.searches || 0) + 2)
  r.encounters = 0.85 * (r.encounters ?? 0.5) + 0.15 * rate
  const offset = 0.5 - r.encounters
  r.area = clamp(201 + offset * (offset > 0 ? 218 : 170), 116, 310)
  r.searches = r.contacts = 0
}
export function patrolRadius(w, r, hungry) {
  return Math.sqrt((hungry ? (r.area ?? 201) : 35) / Math.PI) / w.region.km
}
export function observeSearch(w, a, prey) {
  if (!w.dynamics || w.links.mode === 'fixedTerritory') return
  const r = w.ranges.packs[a.pack]
  r.searches = (r.searches ?? 0) + 1
  if (prey && prey.kind !== 2) r.contacts = (r.contacts ?? 0) + 1
}

// Relative odds of boar to cervid biomass in the two seasons. A partial
// response leaves the rest to abundance, vulnerability and net return.
const seasonalOdds = Math.pow(22 / 77 / (8 / 91), 0.25)
export function dietWeight(w, kind) {
  if (!w.dynamics || w.links.mode === 'fixedDiet') return 1
  if (kind === 1) return warmMonths(w) ? seasonalOdds : 1 / seasonalOdds
  return 1
}
export function hareReach(w, a) {
  if (!w.dynamics || w.links.mode === 'fixedDiet') return 2.5
  return (warmMonths(w) ? 4 : 2.5) + 4 * clamp(1 - a.condition)
}

// Family membership stays intact during a short independent outing.
// Scouts have their own kill memory, chase target and handling clock.
export function huntingKey(a) {
  return a.scoutUntil ? 'scout-' + a.uid : a.pack
}
export function partyGroups(w, wolves) {
  const groups = new Map()
  for (const a of wolves) {
    const key = huntingKey(a)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(a)
  }
  return groups
}
function endTrip(w, a) {
  const key = huntingKey(a)
  delete w.packs.rest?.[key]
  delete w.foodWeb.outcomes?.[key]
  delete a.scoutUntil
  delete a.scoutSite
  a.dest = null
}
export function packDay(w, pack, byId) {
  const d = w.dynamics
  const families = new Map()
  for (const a of pack) {
    if (!families.has(a.pack)) families.set(a.pack, [])
    families.get(a.pack).push(a)
  }
  for (const [id, group] of families) {
    const r = w.ranges.packs[id]
    if (w.links.mode !== 'fixedTerritory') updateRange(r)
    if(w.adaptation?.pack){
      // A poor encounter history alone need not mean a food deficit.
      // Combine it with a week of observed condition in this family.
      const mean=group.reduce((v,a)=>v+a.condition,0)/group.length
      r.recentCondition=((r.recentCondition??mean)*6+mean)/7
      r.scarce=r.encounters<.35 && r.recentCondition<.85
    }
    if (w.links.mode === 'stablePacks') continue
    const paired = group.some((a) => a.partner && byId.get(a.partner)?.partner === a.uid)
    if (paired) {
      r.hadPair = true
      r.broken = null
    } else if (r.hadPair) r.broken ??= w.time
    for (const a of group) {
      if (!a.scoutUntil) continue
      if (group.length === 1 || a.seek || a.mate || a.approach) endTrip(w, a)
    }
    // A small remnant can integrate after breeder loss. Require local
    // contact for every survivor and never move dependent pups between packs.
    if (
      r.broken != null &&
      w.time - r.broken >= 7 * DAY &&
      group.length <= 3 &&
      group.every(
        (a) => !a.seek && !a.partner && !a.pregnancy && !a.dependent(w.time) && !a.scoutUntil,
      )
    ) {
      const host = pack.find(
        (b) =>
          b.pack !== id &&
          b.partner &&
          !b.scoutUntil &&
          byId.get(b.partner)?.partner === b.uid &&
          group.every((a) => dist(a, b) < 6 && clearPath(a, b)),
      )
      if (host) {
        for (const a of group) {
          a.pack = host.pack
          a.dest = null
        }
        d.events.mergers++
        continue
      }
    }
    const adults = group.filter((a) => w.time - a.born >= yearHours(w))
    if (adults.length < 3 || group.some((a) => a.scoutUntil)) continue
    const candidates = adults.filter(
      (a) =>
        !a.partner &&
        !a.pregnancy &&
        !a.mate &&
        !a.approach &&
        !a.seek &&
        a.flee <= w.time &&
        !a.pursuit &&
        adults.some((b) => b !== a && dist(a, b) < 6),
    )
    if (!candidates.length) continue
    const hungry = adults.some((a) => a.condition < 0.7)
    const scarcity=w.adaptation?.pack && r.scarce
    if (rand(d) > (warmMonths(w) ? 0.55 : 0.12) + (hungry ? 0.18 : 0) + (scarcity ? .2 : 0)) continue
    if(scarcity)w.adaptation.stats.splitHunts++
    const a = candidates[Math.floor(rand(d) * candidates.length)]
    a.scoutUntil = w.time + (scarcity ? 24 : warmMonths(w) ? 16 : 8)
    a.dest = spot(d, a, 24, 12)
    a.scoutSite = {}
    d.events.scouts++
  }
}

// Rejoining requires physical contact. No remote feeding or teleport.
export function returnScout(w, a, stride) {
  if (!a.scoutUntil || w.time < a.scoutUntil) return false
  let nearest,
    gap = Infinity
  for (const b of w.animals) {
    if (b === a || b.kind !== 7 || b.dead || b.pack !== a.pack || b.dependent(w.time)) continue
    const n = dist(a, b)
    if (n < gap) {
      gap = n
      nearest = b
    }
  }
  if (!nearest || (gap < 3 && clearPath(a, nearest))) {
    if (nearest) w.dynamics.events.rejoined++
    endTrip(w, a)
  } else packStep(w,a, nearest, stride * 1.25)
  return true
}

// Monthly occupancy of ~4 km squares. Two consecutive empty censuses
// after occupancy open one vacancy. Count settlement only after two
// occupied censuses, and local recruitment only on a subsequent birth.
const cell = (w, a) =>
  Math.floor((a.x * w.region.km) / 4) + ',' + Math.floor((a.z * w.region.km) / 4)
export function survey(w) {
  const d = w.dynamics
  if (d.started && !firstOfMonth(w)) return
  d.started = true
  const now = new Set()
  for (const a of w.animals)
    if (!a.dead && a.kind < 2) {
      const key = a.kind + ':' + cell(w, a)
      now.add(key)
      d.cells[key] ??= { kind: a.kind, absent: 0, present: 0 }
    }
  for (const [key, c] of Object.entries(d.cells)) {
    if (now.has(key)) {
      c.absent = 0
      c.present++
      if (c.vacant && c.present >= 2) {
        c.vacant = false
        c.awaiting = true
        d.events.returned[c.kind]++
      }
    } else {
      c.present = 0
      if (++c.absent === 2 && !c.vacant) {
        c.vacant = true
        c.awaiting = false
        d.events.vacant[c.kind]++
      }
    }
  }
}
export function recruitment(w, a) {
  const c = w.dynamics.cells[a.kind + ':' + cell(w, a)]
  if (c?.awaiting) {
    c.awaiting = false
    w.dynamics.events.recruited[a.kind]++
  }
}

// Natal movements are distinct from seasonal migrations. A disperser
// samples directions, then checks food and crowding only after arriving.
export function startDispersal(w, a) {
  if (
    w.links.mode === 'siteFaithful' ||
    !a.parents.length ||
    a.dispersed ||
    a.dependent(w.time) ||
    a.pregnancy ||
    a.migrating ||
    a.mate ||
    a.flee > w.time
  )
    return
  const age = (12 * (w.time - a.born)) / yearHours(w)
  const boar = a.kind === 1
  const peak = boar ? (a.sex ? 9 : 13) : 18
  if (age < peak) return
  a.dispersed = true
  const d = w.dynamics
  if (rand(d) > (boar ? (a.sex ? 0.35 : 0.75) : a.sex ? 0.12 : 0.55)) return
  const km = boar ? (a.sex ? 4.5 : 16.6) : a.sex ? 6 : 21
  const radius = km / w.region.km
  const goal = spot(d, a, radius, radius * 0.4)
  if (!land(goal.x, goal.z) || dist(goal, a) < radius * 0.35) return
  a.transfer = { from: { x: a.x, z: a.z }, goal, until: w.time + DAY * 14 }
  d.events.departed[a.kind]++
}
export function relocate(w, a, patches) {
  const t = a.transfer
  if (!t) return false
  const d = w.dynamics
  if (w.time > t.until) {
    delete a.transfer
    d.events.failed[a.kind]++
    return false
  }
  if (a.flee > w.time || a.mate || a.migrating) return false
  if (dist(a, t.goal) > 1.5) {
    move(a, t.goal, a.pace * 0.65)
    return true
  }
  const available = patches(w, a).some(
    (g) =>
      dist(a, g) < 7 && g.browse + (season(w) === 3 ? g.dormant || 0 : 0) >= 1 && clearPath(a, g),
  )
  let neighbours = 0
  for (const b of w.animals)
    if (b.kind === a.kind && !b.dead && b !== a && dist(a, b) < 7) neighbours++
  if (!available || neighbours >= 8 || dist(a, t.from) * w.region.km < 1) {
    t.goal = spot(d, a, 15, 7)
    return true
  }
  d.events.relocated[a.kind]++
  d.events.movesKm[a.kind] += dist(a, t.from) * w.region.km
  a.home = { x: a.x, z: a.z }
  // Establish a resident range. Do not retain coordinates in the natal range.
  delete a.transfer
  delete a.range
  delete a.pastures
  delete a.rangeName
  a.dest = null
  return true
}
