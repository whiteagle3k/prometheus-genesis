import { create, tick, YEAR } from './src/world.js'
import { writeFileSync, readFileSync, renameSync } from 'node:fs'
import { hydrate } from './src/resources.js'
import assert from 'node:assert/strict'
const [years = '10', seed = '731', output, mode = 'extended', resume] = process.argv.slice(2)
if (
  ![
    'extended',
    'six',
    'no-mutations',
    'control',
    'field',
    'culture',
    'forager',
    'combined',
    'calories',
    'wildlife',
    'packs',
    'specialized',
  ].includes(mode)
)
  throw Error(
    'Use extended, six, no-mutations, control, field, culture, forager, combined, packs, calories, wildlife or specialized',
  )
const w = resume
  ? hydrate(JSON.parse(readFileSync(resume, 'utf8')))
  : create(Number(seed), 12, {
      extended: mode !== 'six',
      innovation: ['culture', 'combined', 'specialized', 'wildlife', 'calories'].includes(mode),
      specialize: ['specialized', 'wildlife', 'calories'].includes(mode),
      nutrition: mode === 'calories',
      foodWeb: ['calories', 'wildlife'].includes(mode) && 'seasonal',
      packs: mode === 'packs',
      demography: ['forager', 'combined', 'packs', 'specialized', 'wildlife', 'calories'].includes(
        mode,
      ),
      field: mode === 'field',
      climate: [
        'field',
        'control',
        'culture',
        'forager',
        'combined',
        'packs',
        'specialized',
        'wildlife',
        'calories',
      ].includes(mode),
      mutation: mode === 'no-mutations' ? 0 : undefined,
    })
assert.equal(w.origin, Number(seed))
const start = (w.time - 8) / YEAR
assert.ok(Number.isInteger(start))
function save() {
  writeFileSync(output + '.partial', JSON.stringify(w))
  renameSync(output + '.partial', output)
}
for (let y = start + 1; y <= Number(years); y++) {
  for (let i = 0; i < YEAR; i++) tick(w)
  const alive = w.people.filter((p) => !p.died)
  assert.equal(alive.length, 72 + w.counts.births - w.counts.deaths)
  assert.ok(w.tribes.every((c) => c.water >= 0 && c.wood >= 0 && c.food >= 0))
  if (output && (y % 100 === 0 || y === Number(years))) save()
  console.log(
    JSON.stringify({
      year: y,
      groups: w.tribes.map((c, i) => alive.filter((p) => p.tribe === i).length),
      animals: w.animals.filter((a) => !a.dead).length,
      species: w.wildlife.map((s) => s.initial + s.born - s.hunted - s.lost),
      meetings: w.relations.meetings,
      internal: w.relations.internal,
      external: w.relations.external,
      raids: w.relations.raids,
      aid: w.relations.aid,
      ...w.counts,
      techniques: alive.filter((p) => p.know).length,
      ...(w.innovation
        ? {
            discoveries: w.innovation.discoveries,
            unique: Object.keys(w.innovation.first).length,
            lessons: w.innovation.lessons,
            uses: w.innovation.uses,
            crossings: w.innovation.crossings,
          }
        : {}),
      contact: w.contact,
      generation: Math.max(0, ...alive.map((p) => p.generation)),
    }),
  )
}
