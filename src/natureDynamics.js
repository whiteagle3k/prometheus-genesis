// Short, opt-in game disturbances. The ordinary simulation never imports or
// installs these rules. Durations and magnitudes are design parameters.
import { clamp, clearPath, dist, height, land, rand } from './island.js'
import { DAY } from './species.js'
import { zoneFor } from './scenarios.js'
import { growFromSoil } from './field.js'

const pulses = {
  cold: { spoil: 0.8, growth: 0.85 },
  spring: { spoil: 1.18 },
  river: { water: 1.35 },
  drought: { water: 0.62, growth: 0.72, spoil: 0.88 },
  wind: {},
}

// A temporary multiplier is visible only during this one engine call. Annual
// rules from a different experiment retain their own values and expiry.
function step(w, modifiers, tick) {
  if (!modifiers || (w.time + 1) % DAY || !Object.keys(modifiers).length) return tick(w)
  const prior = w.conditions
  const conditions = prior?.until < w.time + 1 ? {} : { ...prior }
  for (const [k, v] of Object.entries(modifiers)) conditions[k] = (conditions[k] ?? 1) * v
  conditions.until = w.time + 1
  w.conditions = conditions
  try {
    tick(w)
  } finally {
    if (prior && !(prior.until < w.time)) w.conditions = prior
    else delete w.conditions
  }
}

// A little new growth even in a zero-growth winter. Harvested and immature
// patches still obey their rest clocks and carrying capacities.
function thaw(w, stats) {
  const warmth = 0.44 * zoneFor(w).growth[0] * (w.weather ? 1.15 : 0.9)
  for (const g of w.groves) {
    if (w.time < g.rest || w.time < g.mature || g.amount >= g.capacity) continue
    const aspect = clamp((height(g.x, g.z - 1) - height(g.x, g.z + 1)) / 3, -1, 1)
    const growth = warmth * (1 + 0.4 * aspect) * (0.6 + 0.8 * g.genes.growth)
    const before = g.amount
    if (w.field) growFromSoil(w, g, growth)
    else g.replenish(growth)
    stats.newGrowth += g.amount - before
  }
}

// Offer a single downhill destination to exposed grazers. They travel using
// the normal gait, so a pursuit, water visit or mate may interrupt the trip.
function descend(w, stats) {
  for (const a of w.animals) {
    if (a.dead || a.kind >= 6 || !a.adult(w.time) || a.flee > w.time || a.mate) continue
    const elevation = height(a.x, a.z)
    if (elevation <= 4) continue
    let goal,
      best = 12
    for (const g of w.groves) {
      const gap = dist(a, g)
      if (gap >= best || !g.available || height(g.x, g.z) > elevation - 1.5 || !clearPath(a, g))
        continue
      best = gap
      goal = g
    }
    if (!goal) continue
    a.dest = { x: goal.x, z: goal.z }
    a.path = null
    stats.downhill++
  }
}

// High water connects nearby reaches within a basin. A reach participates
// at most once. Keep every transferred adult and leave eggs in place.
function disperse(w, stats) {
  const used = new Set()
  for (const donor of w.fish) {
    if (used.has(donor) || donor.available < donor.capacity / 2) continue
    const receiver = w.fish.find(
      (r) =>
        !used.has(r) &&
        r.river === donor.river &&
        (!w.riverRecovery || !!r.grayling === !!donor.grayling) &&
        donor.available - r.available >= 4 &&
        r.capacity - r.amount >= 1 &&
        dist(donor, r) < 23,
    )
    if (!receiver) continue
    const amount = donor.take(1)
    receiver.replenish(amount)
    stats.fishMoved += amount
    used.add(donor)
    used.add(receiver)
  }
}

function exposure(w, state) {
  const { kind, stats } = state
  if (kind === 'spring') {
    if (!(w.time % DAY)) thaw(w, stats)
    return
  }
  if (kind === 'river' && !(w.time % DAY)) disperse(w, stats)
  if (kind === 'cold') {
    if (!(w.time % DAY)) descend(w, stats)
    for (const c of w.tribes) {
      const loss = Math.min(0.18, c.fire)
      c.fire -= loss
      stats.fireLoss += loss
    }
  }
  for (const p of w.people) {
    if (p.died) continue
    const camp = w.tribes[p.tribe]
    if (kind === 'cold' && !(p.warm > w.time) && !(camp.fire > 0 && dist(p, camp) <= 6)) {
      p.energy = Math.max(0, p.energy - 0.45)
      stats.coldHours++
    } else if (
      kind === 'river' &&
      (height(p.x, p.z) <= 0.38 ||
        ((p.action === 'fish' || p.action === 'fetch') && w.springs.some((s) => dist(s, p) < 2)))
    ) {
      // The current increases exertion while existing fords remain connected.
      p.energy = Math.max(0, p.energy - (p.load ? 1.2 : 0.8))
      stats.riverHours++
    } else if (kind === 'drought') {
      const before = p.thirst
      p.thirst = Math.min(110, before + (w.weather ? 0.08 : 0.22))
      stats.extraThirst += p.thirst - before
    }
  }
}

const limit = 12

// Select the storm's strike from existing exposed fuel, independently of
// the player's timing, people, animals and the world's random streams.
function strike(w) {
  const storm = { seed: w.origin ^ w.time ^ 0x6c69746e }
  const angle = (Math.floor(rand(storm) * 8) * Math.PI) / 4
  let site,
    best = -1
  for (const wood of w.wood) {
    if (wood.available < 2 || !land(wood.x, wood.z)) continue
    const score = rand(storm) * (0.5 + wood.available / 12) * (0.8 + height(wood.x, wood.z) / 18)
    if (score > best) {
      site = wood
      best = score
    }
  }
  if (!site) return null
  return {
    x: site.x,
    z: site.z,
    angle,
    windX: 0,
    windZ: 0,
    moisture: w.weather ? 0.22 : 0.1,
    cells: [],
    scar: [],
    people: [],
    animals: [],
  }
}

function ignite(w, state, { x, z }) {
  const { fire, stats } = state
  let fuel = 0
  for (const wood of w.wood) {
    if (wood.x !== x || wood.z !== z) continue
    const burned = wood.take(wood.available)
    stats.woodLost += burned
    fuel += burned
  }
  for (const g of w.groves) {
    if (g.x !== x || g.z !== z) continue
    const burned = g.take(Math.ceil(g.available * 0.75))
    stats.plantsLost += burned
    fuel += burned
    g.rest = Math.max(g.rest, w.time + 2 * DAY)
  }
  if (!fuel) return
  // Debit each resource once. Combustion draws down the finite fuel already
  // removed from the patch. Recovery uses the normal daily regrowth.
  fire.scar.push({ x, z })
  fire.cells.push({ x, z, fuel, heat: Math.min(1, fuel / 4) })
  stats.burned++
}

function dryLink(a, b, d) {
  const steps = Math.ceil(3 * d)
  for (let i = 1; i < steps; i++) {
    if (!land(a.x + ((b.x - a.x) * i) / steps, a.z + ((b.z - a.z) * i) / steps)) return false
  }
  return true
}

function spread(w, state) {
  const f = state.fire
  let best = 0.14,
    next
  for (const a of f.cells) {
    if (a.heat < 0.25) continue
    const base = height(a.x, a.z)
    for (const b of w.groves) {
      if (!b.available || Math.abs(a.x - b.x) > 7 || Math.abs(a.z - b.z) > 7) continue
      const d = dist(a, b)
      if (!d || d > 7 || f.scar.some((c) => c.x === b.x && c.z === b.z)) continue
      const tailwind = ((b.x - a.x) * f.windX + (b.z - a.z) * f.windZ) / d
      const grade = clamp((height(b.x, b.z) - base) / d, -0.5, 0.5)
      const score =
        (a.heat *
          (1 - f.moisture) *
          Math.min(1, b.available / 5) *
          (1 + 0.9 * tailwind) *
          (1 + grade)) /
        (1 + d * 0.25)
      if (score > best && dryLink(a, b, d)) {
        best = score
        next = b
      }
    }
  }
  if (next) ignite(w, state, next)
}

// A widening downwind plume plus a short contact radius. No direct damage
// or deaths. The existing retreat and flight routines choose the actual path.
function smoke(f, p) {
  const dx = Math.cos(f.angle),
    dz = Math.sin(f.angle)
  for (const c of f.cells) {
    const x = p.x - c.x,
      z = p.z - c.z,
      depth = x * dx + z * dz
    if (
      x * x + z * z < 12 ||
      (depth > 0 && depth < f.reach * c.heat && Math.abs(x * dz - z * dx) < 2 + depth * 0.3)
    )
      return c
  }
}

function clearerGround(f, a, source) {
  const away = Math.atan2(a.z - source.z, a.x - source.x)
  for (const turn of [0, 1, -1, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
    const x = Math.round(a.x + 8 * Math.cos(away + turn))
    const z = Math.round(a.z + 8 * Math.sin(away + turn))
    if (land(x, z) && !smoke(f, { x, z }) && dryLink(a, { x, z }, dist(a, { x, z }))) return { x, z }
  }
}

function respond(w, state) {
  const { fire: f, stats } = state
  for (const a of w.animals) {
    if (a.dead || a.flee > w.time) continue
    const source = smoke(f, a)
    if (!source) continue
    const dest = clearerGround(f, a, source)
    if (!dest) continue
    a.waterhole = a.path = a.pursuit = null
    a.dest = dest
    a.flee = w.time + 5
    if (!f.animals.includes(a.uid)) f.animals.push(a.uid)
  }
  for (const p of w.people) {
    if (p.died || !smoke(f, p)) continue
    if (!f.people.includes(p.id)) f.people.push(p.id)
    p.mood.arousal = 1
    p.fear = clamp(p.fear + 0.12)
    p.energy = Math.max(0, p.energy - 0.8)
    const c = w.tribes[p.tribe]
    if (dist(c, p) > 6 && !smoke(f, c)) p.retreat = Math.max(p.retreat, w.time + 4)
  }
  stats.peopleExposed = f.people.length
  stats.animalsFled = f.animals.length
}

function wildfire(w, state) {
  const first = state.start === w.time
  if (first) state.fire = strike(w)
  const f = state.fire
  if (!f) return
  const speed = state.active ? 1 : 0.35
  f.windX = Math.cos(f.angle) * speed
  f.windZ = Math.sin(f.angle) * speed
  f.reach = 6 + 12 * speed
  if (first) ignite(w, state, f)
  else {
    f.moisture = clamp(f.moisture * 0.84 + (w.weather ? 0.14 : 0.025) - speed * 0.036)
    for (const c of f.cells) {
      c.fuel -= 0.38 + f.moisture * 0.64 + speed * 0.08
      c.heat = clamp(c.fuel / 4) * (1 - 0.45 * f.moisture)
    }
    f.cells = f.cells.filter((c) => c.fuel > 0)
    if (f.scar.length < limit && (w.time - state.start) % (state.active ? 2 : 4) === 0) spread(w, state)
  }
  if (f.cells.length) respond(w, state)
  else f.out ??= w.time
}

export function applyNature(w, event, tick) {
  const hour = w.time + 1
  let state = w.natureDynamics
  if (event && Object.hasOwn(pulses, event.kind) && event.start === hour) {
    state = w.natureDynamics = {
      kind: event.kind,
      start: hour,
      delay: !!event.delay,
      stats: {
        burned: 0,
        woodLost: 0,
        plantsLost: 0,
        peopleExposed: 0,
        animalsFled: 0,
        coldHours: 0,
        riverHours: 0,
        fireLoss: 0,
        newGrowth: 0,
        downhill: 0,
        fishMoved: 0,
        extraThirst: 0,
      },
    }
  }
  if (!state) return tick(w)
  const onset = state.start + (state.delay ? DAY : 0)
  state.active = hour >= onset && hour < onset + DAY
  step(w, state.active ? pulses[state.kind] : null, tick)
  if (state.kind === 'wind') {
    if (hour < state.start + 2 * DAY || state.fire?.cells.length) wildfire(w, state)
    if (state.fire?.out + 2 * DAY <= hour) delete state.fire
  } else if (state.active) exposure(w, state)
}
