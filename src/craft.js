// A trial changes one property of a piece of wood. The ordering matters:
// bending hot wood and heating a bent strip produce different shapes.
// These dimensionless trade-offs are gameplay assumptions, not measured data.
const processes = {
  split(s) {
    s.flex += 0.48 * s.mass
    s.mass *= 0.76
    s.strength *= 0.76
  },
  bend(s) {
    s.curve += 0.63 * s.flex
    s.strength *= 0.69 + 0.23 * s.flex
    s.flex *= 0.75
  },
  taper(s) {
    s.tip += 0.65 * s.strength
    s.mass *= 0.88
    s.strength *= 0.88
  },
  heat(s) {
    s.strength *= Math.max(0, 1.16 - 0.26 * s.char)
    s.char += 0.45
    s.flex *= 0.65
  },
  weave(s) {
    s.cover += 0.65 * s.flex
    s.curve += 0.20 * s.flex
    s.strength += 0.28 * s.flex
    s.flex *= 0.64
  },
}
const operations = Object.keys(processes)
// Interfaces to actions that already consume time and resources. No named
// tool, technology tree, discovery date or chance of success.
const demands = {
  wood: s => s.curve * s.strength,
  forage: s => (s.cover + s.curve * 0.5) * s.strength,
  fire: s => s.cover + s.char * s.strength,
  fish: s => (s.tip + s.curve) * s.strength,
  hunt: s => s.tip * s.strength ** 2,
  butcher: s => s.tip / (0.25 + s.mass),
  fetch: s => s.cover * s.strength,
}
export function design(task, steps) {
  const shape = {mass:1, strength:1, flex:0.35, curve:0, cover:0, tip:0, char:0}
  for (const step of steps) processes[step](shape)
  const merit = demands[task](shape) - 0.056 * steps.length - 0.08 * shape.mass
  // Diminishing benefit. The best single design for this task is used.
  const value = Math.round(1000 * (1 - Math.exp(-Math.max(0, merit)))) / 1000
  return task === 'wood' ? Math.round(2 * value) / 2 : value
}

export function project(p) {
  let best
  for (const [task, count] of Object.entries(p.practice)) {
    if (!Object.hasOwn(demands, task)) continue
    const parent = p.tools?.[task]
    const cost = Math.ceil((3 + (parent?.steps.length ?? 0) ** 2) / (0.5 + p.genes.learn))
    const effort = count - (p.trials?.[task]?.spent ?? 0)
    if (effort < cost || (best && best.pressure >= effort / cost)) continue
    const index = p.trials?.[task]?.attempts ?? 0
    // Try operations in personal order. After one pass, also borrow
    // processes observed in other work. No access to the world's archive.
    const steps = parent?.steps.slice() ?? []
    const sources = Object.values(p.tools ?? {}).filter(s => s !== parent)
    const offset = Math.floor(p.genes.dexterity * operations.length) + p.id
    const cycle = Math.floor(index / operations.length)
    const donor = cycle % 2 && sources.length ? sources[Math.floor(cycle / 2) % sources.length] : null
    const op = operations[(index + offset) % operations.length]
    if (donor) steps.push(...donor.steps.slice(-1))
    // A discarded intermediate can become useful after another operation.
    // Retry it only after spending more practice, work and material.
    const rejected = p.trials?.[task]?.rejected
    if (!donor && rejected && index % 2) steps.push(rejected)
    steps.push(op)
    const id = [task,...steps].join('-')
    best = {task, steps, id, cost, pressure:effort / cost,
      name:task + ' · ' + steps.join(' → '), needs:[parent?.id,donor?.id].filter(Boolean)}
  }
  return best
}

export function prototype(w, p, idea) {
  const {id, task, steps, name, needs, cost} = idea
  const trials = ((p.trials ??= {})[task] ??= {attempts:0, spent:0})
  trials.spent += cost
  trials.attempts++
  const merit = design(task, steps)
  const before = p.tools?.[task]?.merit ?? 0
  p.lastTrial = {at:w.time, name, before, merit}
  if (merit <= before || p.know?.[id]) {
    trials.rejected = steps.at(-1)
    return false
  }
  delete trials.rejected
  // Preserve the first documented route to each process.
  w.innovation.designs[id] ??= {task, steps, id, name, needs, merit,
    effect:task + ' · ' + Math.round(merit * 100) + '%'}
  return true
}

export function equip(p, design) {
  const tools = p.tools ??= {}
  if (!(tools[design.task]?.merit >= design.merit)) tools[design.task] = design
}

// Planning and harvesting must agree on capacity even before the next use.
export const extraPlants = p => p.tools?.forage ? Math.round(2 * p.tools.forage.merit) : p.know?.sling ? 2 : 0
