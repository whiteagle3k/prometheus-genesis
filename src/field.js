import { height, dist, clamp } from './island.js'
import { yearHours } from './species.js'
import { eat, hungerKcal } from './nutrition.js'

// Optional field trial. Hunger units, portions and soil units are distinct.
// The regular historical runs use none of these additional costs.
export function fieldTrial() {
  return { travel: 0, pregnancy: 0, feeding: 0, initialSoil: 0, weathering: 0, decay: 0, uptake: 0 }
}
export const soilCapacity = 8
export function addSoil(w, g, n, source) {
  const added = Math.min(n, Math.max(0, soilCapacity - g.soil))
  g.soil += added
  w.field[source] += added
}
export function growFromSoil(w, g, potential) {
  const growth = Math.min(g.capacity - g.amount, (potential * g.soil) / soilCapacity, g.soil / 0.25)
  g.soil -= growth * 0.25
  w.field.uptake += growth * 0.25
  g.replenish(growth)
}
export function decay(w, position, units) {
  if (!(units > 0)) return
  let nearest,
    r = 9
  for (const g of w.groves) {
    const d = dist(g, position)
    if (d < r && g.soil < soilCapacity) {
      r = d
      nearest = g
    }
  }
  if (nearest) addSoil(w, nearest, units * 0.1, 'decay')
}
export function fieldCost(w, p, distance) {
  const load = Math.min(1, Math.abs(p.previousLoad || 0) / 12)
  const uphill = distance ? Math.max(0, height(p.x, p.z) - height(p.lastX, p.lastZ)) : 0
  const rain = w.weather ? 1.12 : 1
  const travel =
    ((distance * 0.065 + uphill * 0.24) * rain * (1 + 0.4 * load) * (p.body?.mass ?? 60)) / 60
  const pregnancy = p.due ? 0.08 + 0.27 * clamp(1 - (p.due - w.time) / (0.75 * yearHours(w))) : 0
  p.previousLoad = p.load
  w.field.travel += travel
  w.field.pregnancy += pregnancy
  return travel + pregnancy
}
export function feed(w, carer, child) {
  // A toddler at the hearth can take half of this meal from real stock.
  // The caregiver still supplies the rest, including any shortfall.
  if (w.sharedFeeding && w.time - child.born >= yearHours(w)) {
    const c = w.tribes[child.tribe]
    if (c.food && dist(child, c) <= 6)
      eat(c, child, false, Math.floor(child.hunger * hungerKcal / 2))
  }
  // Count the transfer only once. Baseline uses a flat caregiver charge.
  const cost = w.field || w.nutrition ? child.hunger : 14
  if (w.field) w.field.feeding += cost
  carer.hunger += cost
  child.hunger = 0
}
