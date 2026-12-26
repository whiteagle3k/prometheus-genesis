import { clamp, clearPath, dist, height, land, move, rand, spot } from './island.js'
import { DAY, season, yearHours } from './species.js'

// Shared concealment after either predator has disturbed a herd. Only
// animals warned by a local encounter can benefit, and only in cover.
export function screened(w,a,d,radius){
  if(!w.trophic?.pressure || a.kind>1 || !(a.waryUntil>w.time) ||
     d<=radius/2 || terrain(w,a)!==0)return false
  w.trophic.stats.pressurePass++
  return true
}

export const herdModes = ['herds', 'solo', 'openLand', 'fixedRange', 'neutral']
export function herdStudy(seed) {
  return {
    seed: seed ^ 0x17472ea,
    groups: Array.from({ length: 4 }, () => ({ groups: 0, animals: 0, solitaryMales: 0 })),
    alarms: 0,
    shared: 0,
    warned: 0,
    checks: 0,
    departures: 0,
    springDays: 0,
    returns: 0,
    revisits: 0,
    arrivals: 0,
    // Deer / boar × calf or piglet / prime / old. Count candidate sightings,
    // not unique individuals. Terrain columns are refuge / open / bottleneck.
    age: Array.from({ length: 6 }, () => ({ seen: 0, attacks: 0, kills: 0 })),
    sites: Array.from({ length: 3 }, () => ({ attacks: 0, kills: 0 })),
  }
}

const cold = (w) => season(w) >= 2
const cell = (a) => Math.floor(a.x / 26) + 100 * Math.floor(a.z / 26)
const offsets = [-101, -100, -99, -1, 0, 1, 99, 100, 101]

// Local fission and fusion. Sample actual neighbours before assembling the
// next week's bands. Separated or orphaned animals count as singles.
export function regroup(w, byId) {
  const h = w.herds,
    bins = new Map(),
    adult = [],
    young = []
  for (const a of w.animals) {
    if (a.dead || a.kind > 1) continue
    if (h.grouped) {
      const stat = h.groups[a.kind * 2 + Number(cold(w))]
      if (!a.sex && a.members?.length === 1) stat.solitaryMales++
      const lead = byId.get(a.herd)
      stat.animals++
      if (!lead || lead.dead || lead === a || dist(a, lead) > 7 || !clearPath(a, lead))
        stat.groups++
    }
    a.members = null
    if (a.dependent(w.time)) young.push(a)
    else adult.push(a)
  }
  h.grouped = true
  // Sows and hinds anchor the band. Weaned offspring prefer their dam.
  adult.sort((a, b) => b.sex - a.sex || a.born - b.born)
  for (const a of adult) {
    const solitary = a.kind === 1 && !a.sex && w.time - a.born >= 2 * yearHours(w)
    const radius = a.kind === 1 ? 21 : cold(w) ? 26 : 12
    let best,
      score = Infinity
    if (!solitary && w.links.mode !== 'solo') {
      for (const delta of offsets) {
        const list = bins.get(cell(a) + delta)
        if (!list) continue
        for (const b of list) {
          if (b.kind !== a.kind || b.members.length >= b.bandLimit) continue
          const d = dist(a, b)
          const cost = d - (a.parents[0] === b.uid ? radius : 0) - (a.herd === b.uid ? 3 : 0)
          if (d <= radius && cost < score && clearPath(a, b)) {
            score = cost
            best = b
          }
        }
      }
    }
    if (!best) {
      best = a
      a.members = []
      const mean = a.kind === 1 ? 11 : cold(w) ? 16 : 4
      a.bandLimit = 2 + Math.floor(-mean * Math.log(1 - rand(h)))
      if (!solitary) {
        const k = cell(a)
        if (!bins.has(k)) bins.set(k, [])
        bins.get(k).push(a)
      }
    }
    a.herd = best.uid
    best.members.push(a.uid)
  }
  for (const a of young) {
    const mother = byId.get(a.parents[0])
    const leader = mother && !mother.dead && byId.get(mother.herd)
    a.herd = leader ? leader.uid : a.uid
    if (leader) leader.members.push(a.uid)
    else a.members = [a.uid]
  }
}

export function followBand(w, a, byId) {
  if (w.links.mode === 'solo' || a.flee > w.time || a.condition < 0.6 || a.uid === a.herd)
    return false
  const leader = byId.get(a.herd)
  if (!leader || leader.dead || leader.flee > w.time || leader.migrating || dist(a, leader) > 28)
    return false
  if (a.range && (a.rangeName ?? 'winter') !== (leader.rangeName ?? 'winter')) return false
  if (dist(a, leader) < 2.5 + (a.uid % 4) * 0.55) return true
  if (!clearPath(a, leader)) return false
  move(a, leader, a.pace * 0.95)
  return true
}

// Observe the spring flush locally. The 0.24 timing response is the
// Norwegian red deer association, here applied to a browse proxy for NDVI.
export function migrationSeason(w, a, day, patches, byId) {
  const yr = Math.floor(w.time / yearHours(w))
  if (a.seasonYear !== yr) {
    a.seasonYear = yr
    a.springGrowth = 0
    a.depart = null
  }
  if (day < 90 && a.depart == null && w.time % DAY === 0) {
    const leader = byId.get(a.herd)
    if (
      leader &&
      leader !== a &&
      !leader.dead &&
      leader.seasonYear === yr &&
      leader.depart != null &&
      leader.range &&
      dist(leader, a) < 8 &&
      dist(leader.range.summer, a.range.summer) < 12
    )
      a.depart = leader.depart
    else {
      let growth = 0,
        n = 0
      for (const g of patches(w, a)) {
        if (dist(a, g) < 7 && clearPath(a, g)) {
          growth += g.flushRate ?? 0
          n++
        }
      }
      if (n) a.springGrowth += growth / n
      if (day >= 56 || a.springGrowth >= 7)
        a.depart = Math.max(day, Math.round(48 + 0.24 * (day - 28)))
    }
  }
  return day >= (a.depart ?? 60) && day < 245 ? 'summer' : 'winter'
}

// Retain a grazed patch only inside the current seasonal range. Save its
// coordinates, never a pointer to a live resource or a promise of future food.
export function rememberPasture(w, a, g, stock) {
  if (!a.range || w.links.mode === 'fixedRange' || a.migrating) return
  const key = a.rangeName ?? 'winter'
  if (dist(a.range[key], g) > 12 || !clearPath(a.range[key], g)) return
  const notes = (a.pastures ??= {})
  const old = notes[key]
  if (!old || stock > old.stock * Math.exp((old.at - w.time) / (90 * DAY)))
    notes[key] = { x: g.x, z: g.z, stock, at: w.time }
}

export function ageBin(w, a) {
  const years = (w.time - a.born) / yearHours(w)
  return 3 * a.kind + (years < 1 ? 0 : years >= 0.75 * a.profile.life ? 2 : 1)
}
export function vulnerability(w, a) {
  if (a.kind > 1 || w.links.mode === 'neutral') return 1
  const age = ageBin(w, a) % 3
  return (
    (age === 0 ? (a.kind === 1 ? 1.85 : 1.55) : age === 2 ? 1.23 : a.kind === 1 ? 0.53 : 0.87) +
    0.62 * (1 - clamp(a.condition))
  )
}

// Count walkable ways out. Relief only offers cover if an escape corridor
// exists. A narrow dead end has the opposite effect.
export function terrain(w, a) {
  if (w.links.mode === 'openLand') return 1
  let exits = 0,
    rough = 0
  const center = height(a.x, a.z)
  for (const [x, z] of [
    [4, 0],
    [-4, 0],
    [0, 4],
    [0, -4],
    [3, 3],
    [3, -3],
    [-3, 3],
    [-3, -3],
  ]) {
    const p = { x: a.x + x, z: a.z + z }
    if (!land(p.x, p.z) || !clearPath(a, p)) continue
    exits++
    if (Math.abs(height(p.x, p.z) - center) > 0.8) rough++
  }
  return exits < 4 ? 2 : rough >= 3 ? 0 : 1
}
export const terrainRisk = [0.68, 1, 1.22]
export function selectivity(w, a) {
  if (!w.herds || a.kind > 1) return 1
  w.herds.age[ageBin(w, a)].seen++
  return vulnerability(w, a) * terrainRisk[terrain(w, a)]
}

// Resolve detection before a fast wolf can cross the entire sight radius.
// A nearby independent observer can warn a dependent calf. One trial per
// encounter window, with diminishing returns from extra observers.
export function alarm(w, a, hunter, byId) {
  if (a.kind > 1 || a.alertUntil > w.time || a.flee > w.time || dist(a, hunter) < 1) return false
  const h = w.herds
  const ids = w.links.mode === 'solo' ? [a.uid] : (byId.get(a.herd)?.members ?? [a.uid])
  const local = []
  for (const id of ids) {
    const b = byId.get(id)
    if (b && !b.dead && dist(a, b) < 7 && clearPath(a, b)) local.push(b)
  }
  if (!local.includes(a)) local.push(a)
  const eyes = local.filter(
    (b) => !b.dependent(w.time) && dist(b, hunter) < 13 && clearPath(b, hunter),
  )
  if (!eyes.length) return false
  a.alertUntil = w.time + 12
  h.checks++
  const individual = a.dependent(w.time) ? 0 : 0.1 + 0.14 * a.genes.agility
  const chance =
    1 - (1 - individual) * Math.exp(-0.15 * Math.sqrt(eyes.length - Number(eyes.includes(a))))
  const roll = rand(h)
  if (roll >= chance) return false
  let escape,
    best = -Infinity
  const gap = dist(a, hunter)
  for (let i = 0; i < 6; i++) {
    const p = spot(h, a, 12, 5)
    const gain = dist(p, hunter) - gap
    if (gain <= 0 || !clearPath(a, p)) continue
    const family=w.crossing && a.kind===0 && (a.dependent(w.time) || a.sex)
    const score = gain - (family?15:10) * terrainRisk[terrain(w, p)]
    if (score > best) {
      best = score
      escape = p
    }
  }
  if (!escape) return false
  h.alarms++
  if (roll >= individual) h.shared++
  for (const b of local) {
    if (b !== a && (!clearPath(b, escape) || dist(b, hunter) >= dist(escape, hunter))) continue
    b.dest = { ...escape }
    b.waterhole = null
    b.alertUntil = w.time + 12
    b.flee = b.evade = w.time + 8
    if (b !== a) h.warned++
    w.foodWeb.flights++
  }
  return true
}
