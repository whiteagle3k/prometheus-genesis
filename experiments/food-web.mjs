import assert from 'node:assert/strict'
import { create, tick, YEAR, DAY } from '../src/world.js'
import { balance } from '../src/wolves.js'
import { species } from '../src/species.js'

const [mode, people, years = '25', ...seeds] = process.argv.slice(2)
assert.ok(['packs', 'seasonal', 'resident', 'indirect'].includes(mode))
assert.ok(['0', '72'].includes(people))
assert.ok(+years > 0 && Number.isInteger(+years))
for (const seed of seeds.length ? seeds.map(Number) : [731, 331, 6908, 19, 41, 83, 157, 307, 601]) {
  const w = create(seed, 12, {
    climate: true,
    demography: true,
    specialize: true,
    innovation: true,
    packs: true,
    foodWeb: mode === 'packs' ? false : mode === 'indirect' ? 'seasonal' : mode,
  })
  assert.equal(!!w.foodWeb, mode !== 'packs')
  if (mode === 'indirect') {
    assert.equal(+people, 72)
    w.foodWeb.skipWolfEncounters = true
  }
  if (!+people) {
    w.people = []
    for (const c of w.tribes) c.fire = c.size = c.water = c.food = c.wood = 0
  }
  let extinct = null,
    wolfDays = 0
  const total = (k) => w.tribes.reduce((s, c) => s + c.ledger[k], 0)
  for (let year = 0; year <= +years; year++) {
    if (year)
      for (let h = 0; h < YEAR; h++) {
        tick(w)
        if (w.time % DAY === 0) {
          const wolves = w.animals.filter((a) => a.kind === 7).length
          wolfDays += wolves
          if (!wolves) extinct ??= w.time - 8
          if (extinct) assert.equal(wolves, 0)
        }
      }
    const count = species.map(() => 0)
    for (const a of w.animals) if (!a.dead) count[a.kind]++
    for (const [k, s] of w.wildlife.entries())
      assert.equal(count[k], s.initial + s.born - s.hunted - s.lost)
    for (const key of Object.keys(w.packs.meat)) assert.equal(balance(w, key), 0)
    const pop = w.people.filter((p) => !p.died).length
    assert.equal(pop, +people + w.counts.births - w.counts.deaths)
    assert.ok(total('meat') <= Object.values(w.packs.meat).reduce((s, c) => s + c.human, 0))
    const wolves = w.packs.kills.reduce((a, b) => a + b, 0)
    console.log(
      JSON.stringify({
        mode,
        founders: +people,
        seed,
        year,
        climate: w.climate.seed,
        pop,
        count,
        extinct,
        wolfDays,
        wolfBirths: w.wildlife[7].born,
        wolfKills: wolves,
        hunts: w.counts.hunts,
        plants: total('fruit'),
        meat: total('meat'),
        fish: total('fish'),
        hungry: total('hungryDays'),
        days: total('monitored'),
        takenByPeople: w.packs.meat.wolf.human,
        takenByWolves: w.packs.meat.human.wolf,
        ...(w.foodWeb
          ? {
              trips: w.foodWeb.trips,
              arrivals: w.foodWeb.arrivals,
              juvenileKills: w.foodWeb.juvenileKills,
              flights: w.foodWeb.flights,
              grazed: Math.round(w.foodWeb.grazed),
            }
          : {}),
      }),
    )
  }
  console.error(mode, people, seed)
}
