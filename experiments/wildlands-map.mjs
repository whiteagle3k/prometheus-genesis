import { accessWorld } from './access-world.mjs'
import { tick } from '../src/world.js'
import { bounds, gridFor } from '../src/island.js'
import { firstOfMonth, month } from '../src/species.js'
import { huntingKey, patrolRadius } from '../src/dynamics.js'
import { closeKin } from '../src/wolves.js'
import { writeFileSync } from 'node:fs'

const { w } = accessWorld('wildlands', 731)
const grid = gridFor('rivers')
const step = 2
let coast = ''
for (let z = -bounds.z; z < bounds.z; z += step) {
  let start
  for (let x = -bounds.x; x <= bounds.x; x += step) {
    const on = x < bounds.x && grid.dry[(z + bounds.z) * (2 * bounds.x + 1) + x + bounds.x]
    if (on && start == null) start = x
    if (!on && start != null) {
      coast += 'M' + start + ' ' + z + 'h' + (x - start) + 'v' + step + 'h' + (start - x) + 'Z'
      start = null
    }
  }
}
const point = (a) => [Math.round(a.x), Math.round(a.z)]
const frames = []
function record() {
  const animals = w.animals.filter((a) => !a.dead)
  const wolves = animals.filter((a) => a.kind === 7)
  const prey = (k) => animals.filter((a) => a.kind === k).map(point)
  const pairs = wolves.filter(
    (a) =>
      a.sex &&
      a.adult(w.time) &&
      wolves.some(
        (b) =>
          !b.sex &&
          a.pack === b.pack &&
          b.adult(w.time) &&
          a.partner === b.uid &&
          b.partner === a.uid &&
          !closeKin(a, b),
      ),
  )
  frames.push({
    time: w.time,
    month: month(w.time, w),
    pairs: pairs.length,
    camps: w.tribes.filter((c) => c.size).map(point),
    deer: prey(0),
    boar: prey(1),
    wolves: wolves.map((a) => [...point(a), a.pack, huntingKey(a) !== a.pack ? 1 : 0]),
    territories: [...new Set(wolves.map((a) => a.pack))].map((id) => {
      const r = w.ranges.packs[id]
      return [
        id,
        ...point(r.center),
        Math.round(patrolRadius(w, r, true)),
        Math.round(r.area ?? 201),
      ]
    }),
  })
}
record()
for (let i = 0; i < 5 * 8760; i++) {
  tick(w)
  if (w.time % 24 === 8 && firstOfMonth(w)) record()
}
writeFileSync(process.argv[2], JSON.stringify({ seed: w.origin, coast, frames }) + '\n')
console.log(frames.length, 'frames', frames.at(-1).time)
