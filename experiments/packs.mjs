import { create, tick, YEAR } from '../src/world.js'
import { balance } from '../src/wolves.js'
import { species } from '../src/species.js'
import assert from 'node:assert/strict'
const [years, mode, ...seeds] = process.argv.slice(2)
assert.ok(Number.isInteger(+years) && +years > 0)
assert.ok(['legacy', 'packs', 'inhabited', 'no-wolves', 'prey-capacity'].includes(mode))
// This separate CLI process modifies density regulation for eligible prey
// only. The terrain and all founder counts and positions stay fixed.
if (mode === 'prey-capacity') {
  const limits = species.map((s) => s.capacity)
  for (const [k, s] of species.entries()) if (k < 6 && k !== 3) s.capacity *= 2
  assert.deepEqual(
    species.map((s, k) => s.capacity / limits[k]),
    [2, 2, 2, 1, 2, 2, 1, 1, 1, 1],
  )
}
for (const seed of seeds.map(Number)) {
  const w = create(seed, 12, { climate: true, demography: true, packs: mode !== 'legacy' })
  if (mode === 'no-wolves') {
    w.animals = w.animals.filter((a) => a.kind !== 7)
    w.wildlife[7].initial = 0
  }
  if (mode === 'legacy' || mode === 'packs' || mode === 'prey-capacity') {
    w.people = []
    for (const c of w.tribes) c.fire = c.size = c.water = c.food = c.wood = 0
  }
  const pack = () => w.animals.filter((a) => a.kind === 7 && !a.dead)
  let last = pack(),
    age = 0,
    hunger = 0,
    days = 0
  const history = []
  for (let year = 0; year <= +years; year++) {
    if (year)
      for (let h = 0; h < YEAR; h++) {
        if ((w.time + 1) % 24 === 0) last = pack()
        tick(w)
        if (w.time % 24 === 0) {
          for (const a of last) {
            if (a.dead) {
              if (a.condition <= 0) hunger++
              else if (a.end <= w.time) age++
            }
          }
          days += pack().length
        }
      }
    const counts = species.map(() => 0)
    for (const a of w.animals) if (!a.dead) counts[a.kind]++
    for (const [k, s] of w.wildlife.entries())
      assert.equal(counts[k], s.initial + s.born - s.hunted - s.lost)
    assert.equal(age + hunger, w.wildlife[7].lost)
    if (w.packs) for (const key of Object.keys(w.packs.meat)) assert.equal(balance(w, key), 0)
    const { litters, attempts, kills, shared, dispersals, pupLosses = 0 } = w.packs || {}
    const total = (key) => w.tribes.reduce((n, c) => n + c.ledger[key], 0)
    const flow = w.packs && {
      meat: structuredClone(w.packs.meat),
      humanFirst: w.packs.humanFirst,
      wolfFirst: w.packs.wolfFirst,
    }
    const families = [...new Set(pack().map((a) => a.pack))].map((id) => {
      const members = pack().filter((a) => a.pack === id)
      const mature = members.filter((a) => a.adult(w.time))
      return {
        id,
        n: members.length,
        adult: mature.length,
        eligible: mature.some((a) => a.sex && mature.some((b) => a.accepts(w, b))),
      }
    })
    history.push({
      year,
      counts,
      ...(mode === 'prey-capacity' && !year ? { limits: species.map((s) => s.capacity) } : {}),
      ...flow,
      families,
      humanHunts: w.counts.hunts,
      humanByKind: w.wildlife.map((s) => s.hunted),
      delivered: total('meat'),
      fish: total('fish'),
      plants: total('fruit'),
      attacks: total('attacks'),
      weather: w.climate.seed,
      born: w.wildlife[7].born,
      age,
      hunger: hunger - pupLosses,
      pupLosses,
      days,
      litters,
      attempts,
      kills: kills?.slice(),
      shared,
      dispersals,
      people: w.people.filter((p) => !p.died).length,
    })
    if (year % 10 === 0)
      console.error(
        seed,
        mode,
        year,
        counts.slice(0, 8).join(','),
        litters,
        age,
        hunger,
        kills?.join(','),
        dispersals,
      )
  }
  console.log(JSON.stringify({ seed, mode, history }))
}
