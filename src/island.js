import { earthHeight, isEarth, terrainFor } from './earth.js'
export const clamp = (n, l = 0, h = 1) => Math.max(l, Math.min(n, h))
// Math.hypot rounds differently across JS engines. Match the scaled
// two-dimensional calculation used for the reference Node runs.
export function hypot(x, z) {
  const m = Math.max(Math.abs(x), Math.abs(z))
  if (m === 0) return 0
  const a = x / m,
    b = z / m
  return m * Math.sqrt(a * a + b * b)
}
export const dist = (a, b) => hypot(a.x - b.x, a.z - b.z)
export function rand(s) {
  s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0
  return s.seed / 4294967296
}
export const camps = [
  { x: -51, z: 11, name: 'Homo sapiens', color: '#ffad61' },
  { x: 60, z: 5, name: 'Neanderthals', color: '#64e5d6' },
]
const { sin, cos, min, max, exp, abs } = Math
const peaks = [
  [-10, -23, 18, 16],
  [4, -23, 12, 13],
  [-23, -18, 11, 11],
  [18, -20, 9, 13],
  [44, -7, 7, 9],
  [-46, 1, 7, 9],
  [32, 22, 6, 9],
  [-17, 29, 4, 8],
]
export const scale = 1.94
export const bounds = { x: 140, z: 104 }

// Distances in terrain coordinates. Each side valley runs from a headwater pool
// to the sea. The central valley drains the lake beneath the ridge.
function channel(x, z) {
  const west = -24 + 2.8 * sin(0.21 * z) + 1.4 * sin(0.36 * z)
  const east = 22 + 2.45 * sin(0.25 * z) + 1.25 * sin(0.47 * z)
  return min(
    max(abs(x - west) - (1.65 + 0.021 * z), -z - 10),
    hypot(x + 25.8, z + 10) - 2.7,
    max(abs(x - 3 - 4 * sin(0.21 * z) - 1.9 * sin(0.38 * z)) - (2.3 + 0.039 * z), -z - 7),
    hypot((x - 2) * 0.79, z + 6) - 5.6,
    max(abs(x - east) - (1.58 + 0.024 * z), -z - 9),
    hypot(x - 21.2, z + 9) - 2.45,
  )
}

// Gravel bars lie just below the surface and connect both banks at low depth.
const bars = [
  [-5, 29, 53],
  [-3, 26, 48],
  [9, 40, 65],
]
function ford(X, Z) {
  const rows = X < -22 ? bars[0] : X > 28 ? bars[1] : bars[2]
  Z += 1.38 * sin(X * 0.32) + 0.44 * sin(X * 0.67)
  return min(abs(Z - rows[0]), abs(Z - rows[1]), abs(Z - rows[2]))
}

let geography = 'rivers'
function relief(X, Z, bank = false, layout = geography) {
  const x = X / scale,
    z = Z / scale
  const t = Math.atan2(z, x)
  let edge =
    1 -
    hypot(x / 61, z / 44) +
    0.073 * sin(5 * t) +
    0.051 * cos(9 * t) +
    0.038 * sin(15 * t) +
    0.02 * sin(0.8 * x + 0.6 * z) * cos(0.6 * z)
  // The headwaters and six founding sites remain accessible across layouts.
  // Change shorelines, passes and side valleys outside the central river basin.
  if (layout === 'inlets') {
    edge = Math.min(
      edge,
      hypot((x - 55) / 22, (z + 6) / 7) - 1,
      hypot((x + 55) / 21, (z - 9) / 6) - 1,
      hypot((x + 10) / 9, (z + 42) / 21) - 1,
      hypot((x - 8) / 7, (z - 46) / 17) - 1,
    )
  } else if (layout === 'ridge') {
    edge += 0.06 * Math.sin(t * 2 + 0.4)
  }
  const noise =
    sin(x * 0.27 + z * 0.12) * 0.54 +
    cos(z * 0.34 - x * 0.08) * 0.48 +
    0.18 * sin(x * 0.81) * cos(z * 0.52)
  let mountain = 0
  for (const [a, b, h, r] of peaks) {
    const k = 1 - hypot(x - a, z - b) / r
    if (k > 0) mountain += h * k
  }
  if (layout === 'ridge') {
    const ridge = clamp((-z - 8) / 7)
    mountain =
      mountain * (1 + 0.65 * ridge) +
      ridge *
        Math.max(0, 11 - Math.abs(z + 21 + 4 * Math.sin(0.28 * x))) *
        clamp((48 - Math.abs(x)) / 10)
  } else if (layout === 'inlets') mountain *= 0.55
  let ground =
    min(edge * 16, 2.1 + noise + 1.1 * cos(0.1 * x) * sin(0.17 * z)) +
    clamp(edge * 4) * 1.25 * mountain * (1 + 0.16 * noise + 0.066 * sin(x * 2 + z))
  const bed = channel(x, z)
  // Exclude the open coast and the brackish mouths from the drinking network.
  if (bank) return edge > 0.14 && bed < 1
  for (const c of camps) {
    const blend = clamp((11 - hypot(c.x - X, c.z - Z)) / 5)
    ground = ground * (1 - blend) + 2.35 * blend
  }
  if (bed < 5) {
    const floor = bed * 0.96 + noise * 0.13 + max(0, bed - 2) ** 3
    const gravel = -0.12 - max(0, ford(X, Z) - 1.45) * 0.85
    ground = min(ground, edge > 0.1 ? max(floor, gravel) : floor)
  }
  return ground
}
export function height(x, z, layout = geography) {
  if (isEarth(layout)) return earthHeight(terrainFor(layout), x, z)
  return relief(x, z, false, layout)
}

const W = bounds.x * 2 + 1,
  H = bounds.z * 2 + 1
const index = (x, z) => Math.round(x) + bounds.x + (Math.round(z) + bounds.z) * W
let dry, walk
export let water
const grids = new Map()
const sides = [1, -1, W, -W]
const steps = [...sides, W - 1, W + 1, 1 - W, -1 - W]
export function gridFor(layout = 'rivers') {
  if (grids.has(layout)) return grids.get(layout)
  const field = isEarth(layout) ? terrainFor(layout) : null
  const dry = new Uint8Array(W * H),
    walk = new Uint8Array(W * H),
    fresh = new Uint8Array(W * H)
  const cells = []
  for (let z = -bounds.z; z <= bounds.z; z++)
    for (let x = -bounds.x; x <= bounds.x; x++) {
      const i = index(x, z),
        h = height(x, z, layout)
      // Keep an impassable rim so a route cannot wrap across rows.
      if (field && (abs(x) === bounds.x || abs(z) === bounds.z)) continue
      dry[i] = h > 0.38 && h < 8
      if (field) {
        fresh[i] = field.mask[i] >= 2
        walk[i] = dry[i] || (field.mask[i] === 3 && h >= -0.12)
      } else {
        const inland = h <= 0.38 && relief(x, z, true, layout)
        fresh[i] = inland && h <= 0
        walk[i] = dry[i] || (inland && ford(x, z) <= 1.45 && h >= -0.12)
      }
      if (dry[i]) cells.push(i)
    }
  const water = cells.filter((i) => sides.some((d) => fresh[i + d])).map(pointAt)
  const grid = { dry, walk, water, fresh, cells }
  if (field && grids.size >= 7)
    for (const key of grids.keys()) {
      if (key !== geography && isEarth(key)) {
        grids.delete(key)
        break
      }
    }
  grids.set(layout, grid)
  return grid
}
export function activate(layout = 'rivers') {
  if (walk && geography === layout) return
  const grid = gridFor(layout)
  geography = layout
  ;({ dry, walk, water } = grid)
}
export function bankPath(layout, p, s) {
  const grid = gridFor(layout)
  const n = Math.ceil(dist(p, s) * 3)
  for (let i = 1; i < n; i++)
    if (!grid.walk[index(p.x + ((s.x - p.x) * i) / n, p.z + ((s.z - p.z) * i) / n)]) return false
  return true
}
export function validCamp(layout, x, z, terrace = false) {
  if (!Number.isInteger(x) || !Number.isInteger(z) || abs(x) > bounds.x - 6 || abs(z) > bounds.z - 6)
    return false
  const { dry, fresh } = gridFor(layout)
  // A low river terrace has metres of space for shelters on its dry side.
  // The old five-cell setback remains for unsurveyed, inland terrain.
  const key = index(x,z)
  if (terrace && dry[key] && sides.some(d => fresh[key+d])) return true
  for (let a = -5; a <= 5; a++)
    for (let b = -5; b <= 5; b++) if (a * a + b * b <= 27 && !dry[index(x + a, z + b)]) return false
  return true
}
export const passable = (x, z) => abs(x) <= bounds.x && abs(z) <= bounds.z && !!walk[index(x, z)]
export const land = (x, z) => passable(x, z) && !!dry[index(x, z)]
activate()
// A pool marker sits in the water next to its accessible fishing bank.
export const basin = (x) => (x < -22 ? 0 : x > 28 ? 2 : 1)
export function poolAt(bank) {
  let pool = bank,
    depth = 0
  for (let x = bank.x - 2; x <= bank.x + 2; x++)
    for (let z = bank.z - 2; z <= bank.z + 2; z++) {
      const h = height(x, z)
      if (h < depth && grids.get(geography).fresh[index(x, z)]) {
        pool = { x, z }
        depth = h
      }
    }
  return pool
}
export function spot(s, center = { x: 0, z: 0 }, r = bounds.x, minDist = 0) {
  for (let i = 0; i < 120; i++) {
    const t = rand(s) * 2 * Math.PI,
      d = minDist + (r - minDist) * Math.sqrt(rand(s))
    const x = Math.round(center.x + cos(t) * d),
      z = Math.round(center.z + sin(t) * d)
    if (land(x, z)) return { x, z }
  }
  if (isEarth(geography) && !land(center.x, center.z)) {
    const { cells } = grids.get(geography)
    return pointAt(cells[Math.floor(rand(s) * cells.length)])
  }
  return { x: center.x, z: center.z }
}
// Keep only the route on the walker, including across saves and rewinds.
// Reuse a search queue so short detours need no island-wide allocations.
const queue = new Int32Array(W * H),
  previous = new Int32Array(W * H)
function connected(u, v, d) {
  return (
    walk[v] &&
    (abs(d) === 1 || abs(d) === W || (walk[u + Math.sign(d) * W] && walk[v - Math.sign(d) * W]))
  )
}

// The shortest count of traversable grid edges is a lower bound on walking
// distance. Measure it once per hearth, including all ford detours.
export function returnSteps(p, c) {
  const key = index(c.x, c.z)
  const distances = (grids.get(geography).distances ??= new Map())
  if (!distances.has(key)) {
    const map = new Uint16Array(W * H)
    map[key] = 1
    queue[0] = key
    let end = 1
    for (let i = 0; i < end; i++) {
      const u = queue[i]
      for (const d of steps) {
        const v = u + d
        if (!map[v] && connected(u, v, d)) {
          map[v] = map[u] + 1
          queue[end++] = v
        }
      }
    }
    distances.set(key, map)
  }
  return (distances.get(key)[index(p.x, p.z)] || Infinity) - 1
}
function route(start, goal) {
  if (!walk[start] || !walk[goal]) return []
  queue[0] = start
  previous[start] = -1
  let end = 1
  for (let i = 0; i < end && !previous[goal]; i++) {
    const u = queue[i]
    for (const d of steps) {
      const v = u + d
      if (!previous[v] && connected(u, v, d)) {
        previous[v] = u
        queue[end++] = v
      }
    }
  }
  const path = []
  if (previous[goal]) for (let v = goal; v !== start; v = previous[v]) path.push(v)
  for (let i = 0; i < end; i++) previous[queue[i]] = 0
  return path
}

export function clearPath(a, b) {
  const n = Math.ceil(dist(a, b) * 3)
  for (let i = 1; i <= n; i++)
    if (!passable(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false
  return true
}
export const staminaPace = p => p.stamina==null?1:0.72+0.28*clamp(p.stamina/50)
// Trace only the throwaway copy used by the viewer. Keep route corners out
// of live people, checkpoints and the decision stream.
const previews = new WeakMap()
export function traceWalk(person) {
  const waypoints = []
  previews.set(person, waypoints)
  return waypoints
}
export function move(a, b, speed, arrival = .65) {
  if(a.stamina!=null) speed*=staminaPace(a)
  const dx = b.x - a.x,
    dz = b.z - a.z,
    d = hypot(dx, dz)
  if (d < min(.02,arrival)) return true
  const goal = index(b.x, b.z)
  const k = min(1, speed / d)
  const next = { x: a.x + dx * k, z: a.z + dz * k }
  let path = a.path
  if (path && (path[0] !== goal || dist(a, pointAt(path.at(-1))) > 2.2)) path = a.path = null
  if (!path && clearPath(a, next)) {
    a.x = next.x
    a.z = next.z
    a.angle = Math.atan2(dx, dz)
  } else {
    if (!path) path = a.path = route(index(a.x, a.z), goal)
    while (speed > 0 && path.length) {
      const p = pointAt(path.at(-1)),
        gap = dist(a, p)
      a.angle = Math.atan2(p.x - a.x, p.z - a.z)
      if (speed < gap) {
        a.x += ((p.x - a.x) * speed) / gap
        a.z += ((p.z - a.z) * speed) / gap
        break
      }
      a.x = p.x
      a.z = p.z
      previews.get(a)?.push(p)
      speed -= gap
      path.pop()
    }
    if (!path.length) a.path = null
  }
  return dist(a, b) < arrival
}
function pointAt(i) {
  return { x: (i % W) - bounds.x, z: Math.floor(i / W) - bounds.z }
}
