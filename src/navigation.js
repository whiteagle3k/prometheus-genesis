import { metre as defaultMetre } from './sceneScale.js'

// Short, disposable A* routes in scene space. The simulation owns the
// destination. Only search when a direct step is blocked and only as far
// as the next few obstacles. A long journey still follows the island map.
const { abs, hypot } = Math
const neighbors = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
]

// A sweep against the Minkowski-expanded obstacles, including for the
// line-of-sight shortcuts. Never cut through thin props on a diagonal.
function clear(a, x, z, obstacles, walkable) {
  const dx = x - a.x,
    dz = z - a.z
  for (const b of obstacles) {
    if (
      (a.x <= b.left && x <= b.left) ||
      (a.x >= b.right && x >= b.right) ||
      (a.z <= b.bottom && z <= b.bottom) ||
      (a.z >= b.top && z >= b.top)
    )
      continue
    if (!dx || !dz) return false
    const enterX = ((dx > 0 ? b.left : b.right) - a.x) / dx
    const leaveX = ((dx > 0 ? b.right : b.left) - a.x) / dx
    const enterZ = ((dz > 0 ? b.bottom : b.top) - a.z) / dz
    const leaveZ = ((dz > 0 ? b.top : b.bottom) - a.z) / dz
    if (enterX < leaveZ && enterZ < leaveX) return false
  }
  // A long shortcut must also clear the bank at short frame intervals.
  const n = Math.ceil(Math.max(abs(dx), abs(dz)) / 0.035)
  for (let i = 1; i <= n; i++) if (!walkable(a.x + (dx * i) / n, a.z + (dz * i) / n)) return false
  return true
}

export function detour(actor, goal, obstacles, walkable, metre = defaultMetre) {
  // Stop at contact with a moving target. Trying to reach the centre
  // of another body makes a pursuer orbit its prey.
  for (const b of obstacles) {
    if (!b.mobile || goal.x <= b.left || goal.x >= b.right || goal.z <= b.bottom || goal.z >= b.top)
      continue
    const x = Math.max(b.left, Math.min(b.right, actor.x))
    const z = Math.max(b.bottom, Math.min(b.top, actor.z))
    if (hypot(x - actor.x, z - actor.z) < 0.08 * metre) return []
    goal = { x, z }
  }
  // Fit the search grid through the same gaps as the swept footprint.
  // The shore mask is sampled on the regional grid. A human-sized
  // neighbourhood cannot reach the end of a blocked map cell.
  const bank = !clear(actor, goal.x, goal.z, [], walkable)
  const cell = bank ? 0.18 : Math.min(0.42, Math.max(0.5 * metre, actor.rx))
  const distance = (x, z) => hypot(goal.x - x, goal.z - z)
  const start = { x: actor.x, z: actor.z, i: 0, j: 0, cost: 0, rank: 0 }
  const frontier = [start]
  const costs = new Map([[0, 0]])
  let best = start,
    gap = distance(start.x, start.z)
  // A leg longer than the local search radius can require retreating
  // around a wall. Keep the more expensive search off short approaches.
  const limit = gap > 4.5 * metre ? 220 : 80
  for (let tries = 0; frontier.length && tries < limit; tries++) {
    let pick = 0
    for (let k = 1; k < frontier.length; k++) if (frontier[k].rank < frontier[pick].rank) pick = k
    const current = frontier[pick]
    frontier[pick] = frontier.at(-1)
    frontier.pop()
    if (costs.get(current.i + 64 * current.j) < current.cost) continue
    const remaining = distance(current.x, current.z)
    if (remaining < gap) {
      best = current
      gap = remaining
    }
    if (remaining < cell * 0.65 || clear(current, goal.x, goal.z, obstacles, walkable)) {
      best = current
      break
    }
    for (const [di, dj] of neighbors) {
      const i = current.i + di,
        j = current.j + dj
      if (abs(i) > 12 || abs(j) > 12) continue
      const key = i + 64 * j
      const cost = current.cost + (di && dj ? Math.SQRT2 : 1) * cell
      if ((costs.get(key) ?? Infinity) <= cost + 1e-8) continue
      const x = start.x + cell * i,
        z = start.z + cell * j
      if (!clear(current, x, z, obstacles, walkable)) continue
      const rank = cost + 1.15 * distance(x, z)
      costs.set(key, cost)
      frontier.push({ i, j, x, z, cost, rank, parent: current })
    }
  }
  // String-pull the route, keeping only the corners. The last point in
  // the array is the first steering target.
  const path = []
  while (best !== start) {
    path.push({ x: best.x, z: best.z })
    let parent = best.parent
    while (parent.parent && clear(parent.parent, best.x, best.z, obstacles, walkable))
      parent = parent.parent
    best = parent
  }
  return path
}
