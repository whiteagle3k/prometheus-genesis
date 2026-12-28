import { recordMeal } from './winterDiet.js'
import { atTable, childrenFirst } from './households.js'
import { clamp, dist } from './island.js'
import { dayFood, hungerKcal, totalKcal, eat, withdraw } from './nutrition.js'
import { yearHours } from './species.js'

// Only the current hearth and its own local cache provide immediate security.
export function foodSecurity(w, c) {
  const local = (w.region ?? w.provisioning).caches.find(a => a.owner === c.id && a.x === c.x && a.z === c.z)
  return (c.food + (local ? totalKcal(local.stock) / dayFood : 0)) / Math.max(1, c.size)
}

// On delivery or at the daily meal, split real stock among the hungry at
// the hearth. The infant's debt is already charged to its caregiver.
export function shareMeal(w, c, alive) {
  if (w.households) childrenFirst(w,alive,c)
  if (w.range?.needFirst || !c.food) return
  const diners = alive.filter(p => p.tribe === c.id && !p.died && p.hp > 0 &&
    w.time - p.born >= 3 * yearHours(w) && p.hunger >= 48 && dist(p, c) <= 6)
  if (!diners.length) return
  let stock = totalKcal(c.diet.stock)
  for (const [i, p] of diners.entries()) {
    const portion = Math.min(dayFood, Math.round(p.hunger * hungerKcal), Math.floor(stock / (diners.length - i)))
    if (!portion) continue
    eat(c, p, false, portion)
    stock -= portion
    const stats = w.provisioning
    stats.shared += portion
    stats.recipients++
    if (w.time - p.born < 12 * yearHours(w)) stats.children++
  }
}

// Less than one day of food left. Finish a short harvest before starting
// a new trip. Water, exhaustion and immediate danger can still interrupt.
export function supplyScore(p, c, options, night, shortRoutes, fishingRule, need=0) {
  if (p.load || p.trek || p.returning || night || p.energy < 18 || p.thirst > 75 || c.food >= c.size) return
  const pressure = clamp(1 - c.food / c.size)
  // An almost empty fish pool has a low catch probability. Once nearby
  // patches run out, search beyond the shore instead of casting all day.
  const range = dist(p, c)
  for (const choice of options) {
    if (choice[0] === 'explore' && range < 23 && p.energy >= 32) {
      choice[1] += 0.84 * pressure
    }
    if (choice[0] === 'fish' && !choice[3].marine) {
      const fraction = choice[3].available / choice[3].capacity
      // Separate the two decision penalties in the short replay only.
      // None of these switches changes stock, effort or catch probability.
      if(fishingRule!=='noMultiplier' && fishingRule!=='neither')choice[1] *= need ? need+(1-need)*Math.sqrt(fraction) : Math.sqrt(fraction)
      if(fraction<.4 && fishingRule!=='noThreshold' && fishingRule!=='neither'){
        choice[1]+=need*pressure*(.65+(p.work?.uid===choice[3].uid ? .4 : 0))
        continue
      }
    }
    if (choice[0] === 'forage' || choice[0] === 'fish' || choice[0] === 'butcher') {
      choice[1] += pressure * (0.65 + (p.work?.uid === choice[3].uid ? 0.4 : 0))
      if (shortRoutes && choice[0] === 'forage' && choice[3].available && dist(p, choice[3]) < 3) {
        choice[1] += pressure * 0.75
      }
    }
  }
}

// A forager can report a real sighting on returning to the hearth. The
// report cannot change until another visit and never yields food remotely.
export function reportPatch(w, p, c, grove) {
  if (grove?.available && !grove.seen && grove.available >= 2 && dist(c, grove) <= 32) {
    p.sighting = { uid: grove.uid, x: grove.x, z: grove.z, at: w.time }
  }
  if (!p.sighting || dist(p, c) > 5) return
  const news = (c.foodReports ??= [])
  const i = news.findIndex(r => r.uid === p.sighting.uid)
  if (i !== -1) news.splice(i, 1)
  news.push(p.sighting)
  if (news.length > 16) news.shift()
  p.sighting = null
}

export function searchRoute(w, p, c, visibility) {
  const news = c.foodReports
  if (!news?.length || c.food >= c.size * 1.5) return
  for (let i = 0; i < news.length; i++) {
    const site = news[(p.id + i) % news.length]
    if (w.time - site.at > 7 * 24 || dist(c, site) > 32 || dist(p, site) < visibility ||
        site.missed === p.id || (site.until > w.time && site.by !== p.id)) continue
    return site
  }
}

// Beyond opening body stores only real surplus meals replenish reserves.
// Earlier scenarios use a ceiling of thirty daily requirements. Children
// in the resilience trials can share solids once complementary feeding starts.
export function storeSurplus(w, c, alive) {
  const spare = totalKcal(c.diet.stock) - 1.5 * c.size * dayFood
  if (spare <= 0) return
  const diners = alive.filter(p => p.tribe === c.id && !p.died && p.hp > 0 &&
    w.time - p.born >= (w.resilience?.physiology ? 0.5 : 3) * yearHours(w) && p.hunger < 48 && atTable(w,p,c))
  if (!diners.length) return
  const share = Math.floor(spare / diners.length)
  for (const p of diners) {
    const daily = w.resilience?.physiology && w.time-p.born<12*yearHours(w) && p.lastKcal ?
      24*p.lastKcal : Math.round(dayFood * (p.body?.demand ?? 1))
    const available = Math.min(share, Math.floor(daily / 4), (p.fatLimit ?? 30 * daily) - (p.reserve || 0))
    if (available <= 0) continue
    const meal = withdraw(c, available)
    const usable=available-recordMeal(c.diet,meal)
    for (let i=0; i<3; i++) c.diet.eaten[i] += meal[i]
    w.onIntake?.(p, usable, 'surplus')
    const stored = Math.floor(usable * 0.8)
    p.reserve = (p.reserve || 0) + stored
    w.provisioning.stored += stored
    w.provisioning.storageCost += available - stored
  }
}

// Draw once against the unmet demand. An empty store restores the original
// starvation rule. Fever, injury, exposure and lack of water still apply.
export const reserveThreshold = 85
export function useReserve(w, p, hunger) {
  if (!p.reserve || hunger <= reserveThreshold) return hunger
  const spent = Math.min(p.reserve, Math.floor((hunger-reserveThreshold)*hungerKcal))
  p.reserve -= spent
  w.provisioning.used += spent
  return hunger - spent / hungerKcal
}
