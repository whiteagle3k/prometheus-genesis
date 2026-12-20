import assert from 'node:assert/strict'
import { appendFileSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { create, tick, YEAR } from '../src/world.js'
import { hydrate } from '../src/resources.js'
import { balance } from '../src/wolves.js'
import { dayFood, energyBalance, totalKcal } from '../src/nutrition.js'

const [out, years = '5000', seed = '731', resume] = process.argv.slice(2)
assert.ok(out && Number.isInteger(+years) && +years >= 0 && Number.isInteger(+seed))
const w = resume
  ? hydrate(JSON.parse(readFileSync(resume, 'utf8')))
  : create(+seed, 12, {
      climate: true,
      demography: true,
      nutrition: true,
      specialize: true,
      innovation: true,
    })
const start = (w.time - 8) / YEAR
assert.ok(Number.isInteger(start) && w.origin === +seed && w.nutrition && start <= +years)
const csv = out + '.csv'
const header = [
  'year',
  'people',
  'births',
  'deaths',
  'generation',
  'mutations',
  'occupied',
  'founded',
  'gathering',
  'hunting',
  'fishing',
  'mixed',
  'plantKcal',
  'meatKcal',
  'fishKcal',
  'spent',
  'waste',
  'stock',
  'carried',
  'hungryDays',
  'campDays',
  'kills',
  'wolfKills',
  'patrols',
  'turns',
  'deer',
  'boar',
  'hare',
  'bison',
  'ibex',
  'moose',
  'fox',
  'wolf',
  'bear',
  'elephant',
  'techniques',
  'discoveries',
  'lessons',
  'signals',
  'rng',
]
const camps = out + '-camps.csv'
if (!resume) {
  writeFileSync(csv, header.join(',') + '\n')
  writeFileSync(
    camps,
    'year,camp,population,focus,plantKcal,meatKcal,fishKcal,expense,store,hungryDays,days\n',
  )
} else {
  for (const f of [csv, camps]) {
    const lines = readFileSync(f, 'utf8').trimEnd().split('\n')
    writeFileSync(f, lines.filter((s, i) => !i || Number(s.split(',')[0]) <= start).join('\n') + '\n')
  }
}
function record(year) {
  const live = w.people.filter((a) => !a.died)
  assert.equal(live.length, 72 + w.counts.births - w.counts.deaths)
  assert.equal(energyBalance(w), 0, 'Calorie imbalance in year ' + year)
  const animals = w.wildlife.map(() => 0)
  for (const a of w.animals) if (!a.dead) animals[a.kind]++
  assert.deepEqual(
    animals,
    w.wildlife.map((a) => a.initial + a.born - a.hunted - a.lost),
  )
  for (const origin in w.packs.meat) assert.equal(balance(w, origin), 0)
  const sum = (f) => w.tribes.reduce((n, c) => n + f(c), 0)
  const focus = [0, 0, 0, 0]
  const present = new Set()
  const pops = w.tribes.map(() => 0)
  for (const p of live) {
    pops[p.tribe]++
    for (const k in p.know) if (p.know[k]) present.add(k)
  }
  for (const c of w.tribes) {
    const d = c.diet
    assert.equal(c.food, totalKcal(d.stock) / dayFood)
    assert.ok(d.stock.every((x) => Number.isSafeInteger(x) && x >= 0))
    if (pops[c.id]) focus[d.focus < 0 ? 3 : d.focus]++
    if ((year < 10 || year % 10 === 0 || year === +years) && pops[c.id])
      appendFileSync(
        camps,
        [
          year,
          c.name,
          pops[c.id],
          d.focus,
          ...d.eaten,
          d.expense,
          totalKcal(d.stock),
          c.ledger.hungryDays,
          c.ledger.monitored,
        ].join(',') + '\n',
      )
  }
  const row = [
    year,
    live.length,
    w.counts.births,
    w.counts.deaths,
    Math.max(0, ...live.map((p) => p.generation)),
    w.people.reduce((s, p) => s + (p.mutations?.length || 0), 0),
    pops.filter(Boolean).length,
    w.tribes.length,
    ...focus,
    ...[0, 1, 2].map((i) => sum((c) => c.diet.eaten[i])),
    sum((c) => c.diet.expense),
    sum((c) => totalKcal(c.diet.waste)),
    sum((c) => totalKcal(c.diet.stock)),
    live.reduce(
      (s, p) => s + (p.provisions ? totalKcal(p.provisions) : 0) + (p.loot ? totalKcal(p.loot) : 0),
      0,
    ),
    sum((c) => c.ledger.hungryDays),
    sum((c) => c.ledger.monitored),
    w.counts.hunts,
    w.packs.kills.reduce((a, b) => a + b, 0),
    w.ranges.patrols,
    w.ranges.turns,
    ...animals,
    present.size,
    w.innovation.discoveries,
    w.innovation.lessons,
    new Set(live.flatMap((p) => Object.entries(p.words).map(([k, v]) => k + '-' + v.form))).size,
    w.seed,
  ]
  assert.equal(row.length, header.length)
  assert.ok(row.every(Number.isFinite))
  appendFileSync(csv, row.join(',') + '\n')
  if (year % 100 === 0 || year === +years) {
    writeFileSync(out + '.tmp', JSON.stringify(w))
    renameSync(out + '.tmp', out + '.json')
  }
  if (year % 10 === 0 || year === +years)
    console.log(year, live.length, animals.join('/'), Math.round(performance.now() / 1000))
}
if (!resume) record(0)
for (let year = start + 1; year <= +years; year++) {
  for (let hour = 0; hour < YEAR; hour++) tick(w)
  record(year)
}
