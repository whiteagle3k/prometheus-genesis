// The population model advances an hour at a time. Resolve the smaller,
// continuous footprints in scene units, once per frame for every observer.
import { detour } from './navigation.js'
import { passable } from './island.js'
import { onMat, shelterCount, shelterSize, storeSite } from './staging.js'
import { physique } from './appearance.js'
import { yearHours } from './species.js'
import { flightAcross } from './strideView.js'
import { metre as defaultMetre } from './sceneScale.js'

const { abs, floor, min, max, hypot, cos, sin } = Math
export const carcassScale = (c, metre = defaultMetre) => metre * (c.kind === 1 ? 1 : min(1.7, .32 + c.capacity * .035))
const cell = (x) => floor(x / 4)

class Grid {
  cells = new Map()
  entries = []
  add(b) {
    this.entries.push(b)
    const x0 = cell(min(b.x, b.fromX ?? b.x) - b.rx),
      x1 = cell(max(b.x, b.fromX ?? b.x) + b.rx)
    const z0 = cell(min(b.z, b.fromZ ?? b.z) - b.rz),
      z1 = cell(max(b.z, b.fromZ ?? b.z) + b.rz)
    for (let x = x0; x <= x1; x++)
      for (let z = z0; z <= z1; z++) {
        const key = x + 1024 * z
        let list = this.cells.get(key)
        if (!list) this.cells.set(key, (list = []))
        list.push(b)
      }
  }
  collect(out, x, z, rx, rz) {
    const x1 = cell(x + rx),
      z1 = cell(z + rz)
    for (let i = cell(x - rx); i <= x1; i++)
      for (let j = cell(z - rz); j <= z1; j++) {
        const list = this.cells.get(i + 1024 * j)
        if (list) for (const b of list) out.push(b)
      }
  }
}

// Slab intersection with the second box's motion subtracted. Edge contact
// is legal. Checking only the destination would allow fast actors to swap.
export function crosses(a, x, z, b) {
  const bx = b.fromX ?? b.x,
    bz = b.fromZ ?? b.z
  const dx = x - a.x - (b.x - bx),
    dz = z - a.z - (b.z - bz)
  const u = a.x - bx,
    v = a.z - bz
  const rx = a.rx + b.rx - 1e-7,
    rz = a.rz + b.rz - 1e-7
  if ((abs(dx) < 1e-9 && abs(u) >= rx) || (abs(dz) < 1e-9 && abs(v) >= rz)) return false
  let enter = 0,
    leave = 1
  if (abs(dx) >= 1e-9) {
    const l = (-rx - u) / dx,
      r = (rx - u) / dx
    enter = max(enter, min(l, r))
    leave = min(leave, max(l, r))
  }
  if (abs(dz) >= 1e-9) {
    const l = (-rz - v) / dz,
      r = (rz - v) / dz
    enter = max(enter, min(l, r))
    leave = min(leave, max(l, r))
  }
  return enter < leave
}

const overlaps = (a, b) =>
  abs(a.x - b.x) < a.rx + b.rx - 1e-7 && abs(a.z - b.z) < a.rz + b.rz - 1e-7
const ignore = (a, b) =>
  b.removed ||
  a.owner === b.owner ||
  (a.door && a.door === b.owner) ||
  (b.step && a.stepHeight >= b.h)

// All previous positions are reserved first. A mover can follow another
// into a vacated space only if the two swept boxes stay disjoint.
export class CollisionField {
  terrain = new Grid()
  objects = new Grid()
  moving = new Grid()
  prior = new Map()
  nearby = []
  constructor(walkable = passable, metre = defaultMetre, woods) {
    this.woods = woods
    this.metre = metre
    this.walkable = walkable
  }
  add(owner, rx, rz, h, permanent = false) {
    const grid = permanent ? this.terrain : this.objects
    grid.add({ owner, x: owner.x, z: owner.z, rx, rz, h })
  }
  addRock(rock) {
    // The stone mesh is an icosahedron sunk 0.07 into the ground.
    // Only the central solid part needs to block an upright body.
    const { metre } = this
    const k = rock.k * metre
    this.terrain.add({
      owner: rock,
      x: rock.x,
      z: rock.z,
      rx: k * 1.02,
      rz: k * 0.82,
      h: max(0, k * 0.95 * 0.851 - 0.07 * metre),
      step: true,
    })
  }
  rise(a, speed = 0, heading = 0) {
    if (!a?.stepHeight) return 0
    const near = this.nearby
    near.length = 0
    const pad = speed >= 1.6 ? (speed * .4 + .25) * this.metre : 0
    this.terrain.collect(near, a.x, a.z, a.rx + pad, a.rz + pad)
    let up = 0
    for (const b of near) {
      if (!b.step || b.h > a.stepHeight) continue
      if (pad) {
        const dx = (b.x-a.x)/this.metre, dz = (b.z-a.z)/this.metre
        const s = sin(heading), c = cos(heading)
        up = max(up, this.metre * flightAcross(dx*s+dz*c, dx*c-dz*s,
          (max(b.rx,b.rz)+.5*a.rx)/this.metre, b.h/this.metre, speed))
      }
      const x = (a.x - b.x) / (b.rx + a.rx),
        z = (a.z - b.z) / (b.rz + a.rz)
      const t = max(0, 1 - x * x - z * z)
      up = max(up, b.h * t * t * (3 - 2 * t))
    }
    return up
  }
  scan(a, pad, near = this.nearby) {
    near.length = 0
    for (const grid of [this.terrain, this.objects, this.moving])
      grid.collect(near, a.x, a.z, a.rx + pad, a.rz + pad)
    // A strategic tick can cross kilometres. Only ask for a local path
    // corridor here, and probe the landing footprint separately on jumps.
    const local = min(pad, 12 * this.metre)
    this.woods?.collect(near, a.x, a.z, a.rx + local, a.rz + local)
    return near
  }
  open(a) {
    if (!this.walkable(a.x, a.z)) return false
    for (const b of this.scan(a, 0)) if (!ignore(a, b) && overlaps(a, b)) return false
    return true
  }
  // Resolve a spawn, a new shelter or a changed body size. Search outward
  // in stable rings so crowded arrivals never stack on the same point.
  place(a) {
    const { metre } = this
    if (this.open(a)) return
    const x = a.x,
      z = a.z
    // If an obstacle appeared under a standing actor (e.g. a new
    // carcass), try the nearest contact edge before the spawn search.
    if (a.budget != null) {
      const obstacle = this.scan(a, 0).find((b) => !ignore(a, b) && overlaps(a, b))
      if (obstacle) {
        const dx = a.rx + obstacle.rx - abs(x - obstacle.x)
        const dz = a.rz + obstacle.rz - abs(z - obstacle.z)
        if (dx <= dz) a.x += x < obstacle.x ? -dx : dx
        else a.z += z < obstacle.z ? -dz : dz
        if (this.open(a)) return
      }
    }
    const rings = a.owner.kind === 9 ? 96 : 60
    for (let ring = 1; ring <= rings; ring++) {
      const count = min(64, ring * 8)
      const radius = ring <= 16 ? 0.22 * ring * metre :
        0.22 * 16 * metre + 0.22 * (ring - 16) ** 2 / (rings - 16)
      for (let i = 0; i < count; i++) {
        const angle = (2 * Math.PI * i) / count + ring * 0.49
        a.x = x + radius * cos(angle)
        a.z = z + radius * sin(angle)
        if (this.open(a)) return
      }
    }
    a.x = x
    a.z = z
    a.blocked = true
  }
  route(a, goal) {
    const obstacles = []
    const seen = new Set()
    for (const b of this.scan(a, 5.5, [])) {
      if (ignore(a, b) || seen.has(b)) continue
      seen.add(b)
      const rx = a.rx + b.rx - 1e-7,
        rz = a.rz + b.rz - 1e-7
      obstacles.push({
        mobile: b.tx != null,
        left: b.x - rx,
        right: b.x + rx,
        bottom: b.z - rz,
        top: b.z + rz,
      })
    }
    return detour(a, goal, obstacles, this.walkable, this.metre)
  }
  advance(a, budget) {
    const target = a.bypass && a.goal ? a.goal : { x: a.tx, z: a.tz }
    const dx = target.x - a.x,
      dz = target.z - a.z,
      d = hypot(dx, dz)
    if (d < 1e-10 || budget <= 0) return
    const step = min(d, budget),
      u = (dx / d) * step,
      v = (dz / d) * step
    const near = this.scan(a, budget)
    const attempt = (sx, sz) => {
      const x = a.x + sx,
        z = a.z + sz
      for (const b of near) if (!ignore(a, b) && crosses(a, x, z, b)) return false
      if (this.woods && max(abs(sx),abs(sz)) > 12 * this.metre) {
        const landing = []
        this.woods.collect(landing,x,z,a.rx,a.rz)
        if (landing.length) return false
      }
      const samples = Math.ceil(hypot(sx, sz) * 4)
      for (let j = 1; j <= samples; j++)
        if (!this.walkable(a.x + (sx * j) / samples, a.z + (sz * j) / samples)) return false
      a.x = x
      a.z = z
      return true
    }
    const follow = () => {
      const point = a.route?.at(-1)
      if (!point) return false
      const x = point.x - a.x,
        z = point.z - a.z,
        length = hypot(x, z)
      if (!length) return false
      const scale = min(1, budget / length)
      if (!attempt(x * scale, z * scale)) return false
      if (length <= budget) a.route = a.route.slice(0, -1)
      a.bypass = true
      a.side = 1
      return true
    }
    if (follow()) return
    a.route = null
    if (attempt(u, v)) {
      if (d <= budget) a.side = 0
      return
    }
    if (!a.retry) {
      const goal = a.goal || { x: a.tx, z: a.tz }
      a.route = this.route(a, goal)
      a.retry = 0.16
      if (follow()) return
    }
    // Slide tangentially while waiting for a moving neighbour. Do not
    // reverse or orbit a blocked target with the walk cycle still playing.
    a.side = 1
    if (abs(u) > abs(v)) {
      if (abs(u) > 1e-9 && attempt(u, 0)) return
      if (abs(v) > 1e-9 && attempt(0, v)) return
    } else {
      if (abs(v) > 1e-9 && attempt(0, v)) return
      if (abs(u) > 1e-9 && attempt(u, 0)) return
    }
    for (const k of [0.5, 0.2, 0.05]) if (attempt(u * k, v * k)) break
  }
  // The chosen side can be blocked by another carcass or a tree. Pick
  // a reachable edge once and keep it through the work, including a tick
  // where the model's waypoint no longer moves but the actor is still late.
  cuttingPlace(a, last) {
    const site = a.site
    if (last?.site === site && last.stance && this.open({...a, ...last.stance}))
      return last.stance
    const scale = carcassScale(site, this.metre)
    const reach = max(a.rx,a.rz) + .115 * a.strideScale
    const source = last || a
    let best, low = Infinity
    const offer = (dx, dz, cost) => {
      const x = site.x + dx, z = site.z + dz
      const d = hypot(x - source.x,z - source.z) + cost
      if (d >= low || !this.open({...a,x,z})) return
      low = d
      best = {x,z}
    }
    for (const sign of [-1,1]) {
      for (const edge of [0,-.52,.52])
        offer(sign * (.56 * scale + reach), edge * scale, 0)
      for (const edge of [0,-.24,.24])
        offer(edge * scale, sign * (1.02 * scale + reach), .28)
    }
    return best
  }
  solve(actors, elapsed) {
    const { metre } = this
    const hutRadius = 1.65 * metre
    this.moving = new Grid()
    const next = new Map()
    // Reserve room for elephants, then sleeping bodies. A neighbour
    // standing up has a wider footprint and must clear the occupied mat.
    const priority = a => a.owner.kind === 9 ? 2 :
      a.goal?.restUntil && a.door && this.prior.get(a.owner)?.sleep > 0.52 ? 1 : 0
    actors.sort((a, b) => priority(b) - priority(a))
    for (const a of actors) {
      const last = this.prior.get(a.owner)
      if (a.site) {
        a.stance = this.cuttingPlace(a, elapsed >= 0 && elapsed <= 1.01 ? last : null)
        if (a.stance) {
          a.goal = a.stance
          a.x = a.stance.x
          a.z = a.stance.z
        }
      }
      a.tx = a.x
      a.tz = a.z
      if (last && elapsed >= 0 && elapsed <= 1.01) {
        a.x = last.x
        a.z = last.z
        a.side = last.side
        // A detour can outlast the walk to the door. Route to the front
        // of the shelter first, keeping the walls solid until we get there.
        const hut = a.goal?.hut
        if (hut && a.door === hut) a.bed = a.goal
        if (hut && last.door !== hut) {
          const dx = sin(hut.a), dz = cos(hut.a)
          const r = (hutRadius + max(a.rx, a.rz) + 0.05 * metre) / max(abs(dx), abs(dz))
          const x = hut.x - r * dx, z = hut.z - r * dz
          if (!a.door || hypot(x - a.x, z - a.z) > 0.9 * metre) {
            a.goal = { x, z }
            a.door = null
          }
        }
        // Once off the straight segment, finish toward its endpoint.
        // Pulling back to the blocked interpolated point causes oscillation.
        if (a.goal && a.goal.x === last.goalX && a.goal.z === last.goalZ) {
          a.retry = max(0, (last.retry || 0) - elapsed)
          a.route = last.route
          a.bypass = last.bypass
        }
        // A delayed walker may still be in the doorway when the plan
        // switches to outdoor work. Keep access only until fully outside.
        if (
          !a.door &&
          last.door &&
          abs(a.x - last.door.x) < hutRadius + a.rx &&
          abs(a.z - last.door.z) < hutRadius + a.rz
        )
          a.door = last.door
        const delta = hypot(a.tx - last.tx, a.tz - last.tz)
        // Reserve the previous outline first. Even a tiny rotation can
        // expand a long body into a neighbour. Respawning either animal
        // at the next available point makes the whole herd jitter.
        if (
          a.angle != null &&
          last.angle != null &&
          a.h === last.h &&
          a.angle !== last.angle &&
          (a.rx !== last.rx || a.rz !== last.rz)
        ) {
          a.rotation = { rx: a.rx, rz: a.rz, angle: a.angle }
          a.rx = last.rx
          a.rz = last.rz
          a.angle = last.angle
        }
        // An hourly decision may move a waypoint to the other side of a
        // rack. Travel there over several frames, even on an empty path.
        // The extra allowance helps moving actors catch up after detours.
        // At rest their resolved stance is the anchor. Repeatedly steering
        // back towards an occupied waypoint makes an idle body shake.
        // Only use a full sprint to catch up if actually far behind.
        // On a slow approach a fixed boost at a corner looks like a jump.
        const correction = a.sprinting
          ? min(7 * elapsed, delta + elapsed * (1 + 4 * hypot(last.tx - last.x, last.tz - last.z)))
          : 4 * elapsed
        a.budget = delta > 1e-10 ? min(delta + correction, elapsed * (a.sprinting ? 40 : 22)) : 0
        // Travel at the assigned walking pace even when a short leg ends
        // mid-hour. A detour can still have ground left to cover.
        if (a.pace && (delta > 1e-10 || last.finishing)) {
          a.budget = elapsed * a.pace
          a.finishing = true
        }
      }
      if (a.bed) {
        if (!a.door) a.bypass = true
        // Two arrivals can block one another on the last step. After a
        // quarter hour without progress, accept the free patch under this
        // roof. The doorway and the walk to the shelter remain off limits.
        else if (a.bed.restUntil && !a.budget && last.door === a.door &&
          last.bed?.restUntil === a.bed.restUntil && hypot(a.x-a.door.x, a.z-a.door.z) < 0.95 * metre &&
          (last.matWait >= 0.25 || (last.x === last.fromX && last.z === last.fromZ))) {
          a.matWait = (last.matWait ?? 0) + elapsed
        }
        // The target stops at the mat before the actor necessarily does.
        // Finish the trip at walking speed, then anchor the resting pose.
        if (!a.budget && !onMat(a, metre)) a.budget = 6 * metre * elapsed
      } else if (a.stance && a.budget != null) {
        a.budget = min(elapsed * 4 * metre, hypot(a.x-a.tx,a.z-a.tz) + (a.bypass ? 1 : 0))
      } else if (!a.pace && a.goal && a.bypass && a.budget && !a.route?.length) {
        // After rounding the corner, spread the remaining distance over
        // the rest of the leg instead of racing ahead and stopping.
        const remaining = hypot(a.tx - a.goal.x, a.tz - a.goal.z)
        const targetStep = hypot(a.tx - last.tx, a.tz - last.tz)
        const distance = hypot(a.x - a.goal.x, a.z - a.goal.z)
        a.budget = min(a.budget, (targetStep * distance) / (remaining + targetStep))
      }
      if (a.goal) {
        a.goalX = a.goal.x
        a.goalZ = a.goal.z
      }
      this.place(a)
      next.set(a.owner, a)
      this.moving.add(a)
    }
    for (let a of actors) {
      if (a.rotation) {
        const rotated = { ...a, ...a.rotation, rotation: null }
        a.rotation = null
        if (this.open(rotated)) {
          a.removed = true
          a = rotated
          this.moving.add(a)
          next.set(a.owner, a)
        }
      }
      if (a.budget > 0) {
        a.fromX = a.x
        a.fromZ = a.z
        this.advance(a, a.budget)
        if (a.finishing && (hypot(a.x-a.tx,a.z-a.tz) < .02*metre ||
            (a.x === a.fromX && a.z === a.fromZ && a.tx === a.goal.x && a.tz === a.goal.z)))
          a.finishing = false
        if (a.x !== a.fromX || a.z !== a.fromZ) {
          // Keep the old grid entry inactive and index the entire sweep.
          a.removed = true
          const moved = { ...a, removed: false }
          this.moving.add(moved)
          next.set(a.owner, moved)
        }
      }
    }
    this.prior = next
    return next
  }
}

export function animalSize(a, time) {
  const growth = min(1, max(0, (time - a.born) / a.maturity))
  return (a.kind === 9 ? 0.81 : 1) * a.profile.scale * a.body * (0.46 + 0.54 * Math.sqrt(growth))
}
export function bodyBox(w, p, [x, z, , frame], metre = defaultMetre) {
  if (p.type === 'animal') {
    const size = animalSize(p, w.time) * metre
    // A compact upright collider leaves room for the head, tail and
    // paws to swing. Turning in cover no longer widens a solid rectangle.
    const radius = size * (p.kind === 9 ? 0.54 : p.kind === 3 || p.kind === 8 ? 0.41 : 0.32)
    const clearance = p.kind === 4 ? 0.7 : p.kind === 7 ? 0.52 : 0.37
    return {
      owner: p,
      x,
      z,
      rx: radius,
      rz: radius,
      stepHeight: size * clearance,
      sprinting: frame.run > 0,
      strideScale: max(0.47 * metre, size),
      h: size * 1.52,
      angle: frame.facing ?? p.angle,
    }
  }
  const metrics = physique(p, floor((w.time - p.born) / yearHours(w)))
  const scale = metrics.scale * metre
  const rest = frame?.sleep > 0.52
  // Hands and carried items can overhang the footprint.
  const radius = rest && frame.door ? 0.21 * scale : scale * (0.225 * metrics.width + 0.025)
  const span = rest && !frame.door ? scale * 0.58 : 0
  const angle = frame?.facing ?? p.angle
  return {
    owner: p,
    x,
    z,
    rx: radius + span * abs(sin(angle)),
    rz: radius + span * abs(cos(angle)),
    sprinting: frame?.run > 0,
    stepHeight: rest ? 0 : scale * 0.32,
    strideScale: scale,
    h: scale * (rest ? 0.51 : 1.56),
    door: frame?.door,
  }
}

export function populate(field, w, layout, covered, scene) {
  const { metre } = field
  const hutRadius = 1.65 * metre
  field.objects = new Grid()
  for (const c of w.tribes)
    if (c.size && !c.relocation) {
      field.add(c, 1.11 * metre, 1.11 * metre, 0.65 * metre)
      for (const side of [-1, 1])
        field.add({ x: c.x + side * 2.7 * metre, z: c.z - 0.8 * metre },
          0.15 * metre, 0.15 * metre, 3.77 * metre)
      field.add(storeSite(c, metre), 1.69 * metre, 0.62 * metre, 1.15 * metre)
      for (const h of layout(c).slice(0, shelterCount(shelterSize(c, scene))))
        field.add(h, hutRadius, hutRadius, 2.38 * metre)
    }
  for (const g of w.groves)
    if (!covered.has(g)) {
      const k = metre * (g.mature > w.time ? 0.42 : 1)
      field.add(g, 0.14 * k, 0.14 * k, 0.86 * k)
    }
  for (const b of w.wood)
    if (b.available && !covered.has(b)) {
      const n = Math.ceil(b.available / 2)
      field.add({ x: b.x + 0.83 * metre, z: b.z + 0.105 * metre * (n - 1) },
        0.58 * metre, (0.11 + 0.105 * n) * metre, 0.15 * n * metre)
    }
  for (const c of w.carcasses)
    if (c.available) {
      const k = carcassScale(c, metre)
      field.add(c, 0.56 * k, 1.02 * k, 0.85 * k)
    }
  for (const d of w.deposits || []) field.add(d, 0.73 * metre, 0.73 * metre, metre * (d.available ? 1.9 : 0.3))
}
