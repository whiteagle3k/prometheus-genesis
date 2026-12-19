import { create, tick, YEAR } from '../src/world.js'
import { hydrate } from '../src/resources.js'
import { writeFileSync, readFileSync, renameSync, appendFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const [out, years = '5000', seed = '731', resume] = process.argv.slice(2)
if (!out) throw Error('Provide an output prefix')
const w = resume ? hydrate(JSON.parse(readFileSync(resume, 'utf8'))) : create(+seed)
assert.equal(w.origin, +seed)
const start = (w.time - 8) / YEAR
assert.ok(Number.isInteger(start))
const traits = Object.keys(w.people[0].genes)
function group(people) {
  const mean = (get) => (people.length ? people.reduce((n, p) => n + get(p), 0) / people.length : null)
  const sounds = {}
  for (const p of people)
    for (const [key, { form }] of Object.entries(p.words)) {
      const words = (sounds[key] ??= {})
      words[form] = (words[form] || 0) + 1
    }
  return {
    n: people.length,
    female: people.filter((p) => p.sex).length,
    mothers: people.filter((p) => p.sex && w.time - p.born >= 18 * YEAR && w.time - p.born < 40 * YEAR)
      .length,
    fathers: people.filter((p) => !p.sex && w.time - p.born >= 18 * YEAR && w.time - p.born < 54 * YEAR)
      .length,
    generation: Math.max(0, ...people.map((p) => p.generation)),
    genes: Object.fromEntries(traits.map((key) => [key, mean((p) => p.genes[key])])),
    skills: Object.fromEntries(['fire', 'spear', 'gather'].map((k) => [k, mean((p) => p.skills[k])])),
    methods: w.deposits.map((_, k) => people.filter((p) => p.methods.includes(k)).length),
    sounds,
  }
}
function record(year) {
  const live = w.people.filter((p) => !p.died)
  assert.equal(
    live.length,
    w.initialSize * w.tribes.filter((c) => c.parent == null).length + w.counts.births - w.counts.deaths,
  )
  const animals = w.wildlife.map((s, i) => {
    const herd = w.animals.filter((a) => a.kind === i && !a.dead)
    assert.equal(herd.length, s.initial + s.born - s.hunted - s.lost)
    return [herd.length, s.born, s.hunted, s.lost, Math.max(0, ...herd.map((a) => a.generation))]
  })
  const { history, ...encounters } = w.relations
  const row = {
    year,
    time: w.time,
    rng: w.seed,
    groups: w.tribes.map((c, i) => ({
      ...group(live.filter((p) => p.tribe === i)),
      stores: [c.food, c.water, c.wood],
      ...c.ledger,
    })),
    ...w.counts,
    ...encounters,
    animals,
    minerals: w.deposits.map((a) => a.available),
    plants: new Set(w.groves.map((g) => g.kind)).size,
  }
  appendFileSync(out + '.ndjson', JSON.stringify(row) + '\n')
  if (year % 10 === 0 || year === +years) {
    writeFileSync(out + '.partial', JSON.stringify(w))
    renameSync(out + '.partial', out + '.json')
    console.log(
      year,
      row.groups.map((c) => c.n).join('/'),
      row.births,
      row.deaths,
      animals.map((a) => a[0]).join('/'),
      Math.round(performance.now() / 1000),
    )
  }
}
if (!resume) {
  writeFileSync(out + '.ndjson', '')
  record(0)
}
for (let year = start + 1; year <= +years; year++) {
  for (let i = 0; i < YEAR; i++) tick(w)
  record(year)
}
