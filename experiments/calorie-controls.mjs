import assert from 'node:assert/strict'
import { create, tick, YEAR } from '../src/world.js'
import { totalKcal, energyBalance, pantry } from '../src/nutrition.js'
import { balance } from '../src/wolves.js'

const [mode, ...seeds] = process.argv.slice(2)
assert.ok(['calories', 'territories', 'learning', 'both', 'empty', 'less', 'more'].includes(mode))
for (const seed of seeds.length ? seeds.map(Number) : [731, 331, 6908, 19, 41, 83, 157, 307, 601]) {
  const w = create(seed, 12, {
    climate: true,
    demography: true,
    nutrition: true,
    specialize: true,
    innovation: true,
  })
  if (mode === 'empty') {
    w.people = []
    w.nutrition.initial = 0
    for (const c of w.tribes) {
      c.fire = c.size = c.water = c.food = c.wood = 0
      c.diet = pantry()
    }
  }
  const founders = w.people.length
  if (mode === 'less' || mode === 'more')
    for (const c of w.tribes) c.diet.plantYield = mode === 'less' ? 0.8 : 1.2
  if (['calories', 'learning'].includes(mode)) w.ranges = null
  if (['calories', 'territories', 'empty'].includes(mode)) w.nutrition.fixed = true
  const sum = (f) => w.tribes.reduce((s, c) => s + f(c), 0)
  const effort = [0, 0, 0, 0]
  let personHours = 0
  for (let year = 1; year <= 25; year++) {
    for (let hour = 0; hour < YEAR; hour++) {
      tick(w)
      personHours += founders + w.counts.births - w.counts.deaths
      if (w.time % 24 === 0)
        for (const c of w.tribes) if (c.size) effort[c.diet.focus < 0 ? 3 : c.diet.focus]++
    }
    assert.equal(energyBalance(w), 0)
    for (const origin in w.packs.meat) assert.equal(balance(w, origin), 0)
    const pop = w.people.filter((a) => !a.died).length
    assert.equal(pop, founders + w.counts.births - w.counts.deaths)
    const killed = (reason) => w.people.filter((p) => p.died && p.reason.startsWith(reason)).length
    const eaten = [0, 1, 2].map((i) => sum((c) => c.diet.eaten[i]))
    console.log(
      JSON.stringify({
        mode,
        seed,
        year,
        weather: w.climate.seed,
        pop,
        births: w.counts.births,
        deaths: w.counts.deaths,
        hunger: killed('Hunger'),
        clashes: killed('Clash'),
        wolves: w.animals.filter((a) => a.kind === 7 && !a.dead).length,
        turns: w.ranges?.turns ?? 0,
        patrols: w.ranges?.patrols ?? 0,
        hunts: w.counts.hunts,
        food: totalKcal(eaten),
        eaten,
        spent: sum((c) => c.diet.expense),
        personHours,
        effort,
        hungryDays: sum((c) => c.ledger.hungryDays),
        campDays: sum((c) => c.ledger.monitored),
      }),
    )
  }
  console.error(mode, seed)
}
