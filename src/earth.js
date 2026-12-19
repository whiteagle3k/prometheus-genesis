import { elevation, geography } from './atlas-data.js'

const radians = Math.PI / 180
export const wrap = (lon) => ((lon + 540) % 360) - 180
export const zoneAt = (lat) =>
  Math.abs(lat) < 23.44 ? 'tropics' : Math.abs(lat) < 60 ? 'temperate' : 'subarctic'
export function layoutFor(setup) {
  if (setup?.geo !== 'earth') return setup?.geo ?? 'rivers'
  const { lat, lon, km } = setup.region
  return ['earth', lat, lon, km].join('|')
}
export const isEarth = (key) => key.startsWith('earth|')
export function validRegion(r) {
  return (
    r &&
    Number.isFinite(r.lat) &&
    Math.abs(r.lat) <= 84 &&
    Number.isFinite(r.lon) &&
    Math.abs(r.lon) <= 180 &&
    [70, 140, 280].includes(r.km)
  )
}
// Local equirectangular window. km is the full width of the selection.
const step = (r) => r.km / (280 * 111.195)
export function coordinates(r, x, z) {
  return { lat: r.lat - step(r) * z, lon: wrap(r.lon + (step(r) * x) / Math.cos(r.lat * radians)) }
}
export function localPoint(r, lat, lon) {
  return {
    x: Math.round((wrap(lon - r.lon) * Math.cos(r.lat * radians)) / step(r)),
    z: Math.round((r.lat - lat) / step(r)),
  }
}
export const formatPoint = ({ lat, lon }) =>
  Math.abs(lat).toFixed(4) +
  '° ' +
  (lat < 0 ? 'S' : 'N') +
  ' · ' +
  Math.abs(lon).toFixed(4) +
  '° ' +
  (lon < 0 ? 'W' : 'E')

function reader(base64) {
  const data = atob(base64)
  let i = 0
  const byte = () => data.charCodeAt(i++)
  function uint() {
    let n = 0,
      shift = 0,
      b
    do {
      b = byte()
      n |= (b & 127) << shift
      shift += 7
    } while (b & 128)
    return n
  }
  function delta() {
    const v = uint()
    return v & 1 ? -(v + 1) / 2 : v / 2
  }
  return { byte, uint, delta }
}
let relief, paths
function unpack() {
  if (relief) return
  const a = reader(elevation)
  relief = new Uint8Array(4320 * 2160)
  for (let i = 0; i < relief.length; ) {
    const value = a.byte(),
      end = i + a.uint()
    relief.fill(value, i, end)
    i = end
  }
  const b = reader(geography)
  paths = ['land', 'lake', 'river'].map(() =>
    Array.from({ length: b.uint() }, () => {
      let x = 0,
        y = 0,
        left = 180,
        right = -180,
        north = -90,
        south = 90
      const points = new Float64Array(2 * b.uint())
      for (let i = 0; i < points.length; i += 2) {
        const lon = (points[i] = (x += b.delta()) / 1000),
          lat = (points[i + 1] = (y += b.delta()) / 1000)
        left = Math.min(left, lon)
        right = Math.max(right, lon)
        north = Math.max(north, lat)
        south = Math.min(south, lat)
      }
      return { points, left, right, north, south }
    }),
  )
}
function sample(x, y) {
  const v = relief[y * 4320 + ((x + 4320) % 4320)]
  return v === 0 ? -1 : ((v - 1) / 2.6) ** 2
}
export function altitude(lat, lon) {
  if (!relief) unpack()
  const u = lon * 12,
    v = Math.min(2159, (90 - lat) * 12)
  const x = Math.floor(u),
    y = Math.floor(v),
    t = u - x,
    s = v - y
  const row = (j) => sample(x, j) * (1 - t) + sample(x + 1, j) * t
  return row(y) * (1 - s) + row(Math.min(y + 1, 2159)) * s
}
export function globeHeight(lat, lon) {
  if (!relief) unpack()
  return sample(Math.round(lon * 12), Math.min(2159, Math.max(0, Math.round((90 - lat) * 12))))
}
const W = 281,
  H = 209
// Rasterize polygons with an even-odd fill. Test the wrapped portion too when
// the window straddles the date line. Paint only mapped rivers over dry cells.
function surface(r) {
  unpack()
  const cells = new Uint8Array(W * H)
  const dy = step(r),
    dx = dy / Math.cos(r.lat * radians)
  const north = r.lat + 104 * dy,
    south = r.lat - 104 * dy
  for (const [type, features] of paths.entries()) {
    const rows = Array.from({ length: H }, () => [])
    for (const mid of [r.lon, r.lon - 360, r.lon + 360]) {
      const west = mid - 140 * dx,
        east = mid + 140 * dx
      if (west > 180 || east < -180) continue
      for (const { points: p, left, right, north: top, south: bottom } of features) {
        if (top < south || bottom > north || left > east || right < west) continue
        let x = (p[0] - west) / dx,
          y = (north - p[1]) / dy
        for (let i = 2; i < p.length; i += 2) {
          const a = x,
            b = y
          x = (p[i] - west) / dx
          y = (north - p[i + 1]) / dy
          if (Math.min(b, y) > H - 1 || Math.max(b, y) < 0) continue
          if (type === 2) {
            if (Math.min(a, x) > W - 1 || Math.max(a, x) < 0) continue
            const n = Math.max(1, Math.ceil(Math.hypot(x - a, y - b) * 2))
            for (let k = 0; k <= n; k++) {
              const u = Math.round(a + ((x - a) * k) / n),
                v = Math.round(b + ((y - b) * k) / n)
              if (u >= 0 && u < W && v >= 0 && v < H && cells[v * W + u] === 1) cells[v * W + u] = 3
            }
          } else {
            for (let j = Math.max(0, Math.ceil(Math.min(b, y))); j < Math.min(H, Math.max(b, y)); j++)
              rows[j].push(a + ((j - b) * (x - a)) / (y - b))
          }
        }
      }
    }
    if (type < 2)
      for (const [j, row] of rows.entries()) {
        row.sort((a, b) => a - b)
        for (let i = 1; i < row.length; i += 2) {
          const lo = Math.max(0, Math.ceil(row[i - 1])),
            hi = Math.min(W, Math.ceil(row[i]))
          if (lo < hi) cells.fill(type + 1, j * W + lo, j * W + hi)
        }
      }
  }
  return cells
}
const cache = new Map()
export function terrainFor(key) {
  if (cache.has(key)) return cache.get(key)
  const [, lat, lon, km] = key.split('|').map(Number)
  const region = { lat, lon, km }
  if (!validRegion(region)) throw Error('Invalid Earth window')
  const mask = surface(region)
  const h = new Float32Array(W * H)
  let low = Infinity
  for (let i = 0; i < h.length; i++) {
    const c = coordinates(region, (i % W) - 140, Math.floor(i / W) - 104)
    h[i] = Math.max(0, altitude(c.lat, c.lon))
    if (mask[i] === 1) low = Math.min(h[i], low)
  }
  // Normalize elevation locally. The renderer has a single water plane.
  // Lower banks towards it and allow shallow crossings only on rivers.
  for (let i = 0; i < h.length; i++) {
    const x = i % W,
      z = Math.floor(i / W)
    if (mask[i] !== 1) {
      h[i] = mask[i] === 3 ? ((x + 2 * z) % 17 < 3 ? -0.1 : -0.8) : -1.6
      continue
    }
    let shore = 5
    for (let dz = -4; dz <= 4; dz++)
      for (let dx = -4; dx <= 4; dx++) {
        if (x + dx < 0 || x + dx >= W || z + dz < 0 || z + dz >= H || mask[i + dz * W + dx] === 1)
          continue
        shore = Math.min(shore, Math.sqrt(dx * dx + dz * dz))
      }
    h[i] = Math.min(shore === 5 ? 18 : 0.65 + 0.14 * shore * shore, 1.35 + (h[i] - low) / 175)
  }
  const field = { mask, h, region }
  if (cache.size >= 4) cache.delete(cache.keys().next().value)
  cache.set(key, field)
  return field
}
export function earthHeight(field, x, z) {
  const u = Math.max(0, Math.min(W - 1, x + 140)),
    v = Math.max(0, Math.min(H - 1, z + 104))
  const a = Math.min(W - 2, Math.floor(u)),
    b = Math.min(H - 2, Math.floor(v)),
    i = b * W + a
  const t = u - a,
    s = v - b,
    h = field.h
  return (h[i] * (1 - t) + h[i + 1] * t) * (1 - s) + (h[i + W] * (1 - t) + h[i + W + 1] * t) * s
}

export function riverRegion(random) {
  unpack()
  const rivers = paths[2]
  const p = rivers[Math.floor(random() * rivers.length)].points
  const i = 2 * Math.floor((random() * p.length) / 2)
  return { lat: p[i + 1], lon: p[i], km: [70, 140, 280][Math.floor(random() * 3)] }
}
