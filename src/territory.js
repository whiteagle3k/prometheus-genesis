import { dietWeight, patrolRadius } from './dynamics.js'
import { dist, spot, clearPath, move, rand, clamp } from './island.js'
import { DAY, yearHours } from './species.js'
import { edibleKg, wolfRequirement, fieldMeatKcal } from './calibration.js'
import { meatKcal } from './nutrition.js'

export function startRanges(w) {
  w.ranges = { packs: {}, marks: 0, turns: 0, patrols: 0 }
  for (const a of w.animals)
    if (a.kind === 7)
      w.ranges.packs[a.pack] ??= { center: { ...a.home }, trail: [], patrols: 0, turns: 0 }
}
export const scentLife = DAY * 4
export function rivalScent(w, pack, point) {
  let strength = 0
  for (const [id, r] of Object.entries(w.ranges.packs)) {
    if (+id === pack) continue
    for (const mark of r.trail) {
      const age = w.time - mark.at
      if (age >= scentLife || Math.abs(point.x - mark.x) > 14) continue
      strength = Math.max(strength, (1 - age / scentLife) * (1 - dist(point, mark) / 14))
    }
  }
  return strength
}
export function markRange(w, a) {
  const range = w.ranges.packs[a.pack]
  if (!range.trail.length || w.time - range.trail.at(-1).at >= 6) {
    range.trail = range.trail.filter((p) => w.time - p.at < scentLife)
    range.trail.push({ x: a.x, z: a.z, at: w.time })
    w.ranges.marks++
  }
}
// The centre follows successful hunts, never an unvisited prey location.
export function rememberKill(w, a) {
  const r = w.ranges.packs[a.pack],
    c = r.center
  const next = { x: c.x + 0.18 * (a.x - c.x), z: c.z + 0.18 * (a.z - c.z) }
  if (clearPath(c, next)) r.center = next
}
// Keep a soft boundary. Hungry packs can take the risk. Travel for mates
// is handled independently and can carry an animal into another pack.
export function rangeMove(w, a, hungry) {
  const r = w.ranges.packs[a.pack]
  markRange(w, a)
  const risk = rivalScent(w, a.pack, a)
  if (risk > 0.22 && a.condition > 0.55 && !(r.avoidUntil > w.time) && dist(a, r.center) > 7) {
    r.turns++
    w.ranges.turns++
    r.avoidUntil = w.time + 12
    a.dest = { ...r.center }
  }
  if (r.avoidUntil > w.time && dist(a, r.center) > 7) {
    move(a, r.center, a.pace)
    return true
  }
  const ranging = w.links?.wolves && hungry && a.condition<0.7
  if (
    a.dest &&
    !(ranging && w.time%12===0) &&
    dist(a, a.dest) > 1 &&
    a.searching === hungry &&
    !(w.time % 12 === 0 && rand(w.packs) < 0.2)
  )
    return false
  a.searching = hungry
  const adaptive=w.dynamics && w.links.mode!=='fixedTerritory'
  const reach = adaptive ? patrolRadius(w,r,hungry) : hungry ? 48 + 45 * (1 - a.condition) : 34
  let best = -Infinity,
    goal
  if (hungry)
    for (const b of w.animals) {
      if (b.dead || b.kind >= 6 || b.kind === 3 || b.evade > w.time) continue
      const d = dist(a, b)
      if(w.links?.wolves && b.kind===2)continue
      if (d > (w.access?.packs ? 18 : 45) || (!ranging && dist(r.center, b) > reach)) continue
      const score = (w.links?.wolves ? Math.min(35,edibleKg(w,b)) : b.kind === 2 ? 0.25 : 1) / (d + 6) * dietWeight(w,b.kind)
      if (score <= best) continue
      const value = score * (1 - rivalScent(w, a.pack, b) * a.condition)
      if (value <= best) continue
      best = value
      goal = b
    }
  if (goal) a.dest = spot(w.packs, goal, 6)
  else {
    let lowest = Infinity
    for (let i = 0; i < 5; i++) {
      const p = spot(w.packs, ranging && !adaptive ? a : r.center, reach, reach * 0.45)
      const cost = rivalScent(w, a.pack, p) * 4 + Number(r.trail.some((m) => dist(m, p) < 9))
      if (cost < lowest) {
        lowest = cost
        a.dest = p
      }
    }
    r.patrols++
    w.ranges.patrols++
  }
  return false
}
export const wolfDailyKcal = 4100
export function wolfHours(w, a) {
  if (!w.nutrition) return (w.time - a.born < yearHours(w) ? 2 : 1) * DAY
  if (w.calibration?.packs) return (DAY * fieldMeatKcal) / wolfRequirement(w, a)
  const growth = clamp((w.time - a.born) / yearHours(w), 0.5, 1)
  return (DAY * meatKcal) / Math.round(wolfDailyKcal * a.body * growth)
}
