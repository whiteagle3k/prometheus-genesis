import { extraPlants } from './craft.js'
// Experimental temperate food calendar and on-site labour. See docs/island-diet.md.
import { month } from './species.js'
import { plantKcal } from './nutrition.js'

// Months of new production, inclusive, in the order of world.plants.
// Underground foods, calibrated bilberries and oak keep their existing growth.
const fruiting = [
  [6, 8], [7, 9], [5, 7], null, [8, 10], [9, 10], [8, 10], [9, 11],
  null, [8, 10], null, null, null, [7, 10], [9, 10],
]
const enabled = w => w.frontier?.diet && w.yearDays === 365 && w.setup?.zone === 'temperate'
const nut = kind => kind === 5 || kind === 8 || kind === 14
const root = kind => kind === 3 || kind === 10 || kind === 12

// A fruitless tree is still alive. Do not treat it as an exhausted site
// eligible for replacement during its dormant months.
export function dormantCrop(w, kind) {
  const window = fruiting[kind]
  if (!window || !enabled(w) || w.frontier.diet==='rates') return false
  const m = month(w.time, w)
  return m < window[0] || m > window[1]
}

// Called after daily browse production. Return true to suppress today's
// food growth. These are losses in the field, before anything is carried.
export function seasonalCrop(w, g) {
  if (!dormantCrop(w, g.kind)) return false
  // Soft crops disappear within two weeks of the last ripening date.
  // Fallen nuts and seeds can carry over into winter. Use the existing
  // winter loss rate, then clear residual ground stock in early spring.
  const durable = nut(g.kind) || g.kind === 13
  const loss = durable && month(w.time, w) !== 3 ? 0.012 : g.capacity / 14
  g.amount = Math.max(0, g.amount - loss)
  return true
}

// Return the most whole field units collectable during the existing work
// interval. The engine already charges travel and handling time separately.
// One indivisible unit is the minimum successful harvest, even when it
// exceeds a nominal rate. Resource.take() still enforces the finite stock.
export function gatheringLimit(w, p, g, capacity) {
  if (!enabled(w) || w.frontier.diet==='calendar') return capacity
  const digging = root(g.kind)
  const tine = digging && p.know?.tine
  const quick = (w.fastDigging && w.innovation && tine) ||
    (w.households?.energy && p.skills.gather >= 0.45 && (g.available <= 3 || tine))
  const hours = quick ? 1 : 2
  const rate = nut(g.kind) ? 5805 : digging ? 1955 : 2000
  const loads = Math.max(1, Math.floor(hours * rate / plantKcal(g.kind, w.calibration)))
  return Math.min(capacity, loads)
}

// Revalue the observed patch using attainable units. A remembered patch
// contains a past observation only. Other tactics retain their existing
// success, risk and learned scores. Never discourage finishing work on site.
export function rankHarvest(w, p, c, options) {
  if (!enabled(w) || w.frontier.diet==='calendar' || !c.diet || p.load || p.work) return
  const choice = options.find(o => o[0] === 'forage')
  const g = choice?.[3]
  if (!g?.available || g.kind == null) return
  // Don't displace the only available food task with exploration or idle time.
  if (!options.some(o => o[1] > 0 && (o[0] === 'fish' || o[0] === 'hunt' || o[0] === 'butcher'))) return
  const basket = Math.min(g.available, 3 + Math.floor(3 * p.skills.gather) + extraPlants(p))
  const feasible = gatheringLimit(w, p, g, basket)
  // Temper the change because the camp's learned returns already capture
  // part of the cost. No score or caloric floor for animal foods.
  choice[1] *= Math.sqrt(feasible / basket)
}
