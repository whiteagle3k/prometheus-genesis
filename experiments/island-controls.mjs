// Short paired scenarios. No changes to the island engine or the long runs.
import { strict as assert } from 'node:assert'
import { create, tick, YEAR } from '../src/world.js'
import { species } from '../src/species.js'
import { mutationRate } from '../src/traits.js'
const [model = 'standard', span = '50'] = process.argv.slice(2)
assert.ok(['standard', 'forager'].includes(model))
const options = model === 'forager' ? { climate: true, demography: true } : {}
const seeds = [731, 331, 6908],
  years = Number(span)
assert.ok(Number.isInteger(years) && years > 0)
console.log(
  [
    'seed',
    'scenario',
    'year',
    'alive',
    'occupied',
    'births',
    'deaths',
    'new_mutations',
    'hunts',
    'attacks_by_predators',
    'plant_food',
    'fish',
    'meat',
    'species_remaining',
    ...(model === 'forager'
      ? ['living_with_new_mutations_at_birth', ...Object.keys(create(731).people[0].genes)]
      : []),
    ...species.flatMap((s) => ['alive', 'born', 'hunted', 'lost'].map((k) => s.name + ' ' + k)),
  ].join(','),
)
for (const seed of seeds) {
  const initial = create(seed, 12, options)
  for (const scenario of [model === 'forager' ? 'forager' : 'expanded', 'no-mutations', 'no-people']) {
    const w = create(seed, 12, { ...options, mutation: scenario === 'no-mutations' ? 0 : mutationRate })
    for (const field of ['animals', 'groves', 'fish', 'wood', 'springs', 'people'])
      assert.deepEqual(w[field], initial[field])
    if (scenario === 'no-people') {
      w.people = []
      for (const c of w.tribes) c.fire = c.size = c.water = c.food = c.wood = 0
    }
    const start = w.people.length
    for (let year = 0; year <= years; year++) {
      if (year) for (let i = 0; i < YEAR; i++) tick(w)
      const total = (k) => w.tribes.reduce((s, c) => s + c.ledger[k], 0)
      const herds = w.wildlife.map(({ initial, born, hunted, lost }, kind) => {
        const alive = w.animals.filter((a) => a.kind === kind && !a.dead).length
        assert.equal(alive, initial + born - hunted - lost)
        return [alive, born, hunted, lost]
      })
      const living = w.people.filter((p) => !p.died)
      const n = living.length
      const measures =
        model === 'forager'
          ? [
              living.filter((p) => p.mutations.length).length,
              ...Object.keys(initial.people[0].genes).map((k) =>
                n ? ((100 * living.reduce((sum, p) => sum + p.genes[k], 0)) / n).toFixed(5) : '',
              ),
            ]
          : []
      assert.equal(n, start + w.counts.births - w.counts.deaths)
      const mutations = w.people.reduce((s, p) => s + p.mutations.length, 0)
      if (scenario === 'no-mutations') assert.equal(mutations, 0)
      console.log(
        [
          seed,
          scenario,
          year,
          n,
          w.tribes.filter((c) => c.size).length,
          w.counts.births,
          w.counts.deaths,
          mutations,
          w.counts.hunts,
          total('attacks'),
          total('fruit'),
          total('fish'),
          total('meat'),
          herds.filter((h) => h[0]).length,
          ...measures,
          ...herds.flat(),
        ].join(','),
      )
    }
  }
}
