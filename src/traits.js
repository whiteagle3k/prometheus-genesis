import { clamp, rand } from './island.js'
import { yearHours } from './species.js'

// Key order is part of the seeded stream and the layout of saved genomes.
export const traits = {
  strength: 'Muscle strength',
  learn: 'Learning',
  dexterity: 'Dexterity',
  curious: 'Curiosity',
  empathy: 'Empathy',
  immune: 'Disease resistance',
  stature: 'Stature',
  frame: 'Build',
  endurance: 'Endurance',
  stride: 'Walking speed',
  balance: 'Balance',
  carry: 'Load tolerance',
  metabolism: 'Metabolic demand',
  hydration: 'Water conservation',
  cold: 'Cold tolerance',
  healing: 'Healing',
  sleep: 'Sleep recovery',
  sight: 'Day vision',
  nightVision: 'Night vision',
  vigilance: 'Threat detection',
  aim: 'Accuracy',
  spatial: 'Spatial memory',
  caution: 'Caution',
  social: 'Sociability',
  persistence: 'Persistence',
  composure: 'Composure',
}
export const traitKeys = Object.keys(traits)
export const originalKeys = traitKeys.slice(0, 6)
export const midparent = (a, b, key) => (a.genes[key] + b.genes[key]) / 2
export const variation = 0.12
export const copies = 8,
  mutationRate = 0.002
export function inherit(w, mother, father) {
  // Preserve the six-trait comparison and the founder stream used to place the island resources.
  const genes = {}
  for (const key of originalKeys)
    genes[key] = mother
      ? clamp(midparent(mother, father, key) + (rand(w) - 0.5) * (2 * variation), 0.05, 1)
      : 0.15 + rand(w) * 0.85
  return genes
}

// Four independently assorting pairs per abstract trait. Alleles are stored in thousandths.
// The experiment rate is per copied value, not a human DNA mutation rate.
export function heredity(w, mother, father) {
  const genes = inherit(w, mother, father)
  if (!w.genetics) return { genes }
  const stream = w.genetics,
    alleles = [],
    mutations = [],
    markers = stream.trace ? {} : null
  for (const key of traitKeys) {
    const midpoint = mother ? 0 : Math.round((genes[key] ?? 0.15 + rand(stream) * 0.85) * 1000)
    let sum = 0
    for (let j = 0; j < copies; j += 2) {
      const idx = alleles.length
      if (!mother) {
        const d = Math.round((rand(stream) * 2 - 1) * Math.min(220, midpoint - 50, 1000 - midpoint))
        alleles.push(midpoint + d, midpoint - d)
        sum += 2 * midpoint
      } else {
        for (const parent of [mother, father]) {
          const source = idx + Number(rand(stream) < 0.5)
          const before = parent.alleles[source]
          let value = before
          const draw = rand(stream),
            delta = (rand(stream) < 0.5 ? -1 : 1) * (1 + Math.floor(rand(stream) * 120))
          if (draw < stream.rate) {
            value += delta
            if (value < 50 || value > 1000) value = before - delta
            mutations.push({ key, copy: alleles.length, before, value })
            if (markers)
              markers[alleles.length] = w.people.length * traitKeys.length * copies + alleles.length
          } else if (markers && parent.markers?.[source] != null)
            markers[alleles.length] = parent.markers[source]
          sum += value
          alleles.push(value)
        }
      }
    }
    genes[key] = sum / (copies * 1000)
  }
  return markers ? { genes, alleles, mutations, markers } : { genes, alleles, mutations }
}

// Smooth growth between scenario landmarks. Weight is a size proxy and does not model fat reserves.
const growth = [
  [0, 0.3, 0.055],
  [1, 0.44, 0.155],
  [3, 0.56, 0.235],
  [6, 0.69, 0.34],
  [10, 0.81, 0.52],
  [14, 0.92, 0.75],
  [19, 1, 1],
]
export function develop(w, p) {
  if (!p.alleles) return
  const g = p.genes,
    age = (w.time - p.born) / yearHours(w)
  const adultHeight = (p.sex ? 157 : 168) + 36 * (g.stature - 0.525)
  const adultMass = (adultHeight / 100) ** 2 * (22.6 + 7 * (g.frame - 0.525) + 2 * (g.strength - 0.525))
  let height = adultHeight,
    mass = adultMass
  for (let i = 1; i < growth.length; i++) {
    const a = growth[i - 1],
      b = growth[i]
    if (age >= b[0]) continue
    const t = clamp((age - a[0]) / (b[0] - a[0]))
    height *= a[1] + (b[1] - a[1]) * t
    mass *= a[2] + (b[2] - a[2]) * t
    break
  }
  // JS engines can differ by one ulp in fractional powers. Do not let
  // this move two people to opposite sides of a decision threshold.
  const comparable = w.demography || w.innovation
  const muscle = (mass / 60) ** 0.67,
    energy = (mass / 60) ** 0.75
  const power = clamp(
    (0.55 + 0.58 * (g.strength - 0.525)) *
      (comparable ? Math.round(muscle * 1e9) / 1e9 : muscle) *
      clamp(1 - Math.max(0, age - 42) * 0.009, 0.65, 1),
    0.04,
    1,
  )
  const demand =
    (0.42 + 0.58 * (comparable ? Math.round(energy * 1e9) / 1e9 : energy)) *
      (1 + 0.18 * (g.metabolism - 0.525)) +
    (age < 16 ? 0.11 : 0)
  p.body = {
    height,
    mass,
    power,
    demand,
    water: (0.63 + 0.37 * Math.sqrt(mass / 60)) * (1 - 0.18 * (g.hydration - 0.525)),
    fatigue: 1 - 0.26 * (g.endurance - 0.525) + 0.12 * (g.stride - 0.525),
    pace: (2.55 + power * 0.65) * (1 + 0.2 * (g.stride - 0.525)),
    loaded: 0.86 + 0.16 * (g.carry - 0.525),
    recovery: 19 + 6 * (g.sleep - 0.525),
    repair: 0.27 * (1 + 0.6 * (g.healing - 0.525)),
    chill: 0.58 * (1 - 0.65 * (g.cold - 0.525) - 0.22 * (g.metabolism - 0.525)),
    day: 10 + 3 * (g.sight - 0.525),
    night: 5 + 3 * (g.nightVision - 0.525),
    danger: 4 + 2 * (g.vigilance - 0.525),
  }
}
