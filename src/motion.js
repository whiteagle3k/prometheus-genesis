// Visual poses only. A goal can include a long walk to a site. Do not start
// the repeated work gesture until the simulation records work at that site.
export function pose(p, hour, seconds, step, resting) {
  const rest = p.frame?.sleep ?? (resting ? 1 : 0)
  const tired =
    Math.max(
      0,
      Math.min(1, (42 - (p.energy ?? 90)) / 36),
      p.ill ? 0.72 : 0,
      p.wound > hour ? 0.54 : 0,
    ) *
    (1 - rest)
  const fear = Math.max(p.fear || 0, p.action === 'flee' ? 0.82 : 0)
  const walk = resting ? 0 : (p.strideSpeed ?? Math.abs(step))
  const moving = walk > 0.001
  const working = p.work?.at === hour && p.work.action === p.action
  const task =
    working && !resting && (!moving || p.action === 'hunt' || p.action === 'butcher')
      ? p.action
      : ''
  const phase = seconds * (2.65 + (p.id % 5) * 0.16) + p.id * 2.4
  const swing = 0.5 + 0.5 * Math.sin(phase)
  const reach = 1 - swing
  // Prepare gradually, accelerate into the water and recover more slowly.
  const cycle = (phase / (2 * Math.PI) + 0.25) % 1
  const peak = Math.min(cycle / 0.32, (1 - cycle) / 0.139, 1)
  const strike = task === 'fish' ? 1 - peak * peak * (3 - 2 * peak) : reach ** 4
  let bend = 0,
    right = 0,
    left = 0,
    spear = 0,
    handsFree = false
  const frame = p.frame
  const run = frame?.run ?? 0
  const carrying = p.load || p.errand?.wood || frame?.drop
  if (resting) {
    handsFree = true
    right = 0.28
    left = 0.22
  } else if (carrying) {
    handsFree = true
    bend = 0.066 + 0.37 * (frame?.lower || 0)
    left = right = 0.85 + 0.036 * Math.sin(phase * 1.6) - 0.28 * (frame?.lower || 0)
  } else if (task === 'hunt') {
    const thrust = frame?.thrust ?? strike
    bend = 0.09 + 0.145 * thrust - 0.06 * run + 0.096 * (frame?.brace ?? 0)
    right = 0.48 + 1.21 * thrust + 0.026 * Math.sin(phase)
    left = 0.74 + 0.48 * thrust
    spear = 1.33 + (frame?.aimDown ?? 0.54) * thrust + 0.09 * run + step * run * 0.055
  } else if (frame?.parcel) {
    handsFree = true
    bend = 0.28 * (1 - (frame?.phase || 0))
    right = left = 0.55
  } else if (task === 'fish') {
    bend = 0.142 + 0.218 * strike + 0.027 * swing
    right = 1.39 + 0.093 * swing - 0.85 * strike
    left = 0.81 + 0.32 * swing
    spear = 2.05 + 0.53 * strike - 0.111 * swing
  } else if (task === 'wood' || task === 'butcher' || task === 'forage') {
    handsFree = true
    const gathering = task === 'forage'
    bend = (gathering ? 0.31 : 0.42) + reach * 0.148
    right = 0.29 + (gathering ? 0.93 : 1.34) * swing
    left = gathering ? 1.05 - 0.71 * swing : 0.42
  } else if (!resting && !moving) {
    if (p.action === 'drink' || p.action === 'eat') {
      handsFree = true
      right = 1.1 + swing * 0.91
      bend = 0.04 * swing
    } else if (['fire', 'care', 'invent', 'fetch', 'study', 'kindle'].includes(p.action)) {
      handsFree = true
      bend = 0.16 + 0.1 * reach
      right = 0.62 + swing * 0.62
      left = 0.84 - swing * 0.5
    }
  }
  if (frame?.duck) {
    bend = Math.max(bend, 0.39 * frame.duck)
    handsFree = true
  }
  const bob = resting
    ? 0
    : (0.024 + 0.086 * run) * Math.abs(step) + 0.013 * Math.sin(phase * 0.66) - bend - 0.06 * run
  const meal = !moving && (p.action === 'eat' || p.action === 'drink')
  const chew = meal && p.action === 'eat' ? (0.5 + 0.5 * Math.sin(phase * 3)) * reach : 0
  const focus =
    ['forage', 'fish', 'hunt', 'wood', 'butcher'].includes(task) ||
    (!moving && ['fire', 'invent', 'care', 'fetch', 'study', 'kindle'].includes(p.action))
      ? 1
      : 0
  const friendly = !moving && !carrying && ['care', 'eat', 'home'].includes(p.action) ? 1 : 0
  const strain = carrying
    ? 0.55
    : task === 'hunt'
      ? (frame?.thrust ?? strike)
      : task === 'fish'
        ? strike
        : ['wood', 'butcher'].includes(task)
          ? reach
          : 0
  const pass = Math.cos(frame?.stridePhase ?? seconds * 6 + p.id) * walk
  if (run && !carrying && !spear && !handsFree && p.action === 'hunt') spear = 1.09 + 0.08 * step
  return {
    bend,
    bob,
    right,
    left,
    spear,
    handsFree,
    task,
    rest,
    tired,
    fear,
    chew,
    focus,
    friendly,
    strain: Math.max(strain, 0.54 * run),
    run,
    swing,
    meal,
    walk,
    pass,
  }
}

// Presentation state lives on the resolved footprint, never on a saved
// person or animal. The clock here is fractional model hours, not frames.
export function faceTowards(from, to, elapsed) {
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  const limit = 18 * elapsed
  return from + Math.max(-limit, Math.min(limit, delta * (1 - Math.exp(-32 * elapsed))))
}

export function settleStride(box, old, frame, elapsed, size) {
  const wild = box.angle != null
  let facing = wild ? box.angle : frame.facing
  let walk = frame.walk
  let cycles = frame.travelled / ((frame.stride || 1.32) * size)
  if (old && elapsed > 0 && elapsed <= 1.01) {
    const dx = box.x - old.x, dz = box.z - old.z
    const distance = Math.hypot(dx, dz)
    // Measuring a fixed minimum distance per frame toggled the gait at
    // real time whenever the frame rate changed. Use ground speed instead.
    const desired = Math.min(walk, distance / elapsed)
    walk = old.walk + (desired - old.walk) * (1 - Math.exp(-32 * elapsed))
    if (walk < 0.001 && !desired) walk = 0
    if (desired && (box.side || box.bypass) && !frame.thrust && !frame.inside)
      facing = Math.atan2(dx, dz)
    facing = faceTowards(old.heading, facing, elapsed)
    if (frame.run) frame.run *= Math.min(1, walk * 1.5)
    // Preserve the planted foot across hours and when a detour is longer
    // than the planned route. A correction at a spawn is not a stride.
    cycles = old.cycles + Math.min(distance / ((frame.stride || 1.32) * size), elapsed * (7 + 7 * (frame.run || 0)))
  }
  box.heading = frame.facing = facing
  box.walk = frame.walk = walk
  // The tail shader runs at 1.86 times the stride frequency. Both
  // oscillators wrap together every 50 strides (93 tail cycles).
  box.cycles = cycles % 50
  frame.stridePhase = (wild ? box.owner.uid : box.owner.id) + Math.PI * 2 * box.cycles
}
