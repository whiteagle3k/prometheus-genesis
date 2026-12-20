import { berryEnergy, nutEnergy, fieldMeatKcal, adultReference, watchDemand } from './calibration.js'
import { clamp } from './island.js'
import { DAY, YEAR } from './species.js'

// Integer metabolizable kcal per field unit. A unit is a food-specific load,
// not a universal mass. Only the stores below are debited when someone eats.
export const dayFood = 2400
export const hungerKcal = dayFood / 50
export const meatKcal = 2200
const plants = [1150, 1080, 800, 2300, 1420, 3900, 1440, 1260, 3100, 1300, 2120, 1320, 2100, 3300, 4200]
export const plantKcal = (kind, diet) => {
  if (diet?.forest && kind === 11) return berryEnergy
  if (diet?.forest && kind === 8) return nutEnergy
  return plants[kind] ?? 850
}
export const gameKcal = (w) => (w.calibration?.packs ? fieldMeatKcal : meatKcal)
export const totalKcal = (a) => a[0] + a[1] + a[2]
const empty = () => [0, 0, 0]
const source = { fruit: 0, meat: 1, fish: 2, marine: 2 }
const activity = { forage: 0, hunt: 1, butcher: 1, fish: 2 }
export function pantry(parent) {
  return {
    ...(parent?.forest ? { forest: true } : {}),
    ...(parent?.kg ? { kg: true } : {}),
    ...(parent?.learnedRates ? { learnedRates: true } : {}),
    // Optional sensitivity study. Affects net plant yield on arrival only.
    ...(parent?.plantYield == null ? {} : { plantYield: parent.plantYield }),
    stock: empty(),
    delivered: empty(),
    eaten: empty(),
    waste: empty(),
    hours: empty(),
    returns: empty(),
    weights: parent ? parent.weights.map((v) => 1 + (v - 1) * 0.6) : [1, 1, 1],
    focus: -1,
    shifts: 0,
    expense: 0,
    spill: 0,
  }
}
export function startNutrition(w) {
  w.nutrition = { initial: 0 }
  for (const c of w.tribes) {
    c.diet = pantry()
    if (w.calibration?.forest) c.diet.forest = true
    if (w.calibration?.packs) c.diet.kg = true
    if (w.calibration?.meals && w.calibration.profile !== 'pilot') c.diet.learnedRates = true
    c.diet.stock[0] = Math.round(c.food * dayFood)
    w.nutrition.initial += c.diet.stock[0]
  }
}
// Split a mixed ration without duplicating calories or introducing rounding debt.
function draw(stock, amount) {
  let left = totalKcal(stock),
    need = clamp(Math.round(amount), 0, left)
  const result = empty()
  for (let i = 0; i < 3 && need; i++) {
    const n = Math.min(need, Math.round((need * stock[i]) / left))
    left -= stock[i]
    stock[i] -= n
    need -= n
    result[i] = n
  }
  return result
}
function add(to, food) {
  for (let i = 0; i < 3; i++) to[i] += food[i]
}
const sync = (c) => {
  c.food = totalKcal(c.diet.stock) / dayFood
}
export function withdraw(c, kcal) {
  const out = draw(c.diet.stock, kcal)
  sync(c)
  return out
}
export function deposit(c, food, external = false) {
  const kept = draw(food, 180 * dayFood - totalKcal(c.diet.stock))
  add(c.diet.stock, kept)
  if (external) c.diet.spill += totalKcal(food)
  else add(c.diet.waste, food)
  sync(c)
  return kept
}
export function spoil(c, units) {
  add(c.diet.waste, withdraw(c, units * dayFood))
}
export function divideFood(c, dest, share) {
  dest.diet = pantry(c.diet)
  deposit(dest, withdraw(c, totalKcal(c.diet.stock) * share))
}
export function deliver(c, p) {
  const d = c.diet
  if (p.cargo === 'stolen') {
    deposit(c, p.loot)
    p.loot = null
  } else {
    const i = source[p.cargo]
    const food = empty()
    food[i] =
      p.load * (i === 0 ? plantKcal(p.plant, d) : i === 1 ? (d.kg ? fieldMeatKcal : meatKcal) : 1550)
    if (i === 0 && d.plantYield != null) food[i] = Math.round(food[i] * d.plantYield)
    const kept = deposit(c, food, true)
    d.delivered[i] += kept[i]
    d.returns[i] += kept[i]
    c.ledger[p.cargo] = (c.ledger[p.cargo] || 0) + p.load
  }
  p.load = 0
  p.cargo = null
  p.plant = null
}
export function provisions(c, p) {
  p.provisions = withdraw(c, 2 * dayFood)
  p.rations = totalKcal(p.provisions) / dayFood
}
export function returnRations(c, p) {
  if (p.provisions) deposit(c, p.provisions)
  p.provisions = null
  p.rations = 0
}
export function abandonFood(c, p) {
  if (p.provisions) add(c.diet.waste, p.provisions)
  if (p.loot) add(c.diet.waste, p.loot)
  p.provisions = p.loot = null
  p.rations = 0
}
// Hunger is an interface to the decision engine. One point represents
// 48 kcal of shortfall. No meal can pay for more than the current debt.
export function eat(c, p, onTrail = false) {
  const need = Math.min(dayFood, Math.round(p.hunger * hungerKcal))
  const meal = onTrail ? draw(p.provisions, need) : withdraw(c, need)
  if (onTrail) p.rations = totalKcal(p.provisions) / dayFood
  add(c.diet.eaten, meal)
  p.hunger = Math.max(0, p.hunger - totalKcal(meal) / hungerKcal)
}
export function expenditure(w, p, distance, winter) {
  const age = (w.time - p.born) / YEAR
  const growth = age < 3 ? 0.48 + 0.1 * age : age < 16 ? 0.78 + (0.22 * (age - 3)) / 13 : 1
  const base =
    w.calibration?.meals && age >= 18
      ? adultReference(p, w.calibration) * (p.body?.demand ?? 1) * winter
      : 2050 * (p.body?.demand ?? 1) * growth * (p.sex ? 0.96 : 1.04) * winter
  const pregnancy = p.due ? 450 * clamp(1 - (p.due - w.time) / (0.75 * YEAR)) : 0
  const walk =
    age < 3
      ? 0
      : distance * 14 * ((p.body?.mass ?? 60) / 60) * (p.load ? 1.32 : 1) * (w.weather ? 1.1 : 1)
  return Math.round(
    (base + pregnancy) / DAY + walk + (p.action === 'hunt' ? 24 : p.action === 'forage' ? 9 : 0),
  )
}
// Learn delivered energy per hour from all work hours, including failed pursuits
// and the loaded return journey. Smooth rare catches toward a shared prior.
export function spend(w, c, p, distance, winter) {
  const cost = expenditure(w, p, distance, winter)
  c.diet.expense += cost
  p.lastKcal = cost
  const i = p.action === 'home' ? source[p.cargo] : activity[p.action]
  if (w.calibration) watchDemand(w.calibration, p, (w.time - p.born) / YEAR, cost, i)
  if (i !== undefined) c.diet.hours[i]++
  return cost / hungerKcal
}
export function learnDiet(c) {
  const d = c.diet
  // Compare each task with a reference return for that task. A rare but
  // productive fishing ground can matter even when plants supply most energy.
  const reference = d.learnedRates ? [605, 577, 180] : [600, 400, 300]
  const rates = d.returns.map((v, i) => (v / reference[i] + 24) / (d.hours[i] + 24))
  const mean = totalKcal(rates) / 3
  let best = 0
  for (let i = 0; i < 3; i++) {
    const target = clamp(rates[i] / mean, 0.8, 1.28)
    d.weights[i] += 0.12 * (target - d.weights[i])
    if (d.weights[i] > d.weights[best]) best = i
    d.hours[i] *= 0.93
    d.returns[i] *= 0.93
  }
  const next = d.weights[best] > 1.09 && d.hours[best] >= 8 ? best : -1
  if (next !== d.focus) d.shifts++
  d.focus = next
}
export function prefer(c, options) {
  for (const option of options) {
    const i = activity[option[0]]
    if (i !== undefined) option[1] *= c.diet.weights[i]
  }
}
// Boundary starts when food arrives at a camp. Exclude overflow and field
// losses before delivery. Transfers, raids and provisions are internal.
export function energyBalance(w) {
  let kcal = w.nutrition.initial
  for (const { diet: d } of w.tribes)
    kcal += totalKcal(d.delivered) - totalKcal(d.eaten) - totalKcal(d.stock) - totalKcal(d.waste)
  for (const p of w.people) {
    if (p.provisions) kcal -= totalKcal(p.provisions)
    if (p.loot) kcal -= totalKcal(p.loot)
  }
  return kcal
}
