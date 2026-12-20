import { create } from '../src/world.js'
import { pantry } from '../src/nutrition.js'

export function accessWorld(mode, seed) {
  const empty = mode.endsWith('Wild'),
    variant = mode.replace(/Wild$/, '')
  const connections =
    variant === 'control' ? (empty ? 'packs' : 'linked') : variant === 'rich' ? 'growth' : variant
  const w = create(seed, 12, {
    connections,
    cycle: 'full',
    adaptation: 'regional',
    demography: true,
    climate: true,
    specialize: true,
    innovation: true,
  })
  if (empty) {
    w.people = []
    w.nutrition.initial = 0
    for (const c of w.tribes) {
      c.food = c.fire = c.wood = c.water = c.size = 0
      c.diet = pantry(c.diet)
    }
  }
  return { w, empty }
}
