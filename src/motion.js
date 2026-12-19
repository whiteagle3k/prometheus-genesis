// Visual poses only. A goal can include a long walk to a site. Do not start
// the repeated work gesture until the simulation records work at that site.
export function pose(p, hour, seconds, step, resting) {
  const working = p.work?.at === hour && p.work.action === p.action
  const task = working && (!step || p.action === 'hunt' || p.action === 'butcher') ? p.action : ''
  const phase = seconds * (2.65 + (p.id % 5) * 0.16) + p.id * 2.4
  const swing = 0.5 + 0.5 * Math.sin(phase)
  const reach = 1 - swing
  const strike = reach ** 4
  let bend = 0,
    right = 0,
    left = 0,
    spear = 0,
    handsFree = false
  const frame = p.frame
  const carrying = p.load || frame?.drop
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
    bend = 0.09 + 0.145 * thrust
    right = 0.48 + 1.21 * thrust + 0.026 * Math.sin(phase)
    left = 0.74 + 0.48 * thrust
    spear = 1.25 + 0.62 * thrust
  } else if (frame?.parcel) {
    handsFree = true
    bend = 0.28 * (1 - (frame?.phase || 0))
    right = left = 0.55
  } else if (task === 'fish') {
    bend = 0.17 + 0.223 * strike
    right = 1.45 - 0.85 * strike
    left = 0.81 + 0.32 * swing
    spear = 1.98 + 0.57 * strike
  } else if (task === 'wood' || task === 'butcher' || task === 'forage') {
    handsFree = true
    const gathering = task === 'forage'
    bend = (gathering ? 0.31 : 0.42) + reach * 0.148
    right = 0.29 + (gathering ? 0.93 : 1.34) * swing
    left = gathering ? 1.05 - 0.71 * swing : 0.42
  } else if (!resting && !step) {
    if (p.action === 'drink' || p.action === 'eat') {
      handsFree = true
      right = 1.1 + swing * 0.91
      bend = 0.04 * swing
    } else if (['fire', 'care', 'invent', 'fetch'].includes(p.action)) {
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
  const bob = resting ? 0 : 0.024 * Math.abs(step) + 0.013 * Math.sin(phase * 0.66) - bend
  return { bend, bob, right, left, spear, handsFree, task }
}
