import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { YEAR, species } from '../src/species.js'
import { techniques } from '../src/innovation.js'
import { energyBalance } from '../src/nutrition.js'
import { hydrate } from '../src/resources.js'
import { balance } from '../src/wolves.js'

const [input, preview] = process.argv.slice(2)
assert.ok(input && (!preview || preview === '--preview'))
const root = fileURLToPath(new URL('../docs/', import.meta.url))
const out = preview ? join(input, 'project/docs/calories') : join(root, 'calories')
const read = (file) => readFileSync(join(input, file), 'utf8').trimEnd()
const put = (file, data) => writeFileSync(join(out, file), data + '\n')
const sum = (arr, fn) => arr.reduce((s, n) => s + fn(n), 0)
const median = (a) => {
  const b = a.slice().sort((x, y) => x - y)
  return (b[(b.length - 1) >> 1] + b[b.length >> 1]) / 2
}
const seeds = [731, 331, 6908, 19, 41, 83, 157, 307, 601]
const animalKeys = 'deer boar hare bison ibex moose fox wolf bear elephant'.split(' ')
const modes = ['calories', 'learning', 'territories', 'both', 'empty', 'less', 'more']
const csv = (raw) => {
  const [header, ...lines] = raw.split('\n'),
    fields = header.split(',')
  return lines.map((line) => {
    const values = line.split(',')
    assert.equal(values.length, fields.length)
    return Object.fromEntries(
      fields.map((k, i) => [k, Number.isFinite(+values[i]) ? +values[i] : values[i]]),
    )
  })
}
const checkpoint = read('history.json')
const w = hydrate(JSON.parse(checkpoint))
const years = (w.time - 8) / YEAR
assert.equal(w.origin, 731)
assert.equal(years, preview ? Math.floor(years / 100) * 100 : 5000)
assert.ok(years >= 200)
assert.equal(energyBalance(w), 0)
for (const origin in w.packs.meat) assert.equal(balance(w, origin), 0)
const annualRaw = read('history.csv')
  .split('\n')
  .slice(0, years + 2)
  .join('\n')
const annual = csv(annualRaw),
  last = annual.at(-1)
assert.equal(last.rng, w.seed)
const firstZero = (rows, key) => rows.find((r) => !r[key])?.year ?? null
const validate = (rows, years) => {
  assert.equal(rows.length, years + 1)
  for (const [year, r] of rows.entries()) {
    assert.equal(r.year, year)
    assert.ok(Object.values(r).every((n) => Number.isSafeInteger(n) && n >= 0))
    assert.equal(r.people, 72 + r.births - r.deaths)
    assert.equal(r.occupied, r.gathering + r.hunting + r.fishing + r.mixed)
    if (year) for (const k of ['people', ...animalKeys]) if (!rows[year - 1][k]) assert.equal(r[k], 0)
  }
}
validate(annual, years)
const controlsRaw = modes.map((mode) => read(mode + '.ndjson')).join('\n')
const controls = controlsRaw.split('\n').map(JSON.parse)
const previous = readFileSync(join(root, 'food-web.ndjson'), 'utf8')
  .trim()
  .split('\n')
  .map(JSON.parse)
  .filter((r) => r.mode === 'seasonal' && r.founders === 72 && r.year > 0)
assert.equal(controls.length, 25 * modes.length * seeds.length)
assert.equal(previous.length, seeds.length * 25)
assert.equal(annual[200].people, 0)
const comparison = {}
for (const mode of modes) {
  const selected = controls.filter((r) => r.mode === mode)
  const final = selected.filter((r) => r.year === 25)
  assert.equal(final.length, seeds.length)
  assert.equal(new Set(selected.map((r) => r.seed + '-' + r.year)).size, seeds.length * 25)
  for (const p of previous) {
    const row = selected.find((r) => r.seed === p.seed && r.year === p.year)
    assert.equal(row.weather, p.climate)
    assert.equal(
      row.food,
      sum(row.eaten, (x) => x),
    )
    assert.equal(row.pop, (mode === 'empty' ? 0 : 72) + row.births - row.deaths)
  }
  comparison[mode] = {
    medianPeople: median(final.map((r) => r.pop)),
    islandsWithWolves: final.filter((r) => r.wolves > 0).length,
    hungerDeaths: sum(final, (r) => r.hunger),
    clashDeaths: sum(final, (r) => r.clashes),
    retreats: sum(final, (r) => r.turns),
    patrols: sum(final, (r) => r.patrols),
    kcalSpentPerPersonDay:
      mode === 'empty'
        ? null
        : Math.round((24 * sum(final, (r) => r.spent)) / sum(final, (r) => r.personHours)),
    focusDays: [0, 1, 2, 3].map((i) => sum(final, (r) => r.effort[i])),
    eaten: [0, 1, 2].map((i) => sum(final, (r) => r.eaten[i])),
    people: seeds.map((s) => final.find((r) => r.seed === s).pop),
    wolves: seeds.map((s) => final.find((r) => r.seed === s).wolves),
  }
}
comparison.portions = {
  medianPeople: median(previous.filter((r) => r.year === 25).map((r) => r.pop)),
  islandsWithWolves: previous.filter((r) => r.year === 25 && r.count[7] > 0).length,
}
const islandRaw = ['seed,' + annualRaw.split('\n')[0]]
const islands = seeds.map((seed) => {
  const raw =
    seed === 731 ? annualRaw.split('\n').slice(0, 202).join('\n') : read('world' + seed + '.csv')
  assert.equal(raw.split('\n')[0], annualRaw.split('\n')[0])
  const rows = csv(raw)
  validate(rows, 200)
  const state = seed === 731 ? w : JSON.parse(read('world' + seed + '.json'))
  assert.equal(energyBalance(state), 0)
  assert.equal(state.origin, seed)
  if (seed !== 731) assert.equal(state.seed, rows.at(-1).rng)
  for (const r of controls.filter((r) => r.mode === 'both' && r.seed === seed)) {
    const a = rows[r.year]
    assert.deepEqual(
      [
        a.people,
        a.births,
        a.deaths,
        a.wolf,
        a.patrols,
        a.turns,
        a.spent,
        a.plantKcal,
        a.meatKcal,
        a.fishKcal,
      ],
      [r.pop, r.births, r.deaths, r.wolves, r.patrols, r.turns, r.spent, ...r.eaten],
    )
  }
  islandRaw.push(
    ...raw
      .split('\n')
      .slice(1)
      .map((row) => seed + ',' + row),
  )
  return {
    seed,
    people25: rows[25].people,
    people100: rows[100].people,
    people200: rows[200].people,
    wolves25: rows[25].wolf,
    wolves200: rows[200].wolf,
    peopleLost: firstZero(rows, 'people'),
    wolvesLost: firstZero(rows, 'wolf'),
    generation: Math.max(...rows.map((r) => r.generation)),
    turns: rows[200].turns,
  }
})
const hungerRaw = read('hunger.csv')
const hunger = csv(hungerRaw)
assert.deepEqual(
  hunger.map((r) => r.id).sort((a, b) => a - b),
  w.people.filter((p) => p.reason === 'Hunger' && p.died).map((p) => p.id),
)
for (const row of hunger) assert.equal(row.hour, w.people[row.id].died)
const count = (f) => hunger.filter(f).length
const campRaw = read('history-camps.csv')
const camps = csv(campRaw)
for (const year of new Set(camps.map((r) => r.year))) {
  const occupied = camps.filter((r) => r.year === year)
  assert.equal(occupied.length, annual[year].occupied)
  assert.equal(
    sum(occupied, (r) => r.population),
    annual[year].people,
  )
}
const deaths = {},
  ages = [0, 0, 0, 0]
for (const p of w.people.filter((p) => p.died)) {
  const reason = p.reason.startsWith('Clash') ? 'Clash' : p.reason
  deaths[reason] = (deaths[reason] ?? 0) + 1
  const age = (p.died - p.born) / YEAR
  ages[age < 3 ? 0 : age < 16 ? 1 : age < 45 ? 2 : 3]++
}
const lastBorn = w.people.reduce((a, b) => (a.born > b.born ? a : b))
const lastAlive = w.people.reduce((a, b) => (a.died > b.died ? a : b))
const yearOf = (t) => Math.ceil((t - 8) / YEAR)
const findings = {
  seed: w.origin,
  years,
  steps: years * YEAR,
  firstAbsent: firstZero(annual, 'people'),
  latestBirth: {
    name: lastBorn.name,
    year: yearOf(lastBorn.born),
    age: Math.floor((lastBorn.died - lastBorn.born) / YEAR),
    died: yearOf(lastBorn.died),
    reason: lastBorn.reason,
  },
  lastResident: {
    name: lastAlive.name,
    year: yearOf(lastAlive.died),
    camp: w.tribes[lastAlive.tribe].name,
    reason: lastAlive.reason,
    age: Math.floor((lastAlive.died - lastAlive.born) / YEAR),
  },
  births: last.births,
  deaths,
  ages,
  mutations: last.mutations,
  peakGeneration: Math.max(...annual.map((r) => r.generation)),
  peakSignals: Math.max(...annual.map((r) => r.signals)),
  lessons: last.lessons,
  inventions: Object.values(w.innovation.first).map((f) => ({
    name: techniques[f.tech].name,
    year: yearOf(f.at),
    inventor: w.people[f.id].name,
    camp: w.tribes[f.tribe].name,
  })),
  energy: {
    initial: w.nutrition.initial,
    accepted: sum(w.tribes, (c) => sum(c.diet.delivered, (x) => x)),
    meals: [last.plantKcal, last.meatKcal, last.fishKcal],
    spent: last.spent,
    waste: last.waste,
    overflow: sum(w.tribes, (c) => c.diet.spill),
    severe: last.hungryDays,
    days: last.campDays,
  },
  hunger: {
    n: hunger.length,
    age16to44: count((r) => r.age >= 16 && r.age < 45),
    empty: count((r) => !r.priorStock),
    away: count((r) => r.distance >= 5),
    emptyAllDay: count((r) => r.hoursEmpty === 24),
    medianHoursEmpty: median(hunger.map((r) => r.hoursEmpty)),
    noMealNearHome: count((r) => !r.hoursWithMealAtHome),
    medianHoursAway: median(hunger.map((r) => r.hoursAway)),
  },
  packs: {
    births: w.wildlife[7].born,
    litters: w.packs.litters,
    patrols: last.patrols,
    marks: w.ranges.marks,
    turns: last.turns,
    kills: last.wolfKills,
  },
  wildlife: animalKeys.map((key, i) => ({
    name: species[i].name,
    initial: annual[0][key],
    births: w.wildlife[i].born,
    killedByPeople: w.wildlife[i].hunted,
    killedByWolves: w.packs.kills[i],
    otherLosses: w.wildlife[i].lost - w.packs.kills[i],
    firstAbsent: firstZero(annual, key),
    final: last[key],
  })),
  islands,
  comparison,
}
for (const s of findings.wildlife) {
  assert.ok(s.otherLosses >= 0)
  assert.equal(s.initial + s.births, s.final + s.killedByPeople + s.killedByWolves + s.otherLosses)
}
const humanKeys =
  'people occupied births deaths generation mutations gathering hunting fishing mixed techniques signals lessons plantKcal meatKcal fishKcal spent stock hungryDays campDays patrols turns'.split(
    ' ',
  )
const data = {
  ...findings,
  humanKeys,
  humans: annual.slice(0, 201).map((r) => humanKeys.map((k) => r[k])),
  animals: annual.map((r) => animalKeys.map((k) => r[k])),
  camps,
}
const template = readFileSync(new URL('./calorie-report.html', import.meta.url), 'utf8')
assert.ok(template.includes('/*DATA*/null'))
mkdirSync(out, { recursive: true })
put('controls.ndjson', controlsRaw)
put('annual.csv', annualRaw)
if (!preview) put('year5000.json', checkpoint)
put('camps.csv', campRaw)
put('islands.csv', islandRaw.join('\n'))
put('hunger.csv', hungerRaw)
put('summary.json', JSON.stringify(findings, null, 2))
put(
  'index.html',
  template.replace('/*DATA*/null', () => JSON.stringify(data).replaceAll('<', '\\u003c')).trimEnd(),
)
console.log(
  years,
  'years verified.',
  islands.length,
  'islands.',
  controls.length,
  'annual control observations.',
)
