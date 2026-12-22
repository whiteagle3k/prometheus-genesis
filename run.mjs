import { fieldRates } from './src/access.js'
import { yearHours } from './src/species.js'
import { create, tick } from './src/world.js'
import { writeFileSync, readFileSync, renameSync } from 'node:fs'
import { hydrate } from './src/resources.js'
import assert from 'node:assert/strict'
const [years = '10', seed = '731', output, preset = 'wildlands', resume] = process.argv.slice(2)
const connected = ['wildlands','herds','spatial','linked','valley'].includes(preset)
const mode = connected || preset === 'regional' ? 'annual' : preset
if (
  ![
    'annual',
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
    'Use wildlands, herds, spatial, linked, valley, regional, annual, extended, six, no-mutations, control, field, culture, forager, combined, packs, calories, wildlife or specialized',
  )
const w = resume
  ? hydrate(JSON.parse(readFileSync(resume, 'utf8')))
  : create(Number(seed), 12, {
      avoidCamps: true,
      fieldcraft: ['combined','forager','packs','specialized','wildlife','calories'].includes(mode),
      adaptation: (connected || preset === 'regional') && 'regional',
      connections: connected && preset,
      extended: mode !== 'six',
      innovation: ['culture', 'combined', 'specialized', 'wildlife', 'calories', 'annual'].includes(
        mode,
      ),
      specialize: ['specialized', 'wildlife', 'calories', 'annual'].includes(mode),
      cycle: mode === 'annual' && 'full',
      nutrition: ['annual', 'calories'].includes(mode),
      foodWeb: ['annual', 'calories', 'wildlife'].includes(mode) && 'seasonal',
      packs: mode === 'packs',
      demography: [
        'forager',
        'combined',
        'packs',
        'specialized',
        'wildlife',
        'calories',
        'annual',
      ].includes(mode),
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
        'annual',
      ].includes(mode),
      mutation: mode === 'no-mutations' ? 0 : undefined,
    })
assert.equal(w.origin, Number(seed))
const start = (w.time - 8) / yearHours(w)
assert.ok(Number.isInteger(start))
function save() {
  writeFileSync(output + '.partial', JSON.stringify(w))
  renameSync(output + '.partial', output)
}
for (let y = start + 1; y <= Number(years); y++) {
  for (let i = 0; i < yearHours(w); i++) tick(w)
  const alive = w.people.filter((p) => !p.died)
  assert.equal(alive.length, 72 + w.counts.births - w.counts.deaths)
  assert.ok(w.tribes.every((c) => c.water >= 0 && c.wood >= 0 && c.food >= 0))
  if (output && (y % 100 === 0 || y === Number(years))) save()
  console.log(
    JSON.stringify({
      year: y,
      ...(w.dynamics ? {events:w.dynamics.events, diet:w.wolfDiet} : {}),
      ...(w.herds ? {herds:w.herds} : {}),
      ...(w.access ? {access:w.access, rates:fieldRates(w)} : {}),
      ...(w.links ? {visits:w.links.trips, settled:w.links.settled, crossBirths:w.links.crossBirths, wolfBudget:w.links.wolves} : {}),
      ...(w.region
        ? {
            campMoves: w.region.moves,
            cacheRecovered: w.region.retrieved,
            disputesDefused: w.region.defused,
          }
        : {}),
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
