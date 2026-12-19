import { create, YEAR, tick, familyStats } from '../src/world.js'
const [seed, years, placement] = process.argv.slice(2)
if (
  !['base', 'swap', 'equal', 'adults', 'families'].includes(placement) ||
  !Number.isInteger(+seed) ||
  !Number.isInteger(+years) ||
  +years < 1
)
  throw Error('Use node experiments/local.mjs SEED YEARS base|swap|equal|adults|families')
const w = create(+seed, 15, {
  network: false,
  founders: ['adults', 'families'].includes(placement) ? placement : 'base',
  swap: placement === 'swap',
  equalCosts: placement === 'equal',
})
for (let year = 1; year <= +years; year++) {
  for (let i = 0; i < YEAR; i++) tick(w)
  const camps = w.tribes.map((c, i) => {
    const roster = w.people.filter((p) => p.tribe === i),
      alive = roster.filter((p) => !p.died)
    const deaths = {}
    for (const p of roster) if (p.died) deaths[p.reason] = (deaths[p.reason] || 0) + 1
    const {
      leanDays,
      longestLean,
      predatorHours,
      hungryDays,
      shortages,
      monitored,
      pursuits,
      attacks,
      maulings,
      predatorDeaths,
      kills,
      fish,
      fruit,
      meat,
    } = c.ledger
    return {
      name: c.name,
      n: alive.length,
      ...familyStats(w, i),
      births: roster.length - 15,
      deaths,
      leanDays,
      longestLean,
      predatorHours,
      hungryDays,
      shortages,
      monitored,
      pursuits,
      attacks,
      maulings,
      predatorDeaths,
      kills,
      fish,
      fruit,
      meat,
    }
  })
  console.log(
    JSON.stringify({
      seed: w.origin,
      placement,
      year,
      camps,
      animals: w.animals.length,
      wolves: w.animals.filter((a) => a.kind === 7).length,
      bears: w.animals.filter((a) => a.kind === 8).length,
      extinct: w.wildlife.filter((s, k) => !w.animals.some((a) => a.kind === k)).length,
      meetings: w.relations.meetings,
      mixed: w.people.filter((p) => p.ancestry > 0 && p.ancestry < 1).length,
    }),
  )
}
