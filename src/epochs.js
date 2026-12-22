import { DAY } from './species.js'

// Regional phenology sensitivity for the temperate island experiment.
// The temperature contrast and the distribution across patches are scenario
// assumptions. Sources, units and limitations are in docs/seasonal-climate.md.
const coolingC = 2
const springDays = 2.5 * coolingC
const autumnDays = 1 * coolingC
const winterStart = 275 // 1 December, with 1 March at day zero
const transitionYears = 5000

// A linear ramp over twice the mean delay models patches becoming active
// at different dates. Sampling day midpoints gives exactly the desired
// number of equivalent growth days lost, with no midnight stock removal.
function inactive(dayFromEdge, meanDelay) {
  return Math.max(0, 1 - (dayFromEdge + 0.5) / (2 * meanDelay))
}

// Apply once at creation and at the start of each day before vegetation
// grows. Recompute from the calendar so checkpoint replay and repeated calls
// never compound the effect or consume a draw from the weather stream.
export function applyEpoch(w) {
  const epoch = w.foraging?.epoch
  if (!epoch || w.yearDays !== 365 || w.setup?.zone !== 'temperate') {
    if (w.foraging?.climate) delete w.foraging.climate
    return
  }
  if (!['mild', 'cold', 'transition'].includes(epoch)) throw Error('Unknown island climate epoch')
  const days = Math.max(0, Math.floor(w.time / DAY))
  const day = days % 365
  const progress = Math.min(days / (365 * transitionYears), 1)
  const coldFraction = epoch === 'cold' ? 1 : epoch === 'transition' ? progress : 0
  const ka = epoch === 'cold' ? 65 : 75 - coldFraction * transitionYears / 1000
  const loss = day < winterStart
    ? inactive(day, springDays) + inactive(winterStart - 1 - day, autumnDays)
    : 0
  w.foraging.climate = { ka, coldFraction, growth: 1 - coldFraction * loss }
  return w.foraging.climate
}
