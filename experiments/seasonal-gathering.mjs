// Observe the first March in two existing island-food arms. No rule changes.
// From the repository root: node experiments/seasonal-gathering.mjs [seed ...]
import assert from 'node:assert/strict'
import { annualIsland, studySeeds } from '../src/annualPersistence.js'
import { tick } from '../src/world.js'
import { energyBalance, totalKcal } from '../src/nutrition.js'
import { Grove } from '../src/resources.js'
import { dormantCrop } from '../src/islandDiet.js'

const underground = k => [3, 10, 12].includes(k)
const sum = (items, value) => items.reduce((total, item) => total + value(item), 0)
const seeds = process.argv.length > 2 ? process.argv.slice(2).map(Number) : studySeeds

function observe(seed, arm) {
  const w = annualIsland(seed, 'closed')
  if (arm === 'calendar') w.frontier.diet = 'calendar'
  const dormant = () => sum(w.groves, g => dormantCrop(w, g.kind) ? g.available : 0)
  const delivered = () => sum(w.tribes, c => c.diet.delivered[0])
  const result = {
    seed, arm, openingKcal: sum(w.tribes, c => totalKcal(c.diet.stock)),
    dormantAtStart: dormant(), dormantMarch4: 0,
    rootPickups: 0, rootUnits: 0, rootStockLeft: 0, animalRootUnits: 0,
    forageHours: 0, returnHours: 0, deliveries: 0, deliveredKcal: 0, hunts: 0,
  }
  // The wildlife step runs first. The remaining successful harvests must
  // match the new plant loads in resident order. Check that invariant each tick.
  const harvests = []
  const harvest = Grove.prototype.harvest
  Grove.prototype.harvest = function (world, n) {
    const units = harvest.call(this, world, n)
    if (units) harvests.push({ kind: this.kind, units, left: this.available })
    return units
  }
  try {
    while (w.time < 31 * 24 - 1) {
      harvests.length = 0
      const before = delivered()
      const hunts = w.counts.hunts
      tick(w)
      if (w.time === 3 * 24) result.dormantMarch4 = dormant()
      // Discard the first eight days including the out-of-season opening stock.
      if (w.time < 8 * 24) continue
      result.deliveredKcal += delivered() - before
      result.hunts += w.counts.hunts - hunts
      for (let i = w.people.length - 1; i >= 0; i--) {
        const p = w.people[i]
        if (p.died) continue
        if (p.action === 'home' && p.lastHaul?.cargo === 'fruit') {
          result.returnHours++
          if (!p.load) result.deliveries++
        }
        if (p.action !== 'forage') continue
        result.forageHours++
        if (!p.load || p.cargo !== 'fruit' || p.lastHaul?.cargo === 'fruit') continue
        const pick = harvests.pop()
        assert.equal(pick.kind, p.plant)
        assert.equal(pick.units, p.load)
        if (!underground(pick.kind)) continue
        result.rootPickups++
        result.rootUnits += pick.units
        if (pick.left > 0) result.rootStockLeft++
      }
      result.animalRootUnits += sum(harvests, h => underground(h.kind) ? h.units : 0)
    }
  } finally {
    Grove.prototype.harvest = harvest
  }
  assert.equal(energyBalance(w), 0)
  result.remainingRootUnits = sum(w.groves, g => underground(g.kind) ? g.available : 0)
  result.climate = w.climate.seed
  return result
}

for (const seed of seeds) {
  assert.ok(studySeeds.includes(seed))
  const closed = observe(seed, 'closed')
  const calendar = observe(seed, 'calendar')
  for (const key of ['climate', 'openingKcal', 'dormantAtStart'])
    assert.equal(closed[key], calendar[key])
  console.log(JSON.stringify(closed))
  console.log(JSON.stringify(calendar))
}
