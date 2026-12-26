import {noteKill,recallGround} from './recovery.js'
import { boarWeight } from './riverFood.js'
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
// A leader remembers its own location on a successful hunt, sighting or
// empty scan. Keep only the latest observation per ~2 km square. No animal
// IDs, live prey positions or information from another party travel with it.
function noteSector(w, a, outcome) {
  const key = Math.floor(a.x / 12) + ',' + Math.floor(a.z / 12)
  const notes = (a.searchNotes ?? []).filter(
    p => p.key !== key && w.time - p.at < 5 * DAY,
  )
  if (notes.length >= 24) notes.shift()
  notes.push({ key, x: a.x, z: a.z, at: w.time, outcome })
  a.searchNotes = notes
}

// Discourage going straight back to a recently searched empty patch.
// Productive patches compete with the same five ordinary patrol options.
// Weights and decay scales are sensitivity choices, see pack-diagnosis.md.
function recentFailure(w, a, point) {
  let cost = 0
  for (const p of a.searchNotes) {
    if (p.outcome !== 'empty' || dist(p, point) >= 13) continue
    cost = Math.max(cost, Math.exp(-(w.time - p.at) / DAY))
  }
  return cost
}

function patrolCost(w, a, r, p) {
  const recent=w.foodAccess && r.disturbed
  const avoid=recent && dist(recent,p)<13 ? clamp(1-(w.time-recent.at)/DAY) : 0
  return avoid + rivalScent(w, a.pack, p) * 4 + Number(r.trail.some(m => dist(m, p) < 9))
}

// Centre updates use the position of a hunter, never a remote prey location.
export function rememberKill(w, a) {
  if(w.recovery)noteKill(w,a)
  if (w.resilience?.searchMemory) noteSector(w, a, 'kill')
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
  // When food is scarce avoid drawing every new route around an old kill.
  // Keep the walk continuous and bounded relative to the territory.
  const scout=w.returns && ranging && (r.encounters??.5)<.3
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
  const extend=w.adaptation?.pack && hungry && r.scarce
  if(extend)w.adaptation.stats.forays++
  const reach = extend ? Math.sqrt(400/Math.PI)/w.region.km : adaptive ? patrolRadius(w,r,hungry) : hungry ? 48 + 45 * (1 - a.condition) : 34
  const memory = hungry && w.resilience?.searchMemory
  let sighting = false
  let best = -Infinity,
    goal
  if (hungry)
    for (const b of w.animals) {
      if (b.dead || b.kind >= 6 || b.kind === 3 || b.evade > w.time) continue
      const d = dist(a, b)
      if(w.links?.wolves && b.kind===2)continue
      if (memory && !sighting && d < 13 && clearPath(a, b)) sighting = true
      if (d > (w.access?.packs ? 18 : 45) || (!ranging && dist(r.center, b) > reach)) continue
      const score = (w.links?.wolves ? Math.min(35,edibleKg(w,b)) : b.kind === 2 ? 0.25 : 1) / (d + 6) *
        (w.riverFood?boarWeight(w,a,b,dietWeight(w,b.kind)):dietWeight(w,b.kind))
      if (score <= best) continue
      const value = score * (1 - rivalScent(w, a.pack, b) * a.condition)
      if (value <= best) continue
      best = value
      goal = b
    }
  if (memory) noteSector(w, a, sighting ? 'sighting' : 'empty')
  if(w.foodAccess && goal && r.disturbed && w.time-r.disturbed.at<DAY &&
      dist(goal,r.disturbed)<13 && !sighting){
    goal=null
    w.foodAccess.trailTurns++
  }
  if (goal) a.dest = spot(w.packs, goal, 6)
  else {
    let lowest = Infinity
    let adjusted = Infinity, route
    for (let i = 0; i < 5; i++) {
      const outward=scout && dist(r.center,a)<2*reach
      const p = spot(w.packs, outward || (ranging && !adaptive) ? a : r.center, reach, reach * 0.45)
      const cost = patrolCost(w, a, r, p)
      if (cost < lowest) {
        lowest = cost
        a.dest = p
      }
      if (memory) {
        const score = cost + recentFailure(w, a, p)
        if (score < adjusted) {
          adjusted = score
          route = p
        }
      }
    }
    if (memory) {
      for (const p of a.searchNotes) {
        if (p.outcome === 'empty' || (!ranging && dist(r.center, p) > reach)) continue
        const distance = dist(a, p)
        if (distance < 13) continue
        const value = p.outcome === 'kill' ? 2 : 1
        const reward = value * Math.exp(-(w.time - p.at) / (2 * DAY)) / (1 + distance / 24)
        const cost = patrolCost(w, a, r, p) + recentFailure(w, a, p) + 0.15 - reward
        if (cost < adjusted) {
          adjusted = cost
          route = p
        }
      }
      if(w.recovery){
        const recall=recallGround(w,a,r,reach,ranging,
          p=>patrolCost(w,a,r,p)+recentFailure(w,a,p),adjusted)
        if(recall){
          route=recall
          w.recovery.recalls++
          if(recall.annual)w.recovery.seasonRoutes++
        }
      }
      if (dist(a.dest, route) > 0) {
        const stats = w.resilience.stats
        stats.memoryRoutes = (stats.memoryRoutes ?? 0) + 1
        a.dest = { x: route.x, z: route.z }
      }
    }
    if(w.recovery && scout && w.time-(r.lastSuccess??0)>=3*DAY &&
       w.time-(r.shiftAt??0)>=DAY && dist(a,r.center)>reach*.5 && clearPath(r.center,a)){
      r.center={x:r.center.x*.75+.25*a.x,z:r.center.z*.75+.25*a.z}
      r.shiftAt=w.time
      w.recovery.rangeShifts++
    }
    if(scout){
      w.returns.scouts++
      // A sequence of failed patrols can displace the activity centre.
      const next={x:r.center.x+.15*(a.x-r.center.x),z:r.center.z+.15*(a.z-r.center.z)}
      if(clearPath(r.center,next) && dist(r.center,a)>reach){
        r.center=next
        w.returns.reroutes++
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
