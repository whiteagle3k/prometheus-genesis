// Occupied hearths change where animals choose to go. Distances are in
// scene cells, bounded scenario parameters (see docs/ecology.md).
import { clearPath, dist, land, move, spot } from './island.js'

export function occupiedCamps(w) {
  if (!w.avoidCamps) return null
  const hour = w.time % 24
  const day = hour >= 6 && hour < 20
  // Start turning before a normal step can take an animal into the huts.
  const approach = w.wildlifeResponse ? 2 : 0
  const camps = []
  for (const c of w.tribes) {
    if (!c.size || c.closed != null) continue
    const radius = 7 + approach + Math.min(1.5, c.size / 12) + (day ? 1.5 : 0) + (c.fire > 0 ? 1 : 0)
    if (!c.relocation) camps.push({ x:c.x, z:c.z, radius })
    // A small, fireless shelter still disturbs animals while occupied.
    const site = c.outpost
    if (site?.established && site.members.some(id => {
      const p=w.people[id]
      return p && !p.died && p.expedition && !p.returning && dist(p,site)<5
    })) camps.push({x:site.x,z:site.z,radius:approach + (day ? 5 : 4)})
  }
  // The occupied hearth still repels wolves at night. Relax only
  // the outer margin, leaving the other species' buffers unchanged.
  if(w.competition && !day)camps.nightWolf=true
  return camps.length ? camps : null
}

// Small game tolerates the fringe. Large grazers give people more room.
function margin(kind) {
  if (kind === 2 || kind === 6) return -1
  if (kind === 1 || kind === 7 || kind === 8) return 0
  return 1.5
}

export function disturbed(camps, point, kind, extra = 0) {
  if (!camps) return false
  const buffer = margin(kind) + extra - (kind===7 && camps.nightWolf?1.5:0)
  for (const c of camps) {
    const dx = point.x - c.x, dz = point.z - c.z, r = c.radius + buffer
    if (dx * dx + dz * dz < r * r) return true
  }
  return false
}

// Draw alternatives from an independent stream. Changing one animal's
// destination must not change the next founder's sex, age or inherited traits.
export function quietSpot(w, camps, a, point, center, range) {
  if (!disturbed(camps, point, a.kind)) return point
  const random = { seed: w.origin ^ Math.imul(a.uid, 0x9e3779b1) ^ w.time }
  for (let i = 0; i < 24; i++) {
    const option = spot(random, center, range + (i >= 12 ? 12 : 0))
    if (land(option.x,option.z) && !disturbed(camps, option, a.kind, 2)) return option
  }
  // An unusually narrow custom map may have no suitable local habitat.
  for (let i = 0; i < 24; i++) {
    const option = spot(random)
    if (!disturbed(camps, option, a.kind)) return option
  }
  return point
}

export function settleWildlife(w) {
  const camps = occupiedCamps(w)
  if (!camps) return
  for (const a of w.animals) {
    const at = quietSpot(w,camps,a,a,a,16)
    if (at === a) continue
    a.x = a.home.x = at.x
    a.z = a.home.z = at.z
  }
}

// A moved camp, a chase or a blocked route can still bring an animal close.
// Choose a dry exit away from all nearby hearths, including on river banks.
// Walk out at the animal's own flight speed, without moving the kill site.
export function leaveCamp(w, camps, a) {
  if (!disturbed(camps,a,a.kind)) return false
  if (!(a.flee > w.time && a.dest && !disturbed(camps,a.dest,a.kind) && !crossesCamp(camps,a,a.dest) && clearPath(a,a.dest))) {
    let best = -Infinity, exit
    for (const length of [9, 4, 1.5]) {
      for (let i = 0; i < 12; i++) {
        const angle = (a.uid + i) * Math.PI / 6
        const point = {x:a.x + length*Math.cos(angle), z:a.z + length*Math.sin(angle)}
        if (!land(point.x,point.z) || !clearPath(a,point)) continue
        let clearance = Infinity
        for (const c of camps) clearance = Math.min(clearance,dist(point,c)-c.radius)
        if (clearance > best) {
          exit = point
          best = clearance
        }
      }
      if (best > margin(a.kind)) break
    }
    if (!exit) return false
    a.dest = exit
    a.path = null
    a.flee = Math.max(a.flee,w.time + 4)
    a.campFlight = a.flee
  }
  a.waterhole = null
  move(a,a.dest,a.pace*1.55)
  return true
}

// A stalk already has its own detection roll. Passing gatherers, scouts
// and other bystanders should also be visible to animals. These are scene
// distances, not measured flight initiation distances in metres.
export function avoidPeople(w, camps, a, people) {
  if (a.pursuit || a.flee > w.time) return false
  let nearest, gap = a.kind === 2 || a.kind === 6 ? 3 : a.kind === 0 || a.kind === 4 ? 5 : 4
  for (const p of people) {
    if (p.died || p.action === 'sleep' || (p.action === 'hunt' && p.hunting === a.uid) ||
        Math.abs(p.x-a.x) >= gap || Math.abs(p.z-a.z) >= gap) continue
    const d = dist(p,a)
    if (d < gap && clearPath(a,p)) {
      gap = d
      nearest = p
    }
  }
  if (!nearest) return false

  // Select a dry way out without drawing from the hunt or breeding streams.
  // Search both sides of the escape bearing at a bank or a second group.
  const away = Math.atan2(a.z-nearest.z, a.x-nearest.x)
  const stride = a.pace * 1.55
  let exit, best = gap
  for (const length of [stride*3, stride, stride/2]) {
    for (const turn of [0,1,-1,2,-2,3,-3,4,-4]) {
      const angle = away + turn*Math.PI/8
      const x = Math.cos(angle), z = Math.sin(angle)
      const point = {x:a.x+x*length, z:a.z+z*length}
      if (disturbed(camps,point,a.kind) || (camps && crossesCamp(camps,a,point)) ||
          !land(point.x,point.z) || !clearPath(a,point)) continue
      const step = Math.min(stride,length)
      const next = {x:a.x+x*step,z:a.z+z*step}
      let clearance = dist(next,nearest)
      for (const p of people) {
        if (p.died || p.action === 'sleep' || Math.abs(p.x-next.x)>=clearance) continue
        clearance = Math.min(clearance,dist(next,p))
      }
      if (clearance > best) {
        best = clearance
        exit = point
      }
    }
    if (exit) break
  }
  if (!exit) return false
  a.waterhole = a.path = null
  a.dest = exit
  a.flee = a.humanFlight = w.time + 3
  if (w.foodWeb) w.foodWeb.flights++
  move(a,exit,stride)
  return true
}

// A travelling pack can cross an entire camp in one regional hour. Test
// the swept segment, not just its end. Prefer the shortest dry detour and
// leave an active attack to the separate predator encounter model.
function crossesCamp(camps, a, end) {
  const x = end.x - a.x, z = end.z - a.z
  const length2 = x*x + z*z
  if (!length2) return false
  for (const c of camps) {
    const dx = c.x - a.x, dz = c.z - a.z
    const t = Math.min(1,(dx*x + dz*z)/length2)
    if (t <= 0) continue
    const r = c.radius - 1 - (camps.nightWolf?1.5:0)
    if ((dx - t*x)**2 + (dz - t*z)**2 < r*r) return true
  }
  return false
}

export function packStep(w, a, target, speed) {
  if (!w.avoidCamps || w.noWolfBuffer || speed < 3) return move(a,target,speed)
  const camps = occupiedCamps(w)
  if (!camps) return move(a,target,speed)
  const next = { x:a.x, z:a.z, path:a.path?.slice() }
  const reached = move(next,target,speed)
  if (!crossesCamp(camps,a,next)) {
    if (next.angle != null) Object.assign(a,next)
    return reached
  }
  const heading = Math.atan2(target.z - a.z,target.x - a.x)
  for (const length of [speed, speed/2, 2]) {
    for (let i = 1; i <= 8; i++) {
      for (const sign of [-1,1]) {
        const angle = heading + sign*i*Math.PI/8
        const flank = {x:a.x + length*Math.cos(angle), z:a.z + length*Math.sin(angle)}
        if (crossesCamp(camps,a,flank) || !land(flank.x,flank.z) || !clearPath(a,flank)) continue
        a.path = null
        move(a,flank,speed)
        return dist(a,target) < 0.65
      }
    }
  }
  // Narrow fords can force a brief approach. Never trap the pack at a bank.
  return move(a,target,Math.min(speed,2))
}
