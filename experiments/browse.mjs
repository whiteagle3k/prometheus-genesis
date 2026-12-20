import { create, tick } from '../src/world.js'
import { pantry } from '../src/nutrition.js'
import { dist, clearPath } from '../src/island.js'
import { season } from '../src/species.js'
import assert from 'node:assert/strict'

// Sample the actual grid at 08:00 after the midnight grazing step. No knowledge is given to animals.
const [mode, number] = process.argv.slice(2)
const seed = Number(number)
assert.ok(['spatial', 'woodland', 'basin', 'winterPaths'].includes(mode))
const w = create(seed, 12, {
  connections: mode,
  cycle: 'full',
  adaptation: 'regional',
  demography: true,
  climate: true,
  specialize: true,
  innovation: true,
})
w.people = []
w.nutrition.initial = 0
for (const c of w.tribes) {
  c.food = c.fire = c.wood = c.water = c.size = 0
  c.diet = pantry(c.diet)
}
for (let h = 0; h <= 8760; h++) {
  if (h) tick(w)
  if (h % 24 || (h % (24 * 15) && h !== 8760)) continue
  const winter = season(w) === 3
  const browse = (g) => g.browse + (winter ? g.dormant || 0 : 0)
  const prey = w.animals.filter((a) => a.kind < 2 && !a.dead)
  const adults = prey.filter((a) => !a.dependent(w.time))
  const near = adults.filter((a) =>
    w.groves.some(
      (g) => Math.abs(g.x - a.x) < 7 && dist(a, g) < 7 && browse(g) >= 1 && clearPath(a, g),
    ),
  )
  const births = w.wildlife[0].born + w.wildlife[1].born
  const predation = w.packs.kills[0] + w.packs.kills[1]
  const other = w.wildlife[0].lost + w.wildlife[1].lost - predation
  assert.equal(
    w.wildlife[0].initial + w.wildlife[1].initial + births - other - predation,
    prey.length,
  )
  console.log(
    JSON.stringify({
      mode,
      seed,
      day: h / 24,
      winter,
      prey: prey.length,
      births,
      predation,
      other,
      independent: adults.length,
      near: near.length,
      available: Math.floor(w.groves.reduce((s, g) => s + browse(g), 0)),
      dormant: Math.floor(w.groves.reduce((s, g) => s + (g.dormant || 0), 0)),
    }),
  )
}
