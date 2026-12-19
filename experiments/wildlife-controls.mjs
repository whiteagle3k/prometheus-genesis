// Remove people and vary only the number of founding wolves. All founder
// draws occur before removals. The weather stream is shared within a seed.
import { create, tick, YEAR } from '../src/world.js'
import { species } from '../src/species.js'
import assert from 'node:assert/strict'
const seeds = [731, 331, 6908],
  years = 50
const wolves = species.findIndex((s) => s.name === 'Gray wolf')
assert.equal(wolves, 7)
const results = []
for (const seed of seeds) {
  const ref = create(seed, 12, { climate: true, demography: true })
  const climates = []
  for (const start of [8, 4, 2, 0]) {
    const w = create(seed, 12, { climate: true, demography: true })
    for (const key of ['animals', 'groves', 'fish', 'springs', 'wood', 'people'])
      assert.deepEqual(w[key], ref[key])
    w.people = []
    for (const c of w.tribes) c.fire = c.size = c.water = c.food = c.wood = 0
    const retained = [0, 0]
    w.animals = w.animals.filter((a) => a.kind !== wolves || retained[a.sex]++ < start / 2)
    assert.equal(w.animals.filter((a) => a.kind === wolves).length, start)
    w.wildlife[wolves].initial = start
    const history = []
    for (let y = 0; y <= years; y++) {
      if (y) for (let h = 0; h < YEAR; h++) tick(w)
      if (start === 8) climates.push(w.climate.seed)
      assert.equal(w.climate.seed, climates[y])
      const counts = species.map(() => 0)
      for (const a of w.animals) if (!a.dead) counts[a.kind]++
      for (const [k, s] of w.wildlife.entries()) {
        assert.equal(s.hunted, 0)
        assert.equal(counts[k], s.initial + s.born - s.lost)
        if (y && history[y - 1][k] === 0) assert.equal(counts[k], 0)
      }
      history.push(counts)
    }
    results.push({ seed, start, history })
    console.error(seed, start, history.at(-1).join(' '))
  }
}
console.log(JSON.stringify({ species: species.map((s) => s.name), years, results }))
