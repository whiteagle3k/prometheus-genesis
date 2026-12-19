export const clamp = (n, l = 0, h = 1) => Math.max(l, Math.min(n, h))
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function rand(s) {
  s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0
  return s.seed / 4294967296
}
export const camps = [
  { x: -38, z: 12, name: 'Homo sapiens', color: '#ffad61' },
  { x: 37, z: 5, name: 'Neanderthals', color: '#64e5d6' },
]
export const sources = [
  { x: -19, z: -8 },
  { x: 19, z: 26 },
  { x: 46, z: -19 },
]
const { sin, cos, hypot, min, max, exp, abs } = Math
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
export function height(X, Z) {
  const x = X / 1.42,
    z = Z / 1.42
  const t = Math.atan2(z, x)
  const edge =
    1 -
    hypot(x / 61, z / 44) +
    0.073 * sin(5 * t) +
    0.051 * cos(9 * t) +
    0.038 * sin(15 * t) +
    0.02 * sin(0.8 * x + 0.6 * z) * cos(0.6 * z)
  const noise =
    sin(x * 0.27 + z * 0.12) * 0.54 +
    cos(z * 0.34 - x * 0.08) * 0.48 +
    0.18 * sin(x * 0.81) * cos(z * 0.52)
  let mountain = 0
  for (const [a, b, h, r] of peaks) {
    const k = 1 - hypot(x - a, z - b) / r
    if (k > 0) mountain += h * k
  }
  let ground =
    min(edge * 16, 2.1 + noise + 1.1 * cos(0.1 * x) * sin(0.17 * z)) +
    clamp(edge * 4) * 1.25 * mountain * (1 + 0.16 * noise + 0.066 * sin(x * 2 + z))
  // A winding tidal river and a lake below the northern ridge.
  const river = abs(x - 3 - 4 * sin(0.21 * z) - 1.9 * sin(0.38 * z)) - (2.3 + 0.039 * z)
  const lake = hypot((x - 2) * 0.79, z + 6) - 5.6
  const channel = min(
    max(river, -z - 7),
    lake,
    hypot(x + 18, z - 14) - 2.85,
    hypot(x - 22, z + 6) - 2.22,
  )
  if (channel < 5) ground = min(ground, channel * 0.84 + noise * 0.23 + max(0, channel - 2) ** 3)
  for (const c of camps) {
    const blend = clamp((11 - hypot(c.x - X, c.z - Z)) / 5)
    ground = ground * (1 - blend) + 2.35 * blend
  }
  return ground
}
// Build once. Both simulation and rendering use the same coastline.
const W = 205,
  H = 153
const grid = new Float32Array(W * H)
const index = (x, z) => Math.round(x) + 102 + (Math.round(z) + 76) * W
for (let z = -76; z <= 76; z++) for (let x = -102; x <= 102; x++) grid[index(x, z)] = height(x, z)
export const land = (x, z) => {
  const h = grid[index(x, z)]
  return h > 0.38 && h < 8
}
export function spot(s, center = { x: 0, z: 0 }, r = 86, minDist = 0) {
  for (let i = 0; i < 120; i++) {
    const t = rand(s) * 6.283,
      d = minDist + (r - minDist) * Math.sqrt(rand(s))
    const x = Math.round(center.x + Math.cos(t) * d),
      z = Math.round(center.z + Math.sin(t) * d)
    if (Math.abs(x) < 94 && Math.abs(z) < 69 && land(x, z)) return { x, z }
  }
  return { x: center.x, z: center.z }
}
export const water = []
for (let z = -61; z < 61; z++)
  for (let x = -88; x < 88; x++) {
    if (land(x, z) && Math.hypot(x, z) < 53 && [1, -1, W, -W].some((d) => grid[index(x, z) + d] <= 0))
      water.push({ x, z })
  }
const routes = new Map()
function route(target) {
  const key = index(target.x, target.z)
  if (routes.has(key)) return routes.get(key)
  const map = new Uint16Array(W * H),
    q = [key]
  map[key] = 1
  for (let i = 0; i < q.length; i++) {
    const u = q[i]
    for (const d of [1, -1, W, -W, W - 1, W + 1, 1 - W, -1 - W]) {
      const v = u + d
      if (!map[v] && grid[v] > 0.38 && grid[v] < 8) {
        map[v] = map[u] + 1
        q.push(v)
      }
    }
  }
  if (routes.size >= 48) routes.delete(routes.keys().next().value)
  routes.set(key, map)
  return map
}
export function move(a, b, speed) {
  let dx = b.x - a.x,
    dz = b.z - a.z,
    d = Math.hypot(dx, dz)
  if (d < 0.02) return true
  let k = Math.min(1, speed / d)
  const nx = a.x + dx * k,
    nz = a.z + dz * k
  if (land(nx, nz) && land((nx + a.x) / 2, (nz + a.z) / 2)) {
    a.x = nx
    a.z = nz
  } else {
    const path = route(b)
    for (let n = 0; n < Math.ceil(speed); n++) {
      let best = path[index(a.x, a.z)],
        x = a.x,
        z = a.z
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const v = path[index(a.x + i, a.z + j)]
          if (v && v < best) {
            best = v
            x = Math.round(a.x + i)
            z = Math.round(a.z + j)
          }
        }
      a.x = x
      a.z = z
    }
  }
  a.angle = Math.atan2(dx, dz)
  return dist(a, b) < 0.65
}
