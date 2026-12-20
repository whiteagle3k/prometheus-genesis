import { readFileSync as read, writeFileSync as write, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { join } from 'node:path'

const input = process.argv[2]
const out = 'docs/field-data'
const saved = input
  ? null
  : read(out + '/observations.ndjson', 'utf8')
      .trim()
      .split('\n')
      .map(JSON.parse)
const seeds = [731, 331, 6908, 19, 41, 83, 157, 307, 601]
const pilots = [29, 113, 913]
const horizons = [1, 5, 10, 25, 50, 100, 200, 500]
const modes = [
  'combined',
  'reference',
  'forest',
  'meals',
  'packs',
  'sparse',
  'low',
  'high',
  'empty',
  'selection',
  'pilot',
]
const annual = new Map()
for (const file of ['annual', 'islands']) {
  const [header, ...lines] = read('docs/calories/' + file + '.csv', 'utf8')
    .trim()
    .split('\n')
  const names = header.split(',')
  for (const line of lines) {
    const values = line.split(',').map(Number)
    const r = Object.fromEntries(names.map((k, i) => [k, values[i]]))
    annual.set([r.seed ?? 731, r.year].join(), r)
  }
}
const sum = (a) => a.reduce((n, x) => n + x, 0)
const median = (a) => {
  const b = a.slice().sort((x, y) => x - y)
  return (b[Math.floor(b.length / 2)] + b[Math.floor((b.length - 1) / 2)]) / 2
}
const div = (a, b) => (b ? +(a / b).toFixed(5) : null)
const kg = ['combined', 'pilot', 'low', 'high', 'sparse', 'packs', 'empty', 'selection']
function summarize(rows) {
  const total = (k) => sum(rows.map((r) => r[k]))
  const array = (k) => rows[0][k].map((_, i) => sum(rows.map((r) => r[k][i])))
  const delivered = array('delivered'),
    eaten = array('eaten'),
    work = array('work'),
    kills = array('wolfHunts')
  const wolfDays = total('wolfHours') / 24
  const adultHours = array('adultHours'),
    adultMass = array('adultMass'),
    adultEnergy = array('adultEnergy')
  const adults = adultHours.map((h, i) => {
    if (!h) return null
    const mass = adultMass[i] / h
    return {
      mass: div(adultMass[i], h),
      kcal: div(adultEnergy[i] * 24, h),
      scaled: (i ? 1877 : 2649) * (mass / (i ? 43.4 : 50.9)) ** 0.75,
    }
  })
  const census = (fn) => {
    const a = rows.map(fn)
    return {
      median: median(a),
      min: Math.min(...a),
      max: Math.max(...a),
      present: a.filter(Boolean).length,
    }
  }
  return {
    n: rows.length,
    people: census((r) => r.pop),
    wolves: census((r) => r.animals[7]),
    deer: census((r) => r.animals[0]),
    boar: census((r) => r.animals[1]),
    camps: census((r) => r.camps),
    births: total('births'),
    deaths: total('deaths'),
    hunger: total('hunger'),
    clash: total('clash'),
    hungryPct: div(100 * total('severe'), total('days')),
    delivered,
    eaten,
    work,
    waste: total('lost'),
    meatPct: div(100 * delivered[1], sum(delivered)),
    eatenPct: eaten.map((v) => div(v * 100, sum(eaten))),
    returns: work.map((h, i) => div(delivered[i], h)),
    adults,
    wolfDays,
    kgPerDay: kg.includes(rows[0].profile) ? div(total('meat'), wolfDays) : null,
    ungulatesPerDay: div(sum([0, 1, 3, 4, 5].map((i) => kills[i])), wolfDays),
    kills,
    deerAmongPair: div(100 * kills[0], kills[0] + kills[1]),
    mast: total('mast'),
    offered: array('offered'),
    grown: array('grown'),
  }
}
const summary = { seeds, pilots, horizons, profiles: {}, islands: {} }
const all = []
const weather = new Map()
for (const mode of modes) {
  const groups = {}
  for (const seed of mode === 'pilot' ? pilots : seeds) {
    const last =
      mode === 'pilot'
        ? 10
        : mode === 'combined' && seed === 731
          ? 500
          : mode === 'combined' || mode === 'empty'
            ? 200
            : 25
    const rows = saved
      ? saved.filter((r) => r.seed === seed && r.profile === mode)
      : read(join(input, 'field-' + mode + '-' + seed + '.ndjson'), 'utf8')
          .trim()
          .split('\n')
          .map(JSON.parse)
    assert.equal(rows.length, last, mode + ' ' + seed)
    for (const [i, r] of rows.entries()) {
      assert.deepEqual([r.profile, r.seed, r.year], [mode, seed, i + 1])
      const key = [seed, i + 1].join()
      if (mode === 'combined') weather.set(key, r.weather)
      else if (mode !== 'pilot') assert.equal(r.weather, weather.get(key))
      for (const [k, v] of Object.entries(r)) {
        if (k === 'profile') continue
        for (const n of [v].flat()) assert.ok(Number.isSafeInteger(n) && n >= 0, k)
      }
      assert.equal(r.pop, (mode === 'empty' ? 0 : 72) + r.births - r.deaths)
      assert.ok(r.severe <= r.days && r.mast <= r.year && r.grown.every((v, j) => v <= r.offered[j]))
      if (i)
        for (const k of [
          'births',
          'deaths',
          'hunger',
          'clash',
          'wolfHours',
          'meat',
          'work',
          'adultEnergy',
          'eaten',
          'delivered',
          'wolfHunts',
          'grown',
          'offered',
          'mast',
          'severe',
          'days',
        ]) {
          const prev = [rows[i - 1][k]].flat()
          assert.ok(
            [r[k]].flat().every((n, j) => n >= prev[j]),
            k,
          )
        }
      if (mode === 'reference') {
        const a = annual.get(key)
        assert.deepEqual(
          [
            r.pop,
            r.births,
            r.deaths,
            r.camps,
            r.stored,
            r.lost,
            r.severe,
            r.days,
            ...r.eaten,
            r.animals[0],
            r.animals[1],
            r.animals[7],
            sum(r.wolfHunts),
          ],
          [
            a.people,
            a.births,
            a.deaths,
            a.occupied,
            a.stock,
            a.waste,
            a.hungryDays,
            a.campDays,
            a.plantKcal,
            a.meatKcal,
            a.fishKcal,
            a.deer,
            a.boar,
            a.wolf,
            a.wolfKills,
          ],
          key,
        )
      }
      if (horizons.includes(r.year)) (groups[r.year] ??= []).push(r)
      all.push(JSON.stringify(r))
    }
    if (mode === 'combined' || mode === 'empty') {
      const item = (summary.islands[seed] ??= {})
      const zero = (fn) => rows.find((r) => !fn(r))?.year ?? null
      if (mode === 'empty') item.emptyWolfZero = zero((r) => r.animals[7])
      else {
        item.peopleZero = zero((r) => r.pop)
        item.wolfZero = zero((r) => r.animals[7])
        item.annual = rows.map((r) => {
          const a = annual.get([seed, r.year].join())
          return [
            r.pop,
            r.animals[7],
            r.animals[0],
            r.animals[1],
            r.camps,
            r.innovations,
            r.hunger,
            r.clash,
            a.people,
            a.wolf,
          ]
        })
      }
    }
  }
  summary.profiles[mode] = Object.fromEntries(
    Object.entries(groups).map(([year, rows]) => [year, summarize(rows)]),
  )
}
summary.rows = all.length
mkdirSync(out, { recursive: true })
if (saved) assert.equal(saved.length, all.length)
else write(out + '/observations.ndjson', all.join('\n') + '\n')
write(out + '/summary.json', JSON.stringify(summary, null, 2) + '\n')
const template = read('experiments/field-report.html', 'utf8')
assert.ok(template.includes('/*DATA*/ null'))
write(
  out + '/index.html',
  template.replace('/*DATA*/ null', () => JSON.stringify(summary)),
)
console.log(all.length, 'annual observations verified')
