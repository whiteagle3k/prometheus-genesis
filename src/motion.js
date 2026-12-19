// Visual poses only. A goal can include a long walk to a site. Do not start
// the repeated work gesture until the simulation records work at that site.
export function pose(p, hour, seconds, step, resting) {
  const working = p.work?.at === hour && p.work.action === p.action
  const task = working ? p.action : ''
  const phase = seconds * (2.65 + (p.id % 5) * 0.16) + p.id * 2.4
  const swing = 0.5 + 0.5 * Math.sin(phase)
  const reach = 1 - swing
  const strike = reach ** 4
  let bend = 0,
    right = 0,
    left = 0,
    spear = 0,
    handsFree = false
  if (task === 'fish' || task === 'hunt') {
    const fish = task === 'fish'
    bend = (fish ? 0.105 : 0.064) + 0.107 * strike
    right = (fish ? 1.15 : 1.45) + (fish ? -0.46 : 0.22) * strike
    left = 0.63 + 0.31 * swing
    spear = fish ? 1.91 + 0.48 * strike : 1.58 + 0.39 * strike
  } else if (task === 'wood' || task === 'butcher' || task === 'forage') {
    handsFree = true
    const gathering = task === 'forage'
    bend = (gathering ? 0.235 : 0.18) + reach * 0.135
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
  const bob = resting ? 0 : 0.024 * Math.abs(step) + 0.013 * Math.sin(phase * 0.66) - bend
  return { bend, bob, right, left, spear, handsFree, task }
}
