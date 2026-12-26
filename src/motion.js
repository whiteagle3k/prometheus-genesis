const TAU = Math.PI * 2
const smooth = value => {
  const x = Math.max(0, Math.min(1, value))
  return x*x*x*(x*(6*x-15)+10)
}
const envelope = (x, start, peak, hold, end) =>
  smooth((x-start)/(peak-start)) * (1-smooth((x-hold)/(end-hold)))

// Slight variations in cadence without random draws or a new clock per
// character. Water effects and both rig detail levels use the same phase.
export function rhythm(id, seconds) {
  const base = (seconds * (2.65 + (id % 5) * .16) + id * 2.4) / TAU
  return (base + .25 + .042 * Math.sin(base*1.83 + id) + .02 * Math.sin(base*.93)) % 1
}

// This cache belongs to the view's avatar, never to the model. Only ease
// across changes of posture. A continuous thrust or step keeps its timing.
const channels = ['bend','bob','left','right','spear','focus','strain','friendly','chew','run','weight','transfer']
export function blendPosture(cache, current, action, hour, seconds) {
  const key = current.rest > .5 ? 'rest' : current.weight ? 'laden' :
    current.task ? 'work:' + current.task : current.walk ? 'walk' : action
  current.reset = !cache.last || hour < cache.hour || hour > cache.hour+1 ||
    seconds < cache.seconds || seconds-cache.seconds > .55
  if (current.reset) {
    cache.from = null
  } else if (cache.key !== key) {
    cache.from = cache.last
    cache.start = seconds
  }
  if (cache.from) {
    const t = smooth((seconds-cache.start)/.34)
    if (t >= 1) cache.from = null
    else for (const k of channels) {
      // A stowed tool has no prior angle to sweep through.
      if (k === 'spear' && !cache.from.spear) continue
      current[k] = cache.from[k] + t*(current[k]-cache.from[k])
    }
  }
  cache.last = current
  cache.key = key
  cache.hour = hour
  cache.seconds = seconds
  return current
}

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
    working && p.frame?.atSite !== false && !resting && (!moving || p.action === 'hunt' || p.action === 'butcher')
      ? p.action
      : ''
  const breath = Math.sin(seconds * (1.45 + .072 * (p.id % 7)) + p.id * 2.4)
  const cycle = rhythm(p.id,seconds)
  const cast = p.frame?.cast
  const chopping = task === 'wood' || task === 'butcher'
  // Drive the tool down faster than the return. The bracing hand shifts
  // earlier and stays put through impact. Alternate arms on a gathering reach.
  const swing = chopping ? envelope(cycle,.07,.63,.77,.99) :
    task === 'forage' ? envelope(cycle,.12,.43,.63,.98) :
    p.action === 'drink' || p.action === 'eat' ? envelope(cycle,.09,.38,.55,.81) :
    .5 - .5 * Math.cos(cycle * TAU)
  const support = envelope((cycle+.13)%1,.06,.46,.56,.81)
  const reach = 1 - swing
  const strike = task === 'fish' ? (cast?.thrust ?? 0) : reach ** 4
  const phase = (cycle - .25) * TAU
  let bend = 0,
    right = 0,
    left = 0,
    spear = 0,
    handsFree = false
  const frame = p.frame
  const run = frame?.run ?? 0
  const carrying = p.load || p.errand?.wood || frame?.drop
  const transfer = frame?.lower || 0
  const weight = carrying ? Math.min(1, .2 + Math.abs(p.load || frame?.drop?.load || p.errand?.wood || 0) / 10) : 0
  if (resting) {
    handsFree = true
    right = 0.28
    left = 0.22
  } else if (p.fieldTrip?.role==='pull') {
    handsFree=true
    bend=.28+.035*step
    left=right=.48
  } else if (carrying) {
    handsFree = true
    bend = .035 + .046 * weight + .37 * transfer
    right = .85 + .014 * breath - .28 * transfer + .025 * step
    left = .86 + .012 * breath - .28 * transfer - .025 * step
  } else if (task==='hunt' && frame?.throwing) {
    const shot=frame.throwing
    bend=.08-.14*shot.draw+.31*shot.extend-.14*shot.follow
    spear=shot.angle
    right=1.1+shot.draw-.85*shot.follow
    left=.55+.65*shot.draw-.95*shot.extend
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
    const aim = cast?.aim ?? 0, lift = cast?.lift ?? 0
    bend = .121 + .036*aim + .104*strike - .057*lift + .007*breath
    right = 1.36 + .018*breath - .66*strike
    left = .96 + .034*breath + .12*aim
    spear = 2.43 - .39*lift - (.063+.008*breath)*(1-aim)*(1-lift)
  } else if (task === 'wood' || task === 'butcher' || task === 'forage') {
    handsFree = true
    const gathering = task === 'forage'
    const deep = task === 'butcher' ? .44 : task === 'wood' ? .38 : .315
    const weightShift = 1 - envelope((cycle+.044)%1,.04,.55,.72,.99)
    bend = deep + weightShift * (gathering ? .154 : .128)
    right = .27 + (gathering ? .93 : 1.34) * swing + .009 * breath
    left = gathering ? 1.04 - .64 * support : .35 + .116 * support
  } else if (!resting && !moving) {
    if (frame?.survey?.still) {
      // Inspect the ground, then lift the free arm to scan the horizon.
      const down=frame.survey.ground
      const shade=(1-down)*(.5+.5*Math.sin(seconds*.89+p.id))
      bend=.044+.29*down+.012*breath
      left=.13+.63*down+1.6*shade
      right=.16+.18*down
    } else if (p.action === 'drink' || p.action === 'eat') {
      handsFree = true
      right = 1.1 + swing * 0.91
      bend = .047 * swing
      left = .19 + .16 * support
    } else if (['fire', 'care', 'invent', 'fetch', 'study', 'kindle'].includes(p.action)) {
      handsFree = true
      const handwork = p.action === 'invent' || p.action === 'study'
      const coals = p.action === 'fire' || p.action === 'kindle'
      bend = handwork ? .115 + .033 * reach : (coals ? .21 : .17) + .086 * reach
      right = handwork ? .92 + .28 * swing : .56 + swing * (coals ? .48 : .56)
      left = handwork ? 1.12 - support * .17 : .72 - support * .32
    }
  }
  if (frame?.duck) {
    bend = Math.max(bend, 0.39 * frame.duck)
    handsFree = true
  }
  const bob = resting
    ? 0
    : (0.024 + 0.086 * run) * Math.abs(step) + 0.007 * breath - bend - 0.06 * run
  const meal = !moving && (p.action === 'eat' || p.action === 'drink')
  const chew = meal && p.action === 'eat' ? (0.5 + 0.5 * Math.sin(phase * 3)) * (1 - envelope(cycle,.1,.34,.57,.68)) : 0
  const focus =
    ['forage', 'fish', 'hunt', 'wood', 'butcher'].includes(task) ||
    (!moving && ['fire', 'invent', 'care', 'fetch', 'study', 'kindle'].includes(p.action))
      ? 1
      : 0
  const friendly = !moving && !carrying && ['care', 'eat', 'home'].includes(p.action) ? 1 : 0
  const strain = carrying
    ? .22 + weight * .44
    : task === 'hunt'
      ? (frame?.thrust ?? strike)
      : task === 'fish'
        ? strike
        : ['wood', 'butcher'].includes(task)
          ? reach
          : 0
  const pass = Math.cos(frame?.stridePhase ?? seconds * 6 + p.id) * walk
  if (run && !carrying && !spear && !handsFree && p.action === 'hunt') spear = 1.09 + 0.08 * step
  if (!spear && !handsFree) spear = ['hunt','fish','attack'].includes(p.action) ? .91 : .14
  const result = {
    hour,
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
    support,
    weight,
    breath,
    transfer,
    meal,
    walk,
    pass,
  }
  return p.posture ? blendPosture(p.posture,result,p.action,hour,seconds) : result
}

// Presentation state lives on the resolved footprint, never on a saved
// person or animal. The clock here is fractional model hours, not frames.
export function faceTowards(from, to, elapsed) {
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  const limit = 12.5 * elapsed
  return from + Math.max(-limit, Math.min(limit, delta * (1 - Math.exp(-18 * elapsed))))
}

export function settleStride(box, old, frame, elapsed, size, metre = 0) {
  const wild = box.angle != null
  let facing = wild ? box.angle : frame.facing
  let walk = frame.walk
  let cycles = frame.travelled / ((frame.stride || 1.32) * size)
  if (old && elapsed > 0 && elapsed <= 1.01) {
    const dx = box.x - old.x, dz = box.z - old.z
    const distance = Math.hypot(dx, dz)
    // Measuring a fixed minimum distance per frame toggled the gait at
    // real time whenever the frame rate changed. Use ground speed instead.
    const dt = metre ? 3600 * elapsed : elapsed
    const desired = metre ? Math.min(1, distance / (dt * metre * .72)) : Math.min(walk, distance / elapsed)
    const rate = desired >= old.walk ? 18 : 13
    walk = old.walk + (desired - old.walk) * (1 - Math.exp(-rate * dt))
    if (walk < 0.001 && !desired) walk = 0
    if (desired && (box.side || box.bypass) && !frame.thrust && !frame.inside)
      facing = Math.atan2(dx, dz)
    facing = faceTowards(old.heading, facing, dt)
    if (frame.run) frame.run *= Math.min(1, walk * 1.5)
    // Preserve the planted foot across hours and when a detour is longer
    // than the planned route. A correction at a spawn is not a stride.
    cycles = old.cycles + Math.min(distance / ((frame.stride || 1.32) * size), dt * (7 + 7 * (frame.run || 0)))
  }
  box.heading = frame.facing = facing
  box.walk = frame.walk = walk
  // The tail shader runs at 1.86 times the stride frequency. Both
  // oscillators wrap together every 50 strides (93 tail cycles).
  box.cycles = cycles % 50
  frame.stridePhase = (wild ? box.owner.uid : box.owner.id) + Math.PI * 2 * box.cycles
}
