import { extraPlants } from './craft.js'
// A field unit remains indivisible. Only labour can be fractional.
// Rates are gross on-patch estimates. See docs/seasonal-trials/README.md.
import { dist, returnSteps, staminaPace } from './island.js'
import { plantKcal } from './nutrition.js'

import { startStorage } from './seasonalStorage.js'
import { applyEpoch } from './epochs.js'

export const resilienceVariants = ['resilient','resilientCold']
export const seasonalVariants = ['seasonal', 'coldControl', 'seasonalCold', 'transition',...resilienceVariants]

export function startForaging(w, variant) {
  if (!seasonalVariants.includes(variant) || w.frontier?.mode !== 'closed' ||
      w.setup?.zone !== 'temperate' || w.yearDays !== 365) throw Error('Invalid seasonal island')
  const enabled = variant !== 'coldControl'
  const epoch = variant === 'transition' ? 'transition' : variant === 'seasonal' || variant === 'resilient' ? 'mild' : 'cold'
  w.foraging = {
    variant, epoch, trips: enabled, memory: enabled, reserves: enabled, storage: enabled,
    stats: { starts: 0, workHours: 0, baskets: 0, topUps: 0, plantUnits: 0,
      rootBaskets: 0, rootUnits: 0, harvestKcal: 0 },
  }
  applyEpoch(w)
  startStorage(w)
}

export const underground = kind => kind === 3 || kind === 10 || kind === 12
export const basketSize = p => 3 + Math.floor(3 * p.skills.gather) + extraPlants(p)

export function pickingRate(p, kind) {
  if (underground(kind)) return 1615 + Math.round(340 * p.skills.gather)
  if (kind === 5 || kind === 8 || kind === 14) return 5711
  return 2000
}

// Decide using only the actual sighting or a past observation. Do not query
// the current stock at a distant site. Reserve time to carry the load back.
export function planBasket(w, p, c, site) {
  const hour = w.time % 24
  if (hour < 6 || hour >= 21) return null
  const pace = (p.body?.pace ?? 2.6) * (p.wound > w.time ? 0.65 : 1) * staminaPace(p)
  const out = Math.ceil(dist(p, site) / pace)
  const back = Math.ceil(returnSteps(site, c) / (pace * (p.body?.loaded ?? 0.86)))
  const work = Math.min(4, 21 - hour - Math.max(0, out - 1) - back)
  if (work < 1) return null
  const kcal = plantKcal(site.kind, c.diet)
  const rate = pickingRate(p, site.kind)
  const units = Math.min(site.available, basketSize(p), Math.floor(work * rate / kcal))
  if (!units) return null
  return { units, hours: Math.ceil(units * kcal / rate), rate, kcal }
}

// Check every hour. A broken sequence loses unfinished work. Anything
// already dug is still on the traveller, vulnerable to the usual hazards.
export function continueBasket(w, p, c, local) {
  const job = p.gatherTrip
  if (!job || job.at !== w.time - 1 || p.wound > w.time || p.energy < 18 ||
      p.hunger > 82 || p.thirst > 75 || p.bringChild > w.time || p.returning ||
      (p.load && (p.cargo !== 'fruit' || p.plant !== job.kind))) return null
  const site = local.find(g => g.uid === job.uid && g.available > 0 && dist(p, g) < 0.7)
  if (!site) return null
  const back = Math.ceil(returnSteps(site, c) / ((p.body?.pace ?? 2.6) * (p.body?.loaded ?? 0.86) * staminaPace(p)))
  const next = Math.ceil((job.kcal - job.credit) / job.rate)
  if (w.time % 24 + next + back > 21) return null
  return site
}

export function gatherHour(w, p, site) {
  const stats = w.foraging.stats
  let job = p.gatherTrip
  if (!job || job.uid !== site.uid || job.at !== w.time - 1) {
    if (p.load) return 0
    const plan = planBasket(w, p, w.tribes[p.tribe], site)
    if (!plan) return 0
    job = p.gatherTrip = { ...plan, uid: site.uid, kind: site.kind, credit: 0, spent: 0 }
    stats.starts++
  }
  job.at = w.time
  job.spent++
  stats.workHours++
  job.credit += job.rate
  const earned = Math.min(job.units - p.load, Math.floor(job.credit / job.kcal))
  const n = earned > 0 ? site.harvest(w, earned) : 0
  if (n) {
    if (!p.load) {
      stats.baskets++
      if (underground(site.kind)) stats.rootBaskets++
    } else stats.topUps++
    job.credit -= n * job.kcal
    p.load += n
    p.plant = site.kind
    p.cargo = 'fruit'
    stats.plantUnits += n
    if (underground(site.kind)) stats.rootUnits += n
    stats.harvestKcal += n * job.kcal
  }
  if (!site.available || p.load >= job.units || job.spent >= job.hours) p.gatherTrip = null
  return n
}
