import { DAY, yearHours } from './species.js'
import { movementCost } from './wolfResilience.js'
import { fieldMeatKcal, wolfMean, wolfRequirement } from './calibration.js'
import { clamp, dist } from './island.js'

// Budget in kcal. A short gut buffer sits above a finite tissue reserve.
// Reserve size and intake ceiling are scenario assumptions, see docs/networks.
export function budget() {
  return {
    initial: 0,
    spent: 0,
    milk: 0,
    eaten: 0,
    removed: 0,
    starved: 0,
    age: 0,
    orphaned: 0,
    early: 0,
    weaned: 0,
    yearlings: 0,
  }
}
function update(w, a) {
  a.condition = clamp(a.kcal / a.normal)
  a.fedUntil = w.time + ((a.kcal - a.normal) * DAY) / a.daily
}
export function metabolicHour(w, a, mother, pack) {
  const b = w.links.wolves
  const age = w.time - a.born
  if (a.kcal == null) {
    a.normal = wolfMean * a.body * (a.parents.length ? 5 : 14)
    a.kcal = a.normal
    b.initial += a.kcal
  }
  if (age === yearHours(w)) b.yearlings++
  if (a.parents.length && age === a.profile.nurse * DAY) b.weaned++
  if (age >= yearHours(w)) a.normal = wolfMean * a.body * 14
  else a.normal = wolfMean * a.body * (5 + (9 * age) / yearHours(w))
  a.daily = wolfRequirement(w, a)
  // In K, bound an adult's surplus by the same seven-kg reference as
  // daily feeding. No change to daily intake, expenditure or tissue stores.
  if(w.winterDiet && age>=yearHours(w)){
    // High meal-capacity sensitivity for adults. Bound the total buffer
    // and the daily gross intake by the same amount, with no energy grant.
    if(w.chain?.wolf)a.gorgeKg=Math.min(9,Math.round(9*a.body))
    a.gutKcal=mealCapacity(a)*fieldMeatKcal
  }
  const nursing = a.dependent(w.time)
  const cost = nursing
    ? (a.daily * (0.2 + (0.5 * age) / (a.profile.nurse * DAY))) / DAY
    : (a.daily / DAY) * movementCost(w,a)
  b.spent += cost
  // Older nursing pups can also take a share brought by a nearby pack member.
  let provider = mother && !mother.dead ? mother : null
  if (nursing && age >= 28 * DAY) {
    for (const adult of pack)
      if (
        adult.pack === a.pack &&
        !adult.dead &&
        adult.adult(w.time) &&
        dist(adult, a) < 5 &&
        adult.kcal > (provider?.kcal ?? cost)
      )
        provider = adult
  }
  const limited = w.links.mode === 'provision' && provider?.condition < 0.6
  if (nursing && provider && !limited && dist(a, provider) < 5 && provider.kcal > cost) {
    provider.kcal -= cost
    b.milk += cost
    update(w, provider)
  } else {
    if (cost > a.kcal) b.spent -= cost - a.kcal
    a.kcal = Math.max(0, a.kcal - cost)
  }
  if (w.time % DAY === 0 || a.meal == null) {
    a.meal = 0
    if (w.frontier) a.given = 0
  }
  update(w, a)
}
export const mealCapacity=a=>a.gorgeKg??Math.round(7*a.body)
export function canEat(a) {
  return a.meal + 1 <= mealCapacity(a) && a.kcal + fieldMeatKcal <= a.normal + (a.gutKcal ?? 2 * a.daily)
}
export function consume(w, a, kg, energy=kg*fieldMeatKcal) {
  a.kcal += energy
  a.meal += kg
  w.links.wolves.eaten += energy
  update(w, a)
}
export function transferMeal(w, provider, pup, energy) {
  provider.kcal -= energy
  pup.kcal += energy
  pup.meal += energy / fieldMeatKcal
  update(w, provider)
  update(w, pup)
}
export function wolfDeath(w, a, mother, early) {
  const b = w.links.wolves
  b.removed += a.kcal
  if (early) b.early++
  else if (w.time >= a.end) b.age++
  else if (a.dependent(w.time) && (!mother || mother.dead)) b.orphaned++
  else b.starved++
}
export function residual(w) {
  const b = w.links.wolves
  return (
    b.initial +
    b.eaten -
    b.spent -
    b.removed -
    w.animals.reduce((s, a) => s + (a.kind === 7 && !a.dead ? a.kcal || 0 : 0), 0)
  )
}
