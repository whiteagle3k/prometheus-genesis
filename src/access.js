import { restSite } from './stewardship.js'
import { extraPlants } from './craft.js'
import { gatheringLimit } from './islandDiet.js'
import { activePace } from './walking.js'
import { planBasket, gatherTravel } from './gathering.js'
import { seasonalChoices, deferPatch } from './seasonalKnowledge.js'
import { packStep } from './disturbance.js'
import { clamp, dist, clearPath, spot, returnSteps } from './island.js'
import { yearHours } from './species.js'

// Daily distances include inactive hours. This is a moving speed, not a daily mean.
export const wolfStride = (w, a) => Math.min(20, 2.8 / w.region.km) * (a.pace / 1.52)
export const strikeChance = (n) => 0.13 + 0.035 * clamp(n - 1, 0, 3)
export function accessStudy(mode) {
  return {
    people: mode !== 'range',
    packs: mode !== 'paths',
    pathKm: 0,
    walkHours: 0,
    search: 0,
    pursuits: 0,
    meals: 0,
    resting: 0,
    detours: 0,
    patchVisits: 0,
    misses: 0,
  }
}

// Alternate feeding and short patrols around a known carcass. Memory stores a
// position and expiry only. Another scavenger can remove the food meanwhile.
export function revisit(w, leader, hungry, near) {
  const range = leader.scoutSite ?? w.ranges.packs[leader.pack]
  if (range.kill && w.time >= range.kill.expires) delete range.kill
  const fresh = near(
    leader,
    w.carcasses,
    4,
    (c) => (!w.privateKills || c.origin!=='human') && c.available && c.expires > w.time && clearPath(leader, c),
  )
  if (fresh) range.kill = { x: fresh.x, z: fresh.z, expires: fresh.expires }
  const site = range.kill
  if (!site) return false
  if (hungry) {
    if (dist(leader, site) < 4) {
      if (!fresh) delete range.kill
      return false
    }
    packStep(w,leader, site, wolfStride(w, leader))
    w.access.search++
    return true
  }
  if ((w.time + leader.pack) % 5 < 2) {
    packStep(w,leader, spot(w.packs, site, 12, 6), wolfStride(w, leader))
    w.access.detours++
  } else w.access.resting++
  return true
}

export function recordWalk(w, pack) {
  for (const a of pack) {
    if (a.dead || w.time - a.born < yearHours(w)) continue
    if (a.fix) w.access.pathKm += dist(a.fix, a) * w.region.km
    a.fix = { x: a.x, z: a.z }
    w.access.walkHours++
  }
}

// A kilometre costs about 0.50 kcal/kg above rest. See docs/access.
// The loaded trip back follows the camp's cached traversable grid.
export const footCost = (w, p, steps) => 0.5 * (p.body?.mass ?? 60) * steps * w.region.km
export function tripRate(w, p, c, site, kcal, work, loaded = 1.32) {
  const pace = gatherTravel(w,p)?activePace(w,p):(p.body?.pace ?? 2.6) * (p.wound > w.time ? 0.65 : 1)
  const out = dist(p, site),
    back = gatherTravel(w,p)?Math.max(dist(site,c),returnSteps(site,c)):returnSteps(site,c)
  if (!Number.isFinite(back)) return 0
  const hours = out / pace + work + back / (pace * (p.body?.loaded ?? 0.86))
  const cost = footCost(w, p, out + back * loaded) * (w.weather ? 1.1 : 1)
  return Math.max(0, kcal - cost) / hours
}

// Each person keeps a bounded set of observations. Out-of-sight patches
// have no live link to the resource, even if somebody else empties them.
export function patchChoice(w, p, c, local, visibility, energy) {
  const memory = (p.places ??= [])
  const load = 3 + Math.floor(3 * p.skills.gather) + extraPlants(p)
  let best = null,
    rate = 0
  const score = (g, discount, visible=false) => {
    if(w.steward && restSite(w,p,c,g,visible))return
    if (w.foraging?.reserves && deferPatch(w, p, c, g)) return
    const plan = w.foraging?.trips && planBasket(w, p, c, g)
    if (w.foraging?.trips && !plan) return
    const value = tripRate(
      w,
      p,
      c,
      g,
      discount * (plan ? plan.units : Math.min(w.frontier?.diet ? gatheringLimit(w,p,g,load) : load, g.available)) * energy(g.kind, c.diet),
      plan ? plan.hours : 2,
    )
    if (value > rate) {
      best = g
      rate = value
    }
  }
  if (w.foraging?.memory) seasonalChoices(w, p, c, local, visibility, score)
  for (let i = memory.length - 1; i >= 0; i--) {
    const old = memory[i]
    const elapsed = w.time - old.seen
    if (elapsed >= old.life) {
      memory.splice(i, 1)
      continue
    }
    if (dist(old, p) < visibility && clearPath(p, old)) {
      if (p.recall === old.uid) {
        w.access.patchVisits++
        if (!local.some((g) => g.uid === old.uid && g.available)) w.access.misses++
        p.recall = null
      }
      memory.splice(i, 1)
    } else score(old, 1 - elapsed / old.life)
  }
  for (const g of local) {
    if (!g.available || dist(g, p) >= visibility || !clearPath(p, g)) continue
    score(g, 1, true)
    if (memory.length === 8) memory.shift()
    memory.push({
      uid: g.uid,
      kind: g.kind,
      // Rounded negative coordinates can be -0. JSON checkpoints store +0.
      x: g.x || 0,
      z: g.z || 0,
      available: g.available,
      seen: w.time,
      life: Math.round(24 + 72 * p.genes.spatial),
    })
  }
  return best
}

export function fieldRates(w) {
  const ratio = (n, d) => (d ? Number((n / d).toFixed(2)) : null)
  const strikes = w.tribes.reduce((sum, c) => sum + c.ledger.attempts, 0)
  return {
    wolfKmDay: ratio(w.access.pathKm * 24, w.access.walkHours),
    wolfSuccess: ratio(100 * w.packs.kills.reduce((sum, n) => sum + n, 0), w.packs.attempts),
    huntSuccess: ratio(100 * w.counts.hunts, strikes),
    patchMiss: ratio(100 * w.access.misses, w.access.patchVisits),
  }
}
