import { layoutFor, riverRegion, zoneAt, validRegion } from './earth.js'
import { bankPath, gridFor, validCamp, dist, rand } from './island.js'
import { initialSites } from './settlements.js'

export function defaults(setup) {
  const key = layoutFor(setup)
  return initialSites.slice(0, setup.bands.length).map(site => {
    const {x,z} = nearest(key,site) ?? site
    return {x,z}
  })
}
export function issue(key, sites, i, p) {
  if (!p || !validCamp(key, p.x, p.z, true)) return 'Choose dry, passable ground with room for shelters.'
  if (sites.some((other, j) => other && i !== j && dist(other, p) < 16))
    return 'Leave at least 16 cells between camps.'
  return ''
}
export function nearest(key, p) {
  let bank,
    d = Infinity
  for (const s of gridFor(key).water) {
    const gap = (s.x - p.x) ** 2 + (s.z - p.z) ** 2
    if (gap < d) {
      bank = s
      d = gap
    }
  }
  return bank ?? null
}
// The archived mainland trial used the original inland search.
export function suggest(setup, keep = [], random = () => 0, riverside = false) {
  const key = layoutFor(setup)
  const { water } = gridFor(key)
  const sites = keep.slice(0, setup.bands.length)
  if (setup.geo !== 'earth' && !sites.length) return defaults(setup)
  const candidates = [],
    seen = new Set()
  const offset = Math.floor(random() * Math.max(1, water.length))
  for (let i = 0; i < water.length; i += Math.max(1, Math.floor(water.length / 240))) {
    const s = water[(offset + i) % water.length]
    for (let k = 0; k < 12; k++) {
      const x = s.x + Math.round(9 * Math.cos((k * Math.PI) / 6)),
        z = s.z + Math.round(9 * Math.sin((k * Math.PI) / 6))
      if (validCamp(key, x, z) && !seen.has(x + ',' + z)) {
        candidates.push({ x, z })
        seen.add(x + ',' + z)
      }
    }
  }
  function fill(pool) {
    while (sites.length < setup.bands.length) {
      let best,
        score = -Infinity
      for (const p of pool) {
        const d = sites.length ? Math.min(...sites.map((s) => dist(s, p))) : Infinity
        if (d < 16) continue
        const value = Math.min(48, d) - Math.hypot(p.x, p.z) * 0.18 + random() * 15
        if (value > score) {
          score = value
          best = p
        }
      }
      if (!best) break
      sites.push(best)
    }
  }
  if (riverside) fill(water.filter(p => validCamp(key,p.x,p.z,true)))
  fill(candidates)
  if (sites.length < setup.bands.length) {
    const ground = []
    for (let z = -96; z <= 96; z += 4)
      for (let x = -132; x <= 132; x += 4) if (validCamp(key, x, z)) ground.push({ x, z })
    fill(ground)
  }
  return sites
}
export function randomSetup(seed) {
  const stream = { seed },
    random = () => rand(stream)
  const n = 2 + Math.floor(random() * 5)
  const kinds = Array.from({ length: n }, (_, i) => (i < 3 ? i : Math.floor(random() * 3)))
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[kinds[i], kinds[j]] = [kinds[j], kinds[i]]
  }
  const bands = kinds.map((kind) => ({ kind, size: 10 + Math.floor(random() * 6) }))
  const supply = ['scarce', 'normal', 'rich'][Math.floor(random() * 3)]
  for (let i = 0; i < 16; i++) {
    const region = riverRegion(random)
    if (!validRegion(region)) continue
    const setup = { geo: 'earth', zone: zoneAt(region.lat), region, supply, bands }
    const sites = suggest(setup, [], random, true),
      key = layoutFor(setup)
    if (
      sites.length === n &&
      sites.every((p) => {
        const s = nearest(key, p)
        return s && dist(p, s) < 11 && bankPath(key, p, s)
      })
    )
      return { ...setup, sites }
  }
  const fallback = {
    geo: 'earth',
    zone: 'temperate',
    region: { lat: 45.15, lon: 28.5, km: 140 },
    supply,
    bands,
  }
  return { ...fallback, sites: suggest(fallback,[],random,true) }
}
