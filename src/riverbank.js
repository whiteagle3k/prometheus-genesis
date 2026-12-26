import { bounds, gridFor, height } from './island.js'

// The travel grid records the last dry vertex. The visible bank is the
// zero crossing of an edge shared by two terrain triangles. Give that last
// dry cell a low terrace, keeping the crossing inside the walkable half.
const width = 2 * bounds.x + 1
const index = (x,z) => (z + bounds.z) * width + x + bounds.x
const cache = new WeakMap()
export function riverbank(layout, metre) {
  const grid = gridFor(layout)
  const old = cache.get(grid)
  if (old?.metre === metre) return old
  const levels = new Map(), points = new Map()
  const dry = Math.fround(5 * metre)
  for (const bank of grid.water) {
    const {x,z} = bank
    levels.set(index(x,z),dry)
    for (let dx=-1;dx<=1;dx++) for (let dz=-1;dz<=1;dz++) {
      const i=index(x+dx,z+dz)
      if (grid.fresh[i]) {
        // Bound the near-shore slope, even for the shallow ford vertices.
        levels.set(i,Math.fround(-.105))
      } else if (grid.dry[i] && !levels.has(i)) {
        levels.set(i,Math.fround(Math.min(height(x+dx,z+dz,layout),dry+.115)))
      }
    }
  }
  const elevation=(x,z)=>levels.get(index(x,z)) ?? height(x,z,layout)
  for (const {x,z} of grid.water) {
    let best
    for (const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      if (!grid.fresh[index(x+dx,z+dz)]) continue
      const t=dry/(dry-elevation(x+dx,z+dz))
      const point = m => ({x:x+dx*(t+m*metre),z:z+dz*(t+m*metre)})
      // Prefer a bank with water continuing beyond the shallows.
      const score=height(x+dx,z+dz,layout)
      if (!best || score<best.score)
        best={score, ...point(-.48), pool:point(1.7), angle:Math.atan2(dx,dz), dx,dz,t}
    }
    if (best) points.set(index(x,z),best)
  }
  const at=({x,z})=>points.get(index(Math.round(x),Math.round(z)))
  // Each additional angler gets a position on one of the two shoreline
  // segments meeting the edge. The mesh diagonal always goes NW to SE.
  function stance(bank,slot=0) {
    const edge=at(bank)
    if (!edge) return null
    if (!slot) return {x:edge.x,z:edge.z,a:edge.angle}
    const {dx,dz,t}=edge, side=slot%2 ? 1 : -1
    const x=Math.round(bank.x), z=Math.round(bank.z)
    const u=dx ? side===dx ? dx : 0 : side
    const v=dz ? side===dz ? dz : 0 : side
    const h=elevation(x+u,z+v)
    const grad=-dry/t
    const transverse=h-dry-grad*(u*dx+v*dz)
    const along=-transverse/grad
    const step=Math.ceil(slot/2)*1.45*metre/Math.hypot(1,along)
    return {x:edge.x+step*(dx*along+side*Math.abs(dz)),
      z:edge.z+step*(dz*along+side*Math.abs(dx)), a:edge.angle}
  }
  const profile={metre,elevation,at,stance}
  cache.set(grid,profile)
  return profile
}
