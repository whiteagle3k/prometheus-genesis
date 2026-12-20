import assert from 'node:assert/strict'
import { create, tick, DAY, YEAR } from '../src/world.js'
import { dist, clearPath } from '../src/island.js'
import { totalKcal, energyBalance } from '../src/nutrition.js'

const w = create(731, 12, {
  climate: true,
  demography: true,
  nutrition: true,
  specialize: true,
  innovation: true,
})
const lastDay = new Map()
const fields = [
  'hour',
  'id',
  'name',
  'camp',
  'age',
  'priorAction',
  'priorStock',
  'distance',
  'direct',
  'hoursObserved',
  'hoursEmpty',
  'hoursAway',
  'hoursSevere',
  'hoursWithMealAtHome',
  'hoursIll',
  'hoursCarrying',
]
console.log(fields.join(','))
for (let i = 0; i < 172 * YEAR; i++) {
  // Observe each resident just before the hourly update, including on the last tick.
  const alive = w.people.filter((p) => !p.died)
  for (const p of alive) {
    const c = w.tribes[p.tribe]
    let history = lastDay.get(p.id)
    if (!history) lastDay.set(p.id, (history = []))
    if (history.length === DAY) history.shift()
    history.push({
      camp: c,
      stock: totalKcal(c.diet.stock),
      action: p.action,
      distance: dist(p, c),
      hunger: p.hunger,
      ill: !!p.ill,
      carrying: !!p.load,
    })
  }
  tick(w)
  for (const p of alive)
    if (p.died) {
      const history = lastDay.get(p.id)
      lastDay.delete(p.id)
      if (p.reason !== 'Hunger') continue
      const before = history.at(-1),
        count = (f) => history.filter(f).length
      const row = [
        p.died,
        p.id,
        p.name,
        before.camp.name,
        Math.floor((p.died - p.born) / YEAR),
        before.action,
        before.stock,
        before.distance.toFixed(2),
        +clearPath(p, before.camp),
        history.length,
        count((h) => h.stock === 0),
        count((h) => h.distance >= 5),
        count((h) => h.hunger > 95),
        count((h) => h.distance < 5 && h.stock >= 2400 && h.hunger > 47),
        count((h) => h.ill),
        count((h) => h.carrying),
      ]
      assert.equal(fields.length, row.length)
      console.log(row.join(','))
    }
}
assert.equal(energyBalance(w), 0)
console.error('Final deaths, RNG', w.counts.deaths, w.seed)
