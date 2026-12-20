import { reference, cases } from './census.mjs'
import { tick, YEAR } from '../src/world.js'
import assert from 'node:assert/strict'
const [name, start = '0', end = '12', coast = '0'] = process.argv.slice(2)
const { year: begin, observations } = cases[name]
for (let i = +start; i < +end; i++) {
  const seed = 21001 + 7919 * i
  const rate = Number(coast)
  const worlds = rate
    ? [reference(name, seed, true, rate)]
    : [false, true].map((mode) => reference(name, seed, mode))
  for (let year = begin; year <= Math.max(...Object.keys(observations)); year++) {
    for (const [j, w] of worlds.entries()) {
      if (year > begin) for (let h = 0; h < YEAR; h++) tick(w)
      const living = w.people.filter((p) => !p.died)
      const life = (years) => {
        const births = w.people.filter((p) => p.parents.length && p.born + years * YEAR <= w.time)
        return [births.filter((p) => !p.died || p.died >= p.born + years * YEAR).length, births.length]
      }
      assert.equal(living.length, observations[begin] + w.counts.births - w.counts.deaths)
      const total = (k) => w.tribes.reduce((s, c) => s + (c.ledger[k] ?? 0), 0)
      console.log(
        JSON.stringify({
          name,
          seed,
          year,
          profile: rate ? 'coast-' + rate : j ? 'structured' : 'game',
          ...(rate
            ? { attempts: w.coast.attempts, catches: w.coast.catches, marine: total('marine') }
            : {}),
          ...(name === 'pitcairn'
            ? { maleFounders: living.filter((p) => !p.parents.length && p.sex === 0).length }
            : {}),
          people: living.length,
          camps: w.tribes.filter((c) => c.size).length,
          births: w.counts.births,
          deaths: w.counts.deaths,
          age1: life(1),
          age5: life(5),
          hungry: total('hungryDays'),
          observed: total('monitored'),
          plants: total('fruit'),
          meat: total('meat'),
          fish: total('fish'),
          discoveries: Object.keys(w.innovation.first).length,
          lessons: w.innovation.lessons,
          signals: living.filter((p) => Object.keys(p.words).length).length,
        }),
      )
    }
    if (rate) {
      const w = worlds[0]
      assert.ok(w.coast.sites.every((s) => s.available >= 0 && s.available <= s.capacity))
      assert.ok(w.tribes.reduce((s, c) => s + (c.ledger.marine ?? 0), 0) <= 6 * w.coast.catches)
    } else assert.equal(worlds[0].climate.seed, worlds[1].climate.seed)
  }
  console.error('Verified', name, seed)
}
