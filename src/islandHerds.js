// Low-density European forest sensitivity. See docs/island-herds.md for
// field sites, uncertainty and the distinction between targets and counts.
import { edibleKg } from './calibration.js'
import { browseIndex } from './foodWeb.js'
import { clamp, dist, rand } from './island.js'
import { abundance } from './scenarios.js'
import { DAY, month, yearHours } from './species.js'

const referenceDensity = [0.79, 0.42] // red deer, wild boar per square kilometre

// Cold-season reference plus the existing response to current browse.
// This constrains conceptions. It cannot remove or introduce animals.
export function herdCapacity(w, kind, foliage) {
  return w.frontier.herdState.winterStock[kind] * (1 + 0.8 * clamp(foliage)) *
    (w.balance?.winterCoverage??1)
}

function potential(time, dam) {
  const age = (time - dam.born) / yearHours(dam)
  if (dam.kind === 0) return age < 2 ? 0.417 : 0.725
  return age < 1 ? 0.40 : age < 2 ? 0.85 : 0.90
}

// A seasonal chance of an opportunity is spread over 61 rut days for
// deer. For boar give autumn/winter four times the daily weight, retaining
// off-season matings. The ordinary mate search and encounter still follow.
export function herdOpportunity(w, dam, pressure) {
  if (pressure >= 1 || !dam.canMate(w.time)) return 0
  // Midpoint of the observed 27–33 kg first-reproduction range.
  // An existing litter is never cancelled as a result of this test.
  if(w.habitat?.herd && dam.kind===1 && !dam.litters && edibleKg(w,dam,true)<30){
    w.habitat.stats.lightSows++
    return 0
  }
  const m = month(w.time,w)
  // Concentrate 60% of the seasonal hazard in the first 19 rut days.
  // Leave the cumulative opportunity unchanged at constant condition.
  const day=Math.floor(w.time/DAY)%365
  const rut=w.shortfall ? (day>=184 && day<203 ? .6/19 : .4/42) : 1/61
  // Shift the March–May birth window back by the midpoint of gestation.
  // Normalise the hazard over the whole year, including off-season matings.
  const spring=(day+114)%365<92
  const weight = dam.kind === 0 ? rut : w.returns ? (spring ? .574/92 : .426/273)
    : (m >= 10 || m <= 1 ? 4 : 1)/(365 + 3*123)
  // Adult potential in J is tested separately from subadult fertility.
  const adult=w.riverFood && dam.kind===0 && w.time-dam.born>=3*yearHours(w)
  const condition=w.winterDiet ? Math.min(dam.condition,dam.seasonCondition??1) : dam.condition
  const p = (adult?.85:potential(w.time,dam)) * condition * (1 - clamp(pressure)**3)
  return -Math.expm1(Math.log1p(-p)*weight)
}

// The island opens in March. Some females would already have mated
// during the previous rut. Infer that history once from nearby founders
// and their ages, without adding animals or advancing the weather stream.
export function seedIslandHerds(w) {
  if (!w.frontier?.herds || w.frontier.herdState) return
  const state = w.frontier.herdState = {
    winterStock:referenceDensity.map(n => Math.round(n*w.region.area*abundance(w))),
    initialPregnancies:[0,0],
  }
  const prior = { seed:w.origin^0x5ca7ed1, yearDays:w.yearDays }
  const foliage = browseIndex(w)
  for (const kind of [0,1]) {
    const group = w.animals.filter(a=>a.kind===kind && !a.dead)
    const capacity = herdCapacity(w,kind,foliage)
    // The usual zero values for cooldown and nextHeat would block all
    // pre-start dates. Use temporary views and keep only the pregnancy.
    const priorView = a => Object.assign(Object.create(a), {cooldown:a.born,nextHeat:a.born})
    const females = group.filter(a=>a.sex)
    const males = group.filter(a=>!a.sex).map(priorView)
    let projected = group.length
    // Draw without replacement so the last groups on the map do not
    // systematically miss the few remaining breeding opportunities.
    while (females.length && projected < capacity) {
      const [founder] = females.splice(Math.floor(rand(prior)*females.length),1)
      const dam = priorView(founder)
      // September–October for deer, mid-November–December for boar.
      const daysAgo = kind === 0 ? 121+Math.floor(rand(prior)*61) : 60+Math.floor(rand(prior)*47)
      prior.time = w.time - daysAgo*DAY
      if (!dam.canMate(prior.time) ||
          rand(prior) >= potential(prior.time,dam)*(1-(projected/capacity)**3)) continue
      const sire = males.find(a=>dist(a,dam)<=dam.pairRange && dam.accepts(prior,a))
      if (sire && dam.conceive(prior,sire)) {
        for (const key of ['pregnancy','cycle','litters','cooldown']) founder[key]=dam[key]
        projected += dam.pregnancy.count
        state.initialPregnancies[kind]++
      }
    }
  }
}
