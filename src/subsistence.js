import { clamp } from './island.js'
import { yearHours } from './species.js'

// Scenario assumptions, not estimated Palaeolithic frequencies. Body mass and
// individual strength are already in power. This residual applies to spear
// force alone, not walking, learning, energy expenditure or inheritance.
export function thrust(w, p) {
  const power = p.body?.power ?? p.genes.strength
  if (!w.specialize) return power
  const maturity = clamp(((w.time - p.born) / yearHours(w) - 12) / 7)
  return clamp(power * (1 + maturity * (p.sex ? -0.17 : 0.13)))
}

// Starting experience only. Children acquire skills through ordinary
// observation, practice and teaching. No inherited job or forbidden skill.
export function experience(p) {
  if (!p.skills.spear) return
  if (p.sex) {
    p.skills.gather += 0.2
    p.skills.spear *= 0.65
  } else p.skills.gather -= 0.1
}

export function careLoad(w, p) {
  const infant = w.people[p.youngest]
  if (infant && !infant.died && w.time - infant.born < 3 * yearHours(w)) return 1
  if (!p.due) return 0
  return 0.3 + 0.65 * clamp(1 - (p.due - w.time) / (0.75 * yearHours(w)))
}

export function huntWeight(w, p, prey) {
  const care = careLoad(w, p)
  if (prey.scale < 0.6) return 1 - 0.4 * care
  const margin = thrust(w, p) + 0.18 * p.skills.spear - 0.51 - 0.14 * prey.risk
  return (0.05 + 1.1 * clamp(margin / 0.18)) * (1 - 0.9 * care)
}
