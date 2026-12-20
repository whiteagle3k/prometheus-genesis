import { accessWorld } from './access-world.mjs'
import { tick } from '../src/world.js'
import { dist, clearPath } from '../src/island.js'
import { residual } from '../src/reserves.js'
import assert from 'node:assert/strict'

// Overlapping hourly windows would over-represent large packs. Keep only the
// first and final 720 hours, using equal island weights for paired contrasts.
const [mode, number] = process.argv.slice(2)
const seed = Number(number)
const { w } = accessWorld(mode, seed)
const width = 720
const ring = []
let first
let hours = 0,
  near = 0,
  adult = 0,
  stock = 0,
  adultKm = 0
function measure() {
  return {
    adult,
    near,
    adultKm,
    stock,
    spent: w.links.wolves.spent,
    eaten: w.links.wolves.eaten,
    attempts: w.packs.attempts,
    kills: w.packs.kills.reduce((a, b) => a + b, 0),
    alarms: w.herds.alarms,
  }
}
const difference = (a, b) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k] - b[k]]))
const start = measure()
while (hours < 5 * 8760) {
  const wolves = w.animals.filter((a) => a.kind === 7 && !a.dead)
  if (!wolves.length) break
  ring[hours % width] = measure()
  const adults = wolves.filter((a) => w.time - a.born >= 8760)
  const positions = adults.map((a) => ({ x: a.x, z: a.z }))
  const prey = w.animals.filter((b) => !b.dead && b.kind < 2)
  stock += prey.length
  for (const a of adults) {
    adult++
    if (prey.some((b) => !(b.evade > w.time) && dist(a, b) < 13 && clearPath(a, b))) near++
  }
  tick(w)
  for (const [i, a] of adults.entries()) adultKm += dist(positions[i], a) * w.region.km
  hours++
  if (hours === width) first = difference(measure(), start)
}
assert.ok(!w.animals.some((a) => a.kind === 7 && !a.dead))
assert.ok(hours > 2 * width)
assert.ok(Math.abs(residual(w)) < 0.1)
const last = difference(measure(), ring[hours % width])
console.log(
  JSON.stringify({
    mode,
    seed,
    hours,
    first,
    last,
    remaining: w.animals.filter((a) => a.kind < 2 && !a.dead).length,
    births: w.wildlife[7].born,
    loss: w.links.wolves,
    weather: w.climate.seed,
  }),
)
