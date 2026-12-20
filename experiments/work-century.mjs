// Compare the work rules over a century without intervening in either history.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { age, create, tick, DAY, YEAR } from '../src/world.js'
import { defaultSetup } from '../src/scenarios.js'
import { demographics } from '../src/evolution.js'

const previous = JSON.parse(readFileSync(new URL('../docs/work-holdout.json', import.meta.url))).rows
const seeds = process.argv.slice(2).map(Number)
if (!seeds.length) seeds.push(...previous.map((r) => r.seed))
assert.equal(new Set(seeds).size, seeds.length)
for (const seed of seeds) {
  const check = previous.find((r) => r.seed === seed)
  assert.ok(check)
  const pair = [false, true].map((specialize) => ({
    w: create(seed, 12, {
      specialize,
      setup: defaultSetup(),
      audit: true,
      trace: true,
      climate: true,
      innovation: true,
      demography: true,
    }),
    men: 0,
    women: 0,
  }))
  const [a, b] = pair.map((x) => x.w)
  const founders = (w) => w.people.map((p) => [p.born, p.sex, p.tribe, p.genes])
  assert.deepEqual(founders(a), founders(b))
  assert.deepEqual(a.animals, b.animals)
  assert.deepEqual(a.groves, b.groves)
  for (let year = 1; year <= 100; year++) {
    for (let i = 0; i < YEAR; i++) {
      for (const run of pair) {
        const { w } = run
        for (const p of w.people) {
          if (!p.died && p.action === 'hunt' && age(w, p) >= 18) run[p.sex ? 'women' : 'men']++
        }
        tick(w)
      }
      if (!(a.time % DAY)) {
        assert.equal(a.weather, b.weather)
        assert.equal(a.harvest, b.harvest)
        assert.equal(a.climate.seed, b.climate.seed)
      }
    }
    if (year === 5) {
      for (const field of ['men', 'women']) assert.equal(pair[1][field], check[field].hunt)
    }
    for (const { w, men, women } of pair) {
      const alive = w.people.filter((p) => !p.died)
      assert.equal(alive.length, 72 + w.counts.births - w.counts.deaths)
      assert.equal(
        alive.length,
        w.tribes.reduce((s, c) => s + c.size, 0),
      )
      const total = (key) => w.tribes.reduce((s, c) => s + c.ledger[key], 0)
      const wildlife = w.wildlife.map((s) => s.initial + s.born - s.hunted - s.lost)
      assert.equal(
        wildlife.reduce((a, b) => a + b),
        w.animals.filter((a) => !a.dead).length,
      )
      const known = new Set(alive.flatMap((p) => Object.keys(p.know ?? {})))
      const { age15, age45 } = demographics(w)
      console.log(
        JSON.stringify({
          seed,
          year,
          work: w.specialize ? 'revised' : 'original',
          people: alive.length,
          camps: w.tribes.filter((c) => c.size).length,
          births: w.counts.births,
          deaths: w.counts.deaths,
          age15,
          age45,
          men,
          women,
          hunts: w.counts.hunts,
          hungryDays: total('hungryDays'),
          campDays: total('monitored'),
          plants: total('fruit'),
          meat: total('meat'),
          fish: total('fish'),
          wildlife,
          discovered: Object.keys(w.innovation.first).length,
          known: [...known].sort(),
          lessons: w.innovation.lessons,
          uses: w.innovation.uses,
        }),
      )
    }
  }
  console.error('Verified', seed)
}
