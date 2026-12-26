import { clamp, clearPath, dist, land } from './island.js'
import { metre as defaultMetre } from './sceneScale.js'
import { huntingKey } from './dynamics.js'

const { sin, cos, PI, atan2 } = Math
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
export const turn = (a, b, t) => a + atan2(sin(b - a), cos(b - a)) * t

// Encounters are recorded at hourly resolution. A hunter and quarry can
// occupy one cell. Spread the last few strides along a dry approach, just
// as the camp renderer separates people sharing one shelter. No kill roll,
// future decision or change of destination is involved here.
function approach(w, prey, hunters, layout, bearing, metre) {
  const nearby = w.tribes.filter((c) => c.size && !c.relocation && dist(c, prey) < 16)
  const obstacles = nearby.flatMap((c) => [
    c,
    ...layout(c).slice(0, Math.max(4, Math.ceil(c.size / 3))),
  ])
  const open = (x, z) => land(x, z) && !obstacles.some((o) => Math.hypot(x - o.x, z - o.z) < 2.05 * metre)
  for (const length of [3.25, 1.65]) {
    for (const offset of [0, 0.44, -0.44, 0.92, -0.92]) {
      const a = bearing + offset,
        sx = sin(a),
        sz = cos(a)
      const behind = (d, lane = 0) => ({
        x: prey.x - sx * d + sz * lane,
        z: prey.z - sz * d - sx * lane,
        a,
      })
      const start = behind(length * metre)
      const line = hunters.map((p, i) =>
        behind(metre * (length + 3.1 + 0.21 * (i % 2)), (i - (hunters.length - 1) / 2) * 1.02 * metre),
      )
      if (
        ![start, ...line].every((point) => {
          if (!clearPath(point, prey)) return false
          for (let i = 0; i < 12; i++) {
            const u = i / 12
            if (!open(point.x + (prey.x - point.x) * u, point.z + (prey.z - point.z) * u))
              return false
          }
          return true
        })
      )
        continue
      return { start, line }
    }
  }
}

// Per-hour rendering data keyed by stable IDs. Several hunters can share
// one quarry, which must have exactly one path and one pose on screen.
export function pursuits(w, scene, animals, layout, metre = defaultMetre) {
  const wild = new Map(),
    groups = new Map()
  scene.wild = wild
  function flag(a, mode, other) {
    if (!wild.has(a.uid)) wild.set(a.uid, { x: a.x, z: a.z, a: a.angle, mode, other })
    return wild.get(a.uid)
  }
  for (const p of w.people) {
    if (p.died) continue
    const spot = scene.get(p.id)
    if (p.action === 'flee' || p.action === 'withdraw') spot.mode = 'escape'
    if (p.action === 'attack') spot.mode = 'chase'
    if (p.action !== 'hunt' || p.hunting == null || p.load) continue
    const prey = animals.get(p.hunting)
    if (!prey || prey.dead || dist(p, prey) > 16 || !clearPath(p, prey)) continue
    spot.quarry = prey
    if(p.work?.throwRange && p.work.at===w.time)continue
    if (prey.flee > w.time) continue
    const working = p.work?.at === w.time && p.work.action === 'hunt' && p.work.uid === prey.uid
    const final = working && spot.item === prey && prey.profile &&
      p.work.hours >= (prey.profile.party >= 3 ? 2 : 1)
    if (final) {
      if (!groups.has(prey)) groups.set(prey, [])
      groups.get(prey).push(p)
    } else if (!working && spot.item !== prey) {
      spot.mode = 'chase'
      if (dist(p, prey) < 7) flag(prey, 'escape', p)
    }
  }
  for (const [prey, hunters] of groups) {
    const path = approach(w, prey, hunters, layout, scene.get(hunters[0].id).a ?? hunters[0].angle, metre)
    const animal = flag(prey, 'escape', hunters[0])
    animal.other = hunters[0]
    animal.rush = true
    if (path) Object.assign(animal, path.start)
    hunters.forEach((p, i) => {
      const spot = scene.get(p.id)
      spot.mode = 'chase'
      spot.rush = true
      if (path) Object.assign(spot, path.line[i])
    })
  }
  const packs = new Map()
  for (const a of animals.values()) {
    if (a.dead) continue
    if (a.flee > w.time) {
      flag(a, 'escape')
      continue
    }
    const target = a.pursuit && w.people[a.pursuit.id]
    if (target && !target.died && w.time <= a.pursuit.until) {
      flag(a, 'chase', target)
      if (target.action === 'flee') scene.get(target.id).threat = a
    } else if (a.kind === 7 && w.packs && !a.mate && !a.migrating) {
      const prey = animals.get(w.packs.targets?.[huntingKey(a)])
      if (
        prey &&
        !prey.dead &&
        !(prey.evade > w.time) &&
        dist(a, prey) < 17 &&
        clearPath(a, prey)
      ) {
        const wolf = flag(a, 'chase', prey)
        flag(prey, 'escape', a)
        if (wolf.mode !== 'chase') continue
        // Pack mates can converge on a single simulation coordinate.
        // Leave the leader in place and stagger close followers on land.
        if (!packs.has(prey)) packs.set(prey, [])
        const placed = packs.get(prey)
        const free = (q) => placed.every((p) => dist(p, q) >= 1.28 * metre)
        if (!free(wolf)) {
          const yaw = atan2(prey.x - a.x, prey.z - a.z)
          const flank = placed.length % 2 ? -1 : 1
          for (const side of [flank, -flank, 2 * flank, -2 * flank]) {
            const back = 0.93 * metre * Math.abs(side)
            const lane = 1.52 * metre * side
            const q = {
              x: a.x + lane * cos(yaw) - back * sin(yaw),
              z: a.z - lane * sin(yaw) - back * cos(yaw),
            }
            if (free(q) && land(q.x, q.z) && clearPath(a, q) && clearPath(q, prey)) {
              Object.assign(wolf, q)
              break
            }
          }
        }
        placed.push(wolf)
      }
    }
  }
}

// The prey breaks first. The pursuer drives through the closing distance,
// plants the lead foot and only then delivers the thrust. Varying the rate
// of playback changes the duration but never the number of strides.
export function locomotion(from, to, t, metre = defaultMetre) {
  const distance = dist(from, to)
  const pursuit = from.mode === 'chase',
    fleeing = from.mode === 'escape'
  const rush = !!from.rush
  const run = pursuit || fleeing ? smooth((distance / metre - 0.18) / 1.04) : 0
  const duration = clamp(distance * 0.109, 0.21, 0.76)
  const start = rush ? (fleeing ? 0.303 : 0.405) : (fleeing ? 0.29 : 0.46) * (1 - duration)
  const end = rush ? (fleeing ? 0.709 : 0.837) : start + duration
  const u = clamp((t - start) / (end - start))
  // Keep the stride going through successive legs of a chase. A final
  // strike still has its own wind-up, contact and recovery.
  const sustained = !rush && from.mode && (from.mode === to.mode || from.other?.type === 'animal') && !to.rush
  const travel = sustained ? t : run * smooth(u) + (1 - run) * t
  const effort = sustained ? run : run * smooth(u * 5) * smooth((1 - u) * 5)
  const speed = clamp(distance / metre) * (1 - run + effort)
  const heading = distance > 0.01 * metre ? atan2(to.x - from.x, to.z - from.z) : (from.a ?? 0)
  const angle = sustained ? heading : turn(from.a ?? heading, heading, smooth((t - start + 0.12) / 0.19))
  let x = from.x + (to.x - from.x) * travel
  let z = from.z + (to.z - from.z) * travel
  // The prey plants first. Round the final flank at spear reach rather
  // than interpolating through the kill site to reach the far side.
  if (rush && pursuit && t >= .709 && to.item && to.item.source === from.quarry?.uid) {
    const dx = x - to.item.x, dz = z - to.item.z
    const gap = Math.hypot(dx, dz)
    const reach = dist(to, to.item)
    if (gap < reach && gap > 0) {
      x = to.item.x + dx * reach / gap
      z = to.item.z + dz * reach / gap
    }
  }
  return {
    x, z,
    facing: angle,
    run: effort,
    walk: speed,
    travelled: distance * travel,
    stride: 1.32 + run * 0.66,
    brace: rush ? smooth(t * 6) * (1 - smooth(u * 4)) : 0,
    thrust: rush && pursuit ? smooth((t - 0.79) / 0.145) * (1 - smooth((t - 0.95) / 0.05)) : 0,
  }
}
