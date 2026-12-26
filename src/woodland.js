// The same field drives the map, the visible stems and collision queries.
// Sample by address, without advancing the simulation RNG or storing an island
// worth of trees. Cache slots may be evicted in any order, including on rewind.
import { bounds, clamp } from './island.js'

const { floor, abs, imul } = Math
const pitch = 8
function hash(i, j, salt) {
  let n = imul(i, 1597334677) ^ imul(j, 3812015801) ^ salt
  n = imul(n ^ (n >>> 16), 0x7feb352d)
  n = imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
const ease = t => t * t * (3 - 2 * t)
const blend = (a,b,t) => a + (b-a)*t
function noise(x,z,seed) {
  const i = floor(x), j = floor(z), t = ease(x-i)
  return blend(blend(hash(i,j,seed),hash(i+1,j,seed),t),
    blend(hash(i,j+1,seed),hash(i+1,j+1,seed),t), ease(z-j))
}

export function woodland(height, sites, metre, zone) {
  const width = 2 * bounds.x + 1
  const cover = new Float32Array(width * (2 * bounds.z + 1))
  const index = (x,z) => (z + bounds.z) * width + x + bounds.x
  const cold = zone === 'subarctic'
  const tropical = zone === 'tropics'
  for (let z = -bounds.z; z <= bounds.z; z++) {
    for (let x = -bounds.x; x <= bounds.x; x++) {
      const h = height(x,z)
      if (h < 2*metre || h > 7.6) continue
      const shade = .54*noise(x/10,z/10,193) + .29*noise(x/4,z/4,381) + .17*hash(x,z,761)
      const ridge = clamp((7.6-h)/2) * clamp((h/metre-2)/6)
      cover[index(x,z)] = ridge * (cold ? .68 : 1) * ease(clamp((shade - (tropical ? .25 : .355)) / .34))
    }
  }
  // Match the exact diagonal used by terrain.js, including on Earth maps.
  function density(x,z) {
    if (abs(x) >= bounds.x || abs(z) >= bounds.z) return 0
    const i = floor(x), j = floor(z), k = index(i,j)
    const u = x-i, v = z-j
    return (1-Math.max(u,v))*cover[k] + Math.min(u,v)*cover[k+width+1] +
      abs(u-v)*cover[k+(u>v?1:width)]
  }
  const step = pitch * metre
  const cache = new Array(65536)
  function sample(i,j) {
    const slot = (i & 255) + ((j & 255) << 8)
    const entry = cache[slot]
    if (entry && entry.i === i && entry.j === j) return entry.tree
    const tree = generate(i,j)
    cache[slot] = { i,j,tree }
    return tree
  }
  function generate(i,j) {
    const x = step*(i+.14+.72*hash(i,j,301)), z = step*(j+.14+.72*hash(i,j,709))
    if (abs(x) >= bounds.x || abs(z) >= bounds.z) return
    const y = height(x,z)
    if (y < 1.8*metre || y > 7.6) return
    const d = density(x,z)
    const patch = noise(i/8,j/8,1567)
    let chance = .75*d + .76*(patch-.5) + .02
    for (const site of sites) {
      if (abs(x-site.x)>85*metre || abs(z-site.z)>85*metre) continue
      const r = Math.hypot(x-site.x,z-site.z)/metre
      if (r < 16) return
      // Retain a few uneven copses around open glades.
      chance = Math.max(chance,(patch-.18)*clamp((85-r)/38))
    }
    if (hash(i,j,4211) >= chance) return
    const pine = !tropical && hash(i,j,241) < (cold ? .62 : .14) + .5*noise(x/5,z/5,187) + .17*(y-2)
    const size = hash(i,j,598)
    const h = metre*(pine ? 6.5+9*size : 5+7*size)*(.87+.16*d)*(size < .15 ? .61 : 1)
    const width = h*(.76+.57*hash(i,j,486)), depth = h*(.78+.49*hash(i,j,310))
    const rx = Math.max(width,depth)*(pine ? .019 : .026)
    const owner = {x,y,z,h,width,depth,pine,angle:hash(i,j,2487)*6.283185, tint:hash(i,j,1091)}
    return {owner,x,z,rx,rz:rx,h:h*.67}
  }
  function collect(out,x,z,rx,rz) {
    const pad = .48*metre
    const endX = floor((x+rx+pad)/step), endZ = floor((z+rz+pad)/step)
    for (let i=floor((x-rx-pad)/step); i<=endX; i++)
      for (let j=floor((z-rz-pad)/step); j<=endZ; j++) {
        const b = sample(i,j)
        if (b && abs(b.x-x) <= rx+b.rx && abs(b.z-z) <= rz+b.rz) out.push(b)
      }
  }
  return {density, collect}
}
