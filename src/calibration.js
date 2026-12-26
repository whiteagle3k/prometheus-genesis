// Field anchors and their scope are documented in docs/field-data/README.md.
// Each switch is part of the world so the old calorie histories remain replayable.
import { DAY, YEAR, seasonDays, yearHours, season } from './species.js'
import { clamp, rand } from './island.js'

export function fieldData(seed, profile, zone) {
  if (
    ![
      'reference',
      'pilot',
      'forest',
      'meals',
      'packs',
      'combined',
      'low',
      'high',
      'sparse',
      'selection',
    ].includes(profile)
  )
    throw Error('Unknown field profile')
  const complete = ['pilot', 'combined', 'low', 'high', 'sparse', 'selection'].includes(profile)
  const temperate = !zone || zone === 'temperate'
  return {
    version: 1,
    profile,
    seed: seed ^ 0x713ffe26,
    forest: temperate && (complete || profile === 'forest'),
    meals: complete || profile === 'meals',
    packs: complete || profile === 'packs',
    prey: temperate && (complete || profile === 'forest') && profile !== 'sparse',
    habitat: profile === 'low' ? 0.75 : profile === 'high' ? 1.25 : 1,
    mast: false,
    oakYears: 0,
    years: 0,
    offered: [0, 0],
    grown: [0, 0],
    hours: [0, 0, 0],
    adultHours: [0, 0],
    adultEnergy: [0, 0],
    adultMass: [0, 0],
    wolfHours: 0,
  }
}

// Sensitivity test only. Use Białowieża kill shares divided by availability
// for deer and boar. Apply the ratio once, when picking a visible target.
export function preyWeight(w, kind) {
  if (w.calibration?.profile !== 'selection' || !w.calibration.forest) return 1
  if (kind === 0) return 63 / 35.4
  if (kind === 1) return 28 / 37.8
  return 1
}

// Scale annual prey supply to the number of daily foraging steps in a year.
// This is an effective foraging area, independent of the landscape renderer.
export const catchment = (580 * (8 / 16.5) * (YEAR / DAY)) / 365
export const winterStock = [4.5, (4.5 * 37.8) / 35.4].map((density) => Math.round(density * catchment))
export const fieldMeatKcal = Math.round((7700 / 4.184) * 0.93 * 0.9)
export const wolfMean = Math.round(21800 / 4.184)
// Denali, five males. GPS and accelerometry produced different estimates
// for the same wolves. Compare the lower estimate as a sensitivity arm.
export const wolfReference = w => w.persistence?.wolves ? Math.round(15800 / 4.184) : wolfMean
export const wolfRequirement = (w, a) => {
  const seasonFactor = [1, 1.2, 1.17, 1][season(w)] / 1.0925
  return Math.round(wolfReference(w) * seasonFactor * a.body * clamp((w.time - a.born) / yearHours(w), 0.5, 1))
}
export function edibleKg(w, a, live=false) {
  const age = w.time - a.born
  const proxy = w.calibration.profile === 'pilot'
  const mature = proxy
    ? [120, 65, 3, 480, 55, 320, 0, 0, 0, 1350]
    : [a.sex ? 117 : 185, 80, 3, 400, 55, a.sex ? 275 : 330, 0, 0, 0, 1350]
  let kg = mature[a.kind] * (0.12 + 0.88 * clamp(age / a.maturity))
  if (!proxy && a.kind === 1)
    kg =
      age < yearHours(w)
        ? 1.5 + (18.5 * age) / yearHours(w)
        : age < 2 * yearHours(w)
          ? 20 + 20 * (age / yearHours(w) - 1)
          : 40 + 40 * clamp(age / yearHours(w) - 2)
  if (!proxy && a.kind === 0)
    kg =
      age < yearHours(w)
        ? 8 + (59 * age) / yearHours(w)
        : 67 + (mature[0] - 67) * clamp((age - yearHours(w)) / (a.maturity - yearHours(w)))
  // Sensitivity study only. Approximate age-class means as growth knots.
  if (a.kind === 1 && ['growth', 'provision', 'woodland', 'basin'].includes(w.links?.mode)) {
    const years = clamp(age / yearHours(w), 0, 3)
    const knots = a.sex ? [1.5, 30.45, 60.63, 79.17] : [1.5, 27.24, 49.4, 81.28]
    const i = Math.min(2, Math.floor(years))
    kg = knots[i] + (years - i) * (knots[i + 1] - knots[i])
  }
  kg *= a.body
  if(live)return kg
  return kg * (kg > 65 ? 0.65 : kg >= 20 ? 0.75 : 0.9)
}

// Human recovery potential after field dressing. A whole carcass available
// to carnivores and the portable human yield are different quantities.
export function portableKg(w,a){
  return w.chain?.yield && a.kind<2 ? .5*edibleKg(w,a,true) : edibleKg(w,a)
}

// Loads are edible kg. Oak production is measured under a crown in kg/m².
// Bilberry production is measured over a stand in kg/ha.
export const berryLoad = 2.5,
  nutLoad = 0.8
export const berryEnergy = Math.round(berryLoad * 510),
  nutEnergy = Math.round(nutLoad * 3870)
export function cropYear(w) {
  const f = w.calibration
  f.mast = rand(f) < 13 / 27
  f.years++
  if (f.mast) f.oakYears++
}
export function cropUnits(f, g) {
  if (g.kind === 8) return f.mast ? (0.196 * 200 * 0.62 * 0.75 * f.habitat) / nutLoad : 0
  return ((g.uid % 2 === 0 ? 25 : 10) * 4 * 0.5 * f.habitat) / berryLoad
}
// Conditional on a mast year. The two illustrative yields have the
// former 0.196 kg/m² mean. The observed low is 0.053 kg/m².
export function mastYield(w){
  const f=w.calibration
  if(!f.mast)return 0
  if(!w.habitat?.flora)return .196
  const stream={seed:w.origin^Math.imul(f.years,0x9e3779b9)}
  return rand(stream)<.5 ? .053 : .339
}
export function growCrop(w, g) {
  const f = w.calibration,
    index = Number(g.kind === 8)
  const part = season(w)
  if (part === 3) g.amount = Math.max(0, g.amount - (index && w.fieldwork?.winter ? 0.012 : 0.24))
  // Integrate to the entire annual crop before losses. Missed or full
  // patches do not accumulate a hidden right to future production.
  const fraction = (index ? [0, 0, 1, 0] : [0, 0.9, 0.1, 0])[part]
  const annual=index && w.habitat?.flora ? mastYield(w)*200*.62*.75*f.habitat/nutLoad : cropUnits(f,g)
  const offered = ((annual * fraction) / seasonDays(w)) * (w.conditions?.growth ?? 1) * (w.foraging?.climate?.growth ?? 1)
  f.offered[index] += offered
  if (w.time < g.mature || w.time < g.rest) return
  const before = g.amount
  g.replenish(offered)
  f.grown[index] += g.amount - before
  if(index && w.habitat?.flora)w.habitat.stats.oakUnits+=g.amount-before
}

// The activity term replaces an allowance already in measured daily TEE.
export function adultReference(p, f, spatial=false) {
  const refMass = p.sex ? 43.4 : 50.9
  const reference = 0.42 + 0.58 * (refMass / 60) ** 0.75
  const allowance = spatial ? (p.sex ? 1877*0.067 : 2649*0.11) + 35 : f.profile === 'pilot' ? (p.sex ? 350 : 450) : p.sex ? 467 : 514
  return ((p.sex ? 1877 : 2649) - allowance) / reference
}
export function watchDemand(f, p, age, cost, task) {
  if (task !== undefined) f.hours[task]++
  if (age < 18) return
  f.adultHours[p.sex]++
  f.adultEnergy[p.sex] += cost
  f.adultMass[p.sex] += p.body?.mass ?? 60
}
