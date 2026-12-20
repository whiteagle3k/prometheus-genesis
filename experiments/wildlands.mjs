import { accessWorld } from './access-world.mjs'
import { tick } from '../src/world.js'
import { energyBalance } from '../src/nutrition.js'
import { balance, closeKin } from '../src/wolves.js'
import { residual } from '../src/reserves.js'
import { dist } from '../src/island.js'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const [mode, number, limit, out] = process.argv.slice(2)
const seed = Number(number)
const { w, empty } = accessWorld(mode, seed)
w.wolfDiet ??= [Array(10).fill(0), Array(10).fill(0)]
const sum = (a) => a.reduce((s, n) => s + n, 0)
let last = 0,
  lastPair = 0,
  daysWithPair = 0
const pairs = (wolves) =>
  wolves.filter(
    (a) =>
      a.sex &&
      a.adult(w.time) &&
      wolves.some(
        (b) =>
          !b.sex &&
          a.pack === b.pack &&
          a.partner === b.uid &&
          b.partner === a.uid &&
          b.adult(w.time) &&
          !closeKin(a, b),
      ),
  )
const areas = new Map()
for (let y = 1; y <= Number(limit); y++) {
  let pairHours = 0,
    closeHours = 0
  for (let i = 0; i < 8760; i++) {
    tick(w)
    const wolves = w.animals.filter((a) => a.kind === 7 && !a.dead)
    if (!wolves.length) continue
    last = Math.ceil((w.time - 8) / 24)
    if (pairs(wolves).length) {
      if (lastPair !== last) daysWithPair++
      lastPair = last
    }
    const adults = wolves.filter((a) => w.time - a.born >= 8760)
    for (const [j, a] of adults.entries()) {
      for (let k = 0; k < j; k++) {
        if (adults[k].pack !== a.pack) continue
        pairHours++
        if (dist(a, adults[k]) * w.region.km <= 1) closeHours++
      }
    }
    if (w.time % 24 === 0) {
      for (const id of new Set(wolves.map((a) => a.pack))) {
        const r = w.ranges.packs[id]
        if (r.area) {
          const sample = areas.get(id) ?? { n: 0, total: 0, max: 0 }
          sample.n++
          sample.total += r.area
          sample.max = Math.max(sample.max, r.area)
          areas.set(id, sample)
        }
      }
    }
  }
  const b = w.links.wolves
  const wolves = w.animals.filter((a) => a.kind === 7 && !a.dead)
  const animals = (k) => w.animals.filter((a) => a.kind === k && !a.dead).length
  const living = w.people.filter((p) => !p.died)
  assert.equal(energyBalance(w), 0)
  assert.ok(Math.abs(residual(w)) < 0.1)
  for (const name in w.packs.meat) assert.equal(balance(w, name), 0)
  assert.equal(living.length, (empty ? 0 : 72) + w.counts.births - w.counts.deaths)
  assert.equal(wolves.length + b.age + b.starved + b.orphaned + b.early, 8 + w.wildlife[7].born)
  for (const k of [0, 1, 2]) {
    const s = w.wildlife[k]
    assert.equal(animals(k), s.initial + s.born - s.hunted - s.lost)
  }
  const kg = sum(Object.values(w.packs.meat).map((r) => r.wolf))
  assert.equal(kg, sum(w.wolfDiet.flat()))
  const samples = [...areas.values()]
  const d = w.dynamics
  console.log(
    JSON.stringify({
      mode,
      seed,
      y,
      weather: w.climate.seed,
      pop: living.length,
      hunger: w.people.filter((p) => p.died && p.reason === 'Hunger').length,
      deer: animals(0),
      boar: animals(1),
      hare: animals(2),
      prey: animals(0) + animals(1),
      wolves: wolves.length,
      pairs: pairs(wolves).length,
      last,
      lastPair,
      daysWithPair,
      pups: w.wildlife[7].born,
      yearlings: b.yearlings,
      starved: b.starved,
      litters: w.packs.litters,
      newPacks: w.fieldwork.newPacks,
      transfers: w.packs.dispersals,
      kg,
      diet: w.wolfDiet,
      attempts: w.packs.attempts,
      kills: sum(w.packs.kills),
      pairHours,
      closeHours,
      packDays: sum(samples.map((s) => s.n)),
      areaSum: sum(samples.map((s) => s.total)),
      maxArea: Math.max(0, ...samples.map((s) => s.max)),
      wolfKm: w.access.pathKm,
      walkHours: w.access.walkHours,
      ...(d ? { events: d.events } : {}),
      techniques: Object.keys(w.innovation.first).length,
    }),
  )
  if (out) writeFileSync(out, JSON.stringify(w))
}
