import { create, tick, YEAR } from './src/world.js'
import { writeFileSync } from 'node:fs'
const w = create(Number(process.argv[3] || 731))
for (let y = 1; y <= Number(process.argv[2] || 10); y++) {
  for (let i = 0; i < YEAR; i++) tick(w)
  const alive = w.people.filter((p) => !p.died)
  console.log(
    JSON.stringify({
      year: y,
      groups: w.tribes.map((c, i) => alive.filter((p) => p.tribe === i).length),
      animals: w.animals.length,
      ...w.counts,
      techniques: alive.filter((p) => p.methods.length).length,
      contact: w.contact,
      generation: Math.max(0, ...alive.map((p) => p.generation)),
    }),
  )
}
if (process.argv[4]) writeFileSync(process.argv[4], JSON.stringify(w))
