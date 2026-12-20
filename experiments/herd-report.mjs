import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const path = 'docs/herds'
const read = (file) => readFileSync(file, 'utf8')
const lines = (file) =>
  read(file)
    .trim()
    .split('\n')
    .map((s) => JSON.parse(s))
const old = lines('docs/access/census.ndjson')
const seeds = [731, 331, 6908, 19, 41, 83, 157, 307, 601]
const designs = {
  spatial: [9, 2],
  herds: [9, 10],
  herdsWild: [9, 25],
  solo: [3, 3],
  fixedRange: [3, 3],
  openLand: [3, 3],
  neutral: [3, 3],
}
const input = process.argv[2]
const census = join(path, 'census.ndjson')
const rows = input ? [] : lines(census)
let count = 0
for (const [mode, [n, limit]] of Object.entries(designs))
  for (const seed of seeds.slice(0, n)) {
    const years = mode === 'herds' && seed === 731 ? 25 : limit
    const series = input
      ? lines(join(input, mode + '-' + seed + '.ndjson'))
      : rows.filter((r) => r.seed === seed && r.mode === mode)
    assert.equal(series.length, years, mode + ' ' + seed)
    count += years
    let extinct = false
    for (const [i, r] of series.entries()) {
      const { herds: h, winter: w } = r
      assert.deepEqual([r.seed, r.mode, r.y], [seed, mode, i + 1])
      const baseline = old.find((b) => b.mode === 'spatial' && b.y === r.y && b.seed === seed)
      if (baseline) assert.equal(r.weather, baseline.weather)
      const weather = old.find((b) => b.mode === 'spatial' && b.seed === seed && b.y === 1).weather
      // Each year consumes exactly 365 daily rain draws and one harvest draw.
      let check = weather
      for (let j = 0; j < i * 366; j++) check = (Math.imul(check, 1664525) + 1013904223) >>> 0
      assert.equal(r.weather, check)
      if (mode === 'spatial')
        for (const [key, value] of Object.entries(baseline)) assert.deepEqual(r[key], value)
      assert.equal(r.pop, (mode === 'herdsWild' ? 0 : 72) + r.births - r.deaths)
      assert.equal(r.prey, r.deer + r.boar)
      // wolfUngulates also counts moose and ibex. Only deer and boar belong here.
      const focalKills = 609 + r.deerBorn + r.boarBorn - r.otherLoss - r.large - r.prey
      assert.ok(focalKills >= 0 && focalKills <= r.wolfUngulates)
      if (h)
        assert.equal(
          h.age.reduce((s, b) => s + b.kills, 0),
          focalKills,
        )
      assert.equal(w.start + w.births - w.losses - w.hunted, w.end)
      assert.ok(w.losses >= w.kills)
      if (extinct) assert.equal(r.wolves, 0)
      extinct = !r.wolves
      if (h) {
        const sum = (arr, key) => arr.reduce((s, a) => s + a[key], 0)
        for (const field of ['attacks', 'kills'])
          assert.equal(sum(h.sites, field), sum(h.age, field))
        for (const bin of h.age) assert.ok(bin.seen >= bin.attacks && bin.attacks >= bin.kills)
        assert.ok(h.revisits <= h.returns && h.revisits <= h.arrivals)
        assert.ok(h.shared <= h.alarms && h.alarms <= h.checks)
        if (mode === 'solo') assert.equal(h.shared, 0)
        if (mode === 'fixedRange') assert.equal(h.returns, 0)
        if (mode === 'openLand') assert.equal(h.sites[0].attacks + h.sites[2].attacks, 0)
      }
    }
    if (input) rows.push(...series)
  }
assert.equal(rows.length, count)
const save = JSON.parse(read(join(path, 'year25.json')))
const last = rows.find((r) => r.mode === 'herds' && r.y === 25)
assert.equal(save.time, 25 * 8760 + 8)
assert.equal(save.origin, last.seed)
assert.deepEqual(save.herds, last.herds)
assert.equal(save.animals.filter((a) => a.amount && a.kind < 2).length, last.prey)
assert.equal(save.people.filter((p) => !p.died).length, last.pop)
if (input) writeFileSync(census, rows.map((r) => JSON.stringify(r) + '\n').join(''))
const previous = old.filter(
  (r) => (r.mode === 'spatial' && r.y <= 10) || (r.mode === 'spatialWild' && r.y <= 5),
)
assert.equal(previous.length, 135)
const median = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)]
const summary = (data, mode, y, n = 9) => {
  const samples = data.filter(
    (r) => r.mode === mode && r.y === y && seeds.slice(0, n).includes(r.seed),
  )
  assert.equal(samples.length, n)
  const med = (k) => median(samples.map((r) => r[k]))
  const sum = (f) => samples.reduce((s, r) => s + f(r), 0)
  const group = (i) => sum((r) => r.herds.groups[i].animals) / sum((r) => r.herds.groups[i].groups)
  const add = (values) =>
    Object.fromEntries(Object.keys(values[0]).map((k) => [k, values.reduce((s, v) => s + v[k], 0)]))
  return {
    pop: med('pop'),
    prey: med('prey'),
    wolves: samples.filter((r) => r.wolves).length,
    hunger: med('hunger'),
    wolfDay: med('lastWolfDay'),
    pups: sum((r) => r.pups),
    yearlings: sum((r) => r.yearlings),
    starved: sum((r) => r.starved),
    attempts: sum((r) => r.wolfAttempts),
    kills: sum((r) => r.wolfKills),
    ...(samples[0].winter
      ? { winter: add(samples.map((r) => r.winter)), deer: med('deer'), boar: med('boar') }
      : {}),
    ...(samples[0].herds
      ? {
          groups: [0, 1, 2, 3].map(group),
          age: samples[0].herds.age.map((_, i) => add(samples.map((r) => r.herds.age[i]))),
          sites: samples[0].herds.sites.map((_, i) => add(samples.map((r) => r.herds.sites[i]))),
          shared: sum((r) => r.herds.shared),
          alarms: sum((r) => r.herds.alarms),
          returns: sum((r) => r.herds.returns),
          revisits: sum((r) => r.herds.revisits),
          spring: sum((r) => r.herds.springDays) / sum((r) => r.herds.departures),
        }
      : {}),
  }
}
const windows = lines(join(path, 'windows.ndjson'))
assert.equal(windows.length, 18)
const data = { windows: {}, validation: {} }
const extra = lines(join(path, 'validation.ndjson'))
assert.equal(extra.length, 90)
for (const mode of ['spatial', 'herds']) {
  const sample = []
  for (let seed = 91001; seed <= 91009; seed++) {
    const series = extra.filter((r) => r.seed === seed && r.mode === mode)
    assert.equal(series.length, 5)
    for (const [i, r] of series.entries()) {
      assert.equal(r.y, i + 1)
      assert.equal(r.pop, 72 + r.births - r.deaths)
      assert.equal(r.prey, r.deer + r.boar)
      assert.equal(
        r.weather,
        extra.find((v) => v.seed === seed && v.y === r.y && v.mode !== mode).weather,
      )
    }
    sample.push(series.at(-1))
  }
  data.validation[mode] = {
    prey: median(sample.map((r) => r.prey)),
    pop: median(sample.map((r) => r.pop)),
    wolves: sample.filter((r) => r.wolves).length,
  }
}
for (const mode of ['herds', 'herdsWild']) {
  const runs = seeds.map((seed) => {
    const matches = windows.filter((v) => v.mode === mode && v.seed === seed)
    assert.equal(matches.length, 1)
    const v = matches[0]
    const final = rows.find((r) => r.mode === mode && r.seed === seed && r.y === 5)
    assert.equal(final.wolves, 0)
    assert.equal(final.lastWolfDay, Math.ceil((v.hours - 1) / 24))
    assert.equal(final.pups, v.births)
    assert.equal(final.yearlings, v.loss.yearlings)
    assert.equal(final.starved, v.loss.starved)
    assert.equal(8 + v.births, v.loss.starved + v.loss.orphaned + v.loss.early + v.loss.age)
    return v
  })
  const pair = (f, fmt = String) =>
    ['first', 'last'].map((t) => {
      const values = runs.map((r) => f(r[t])).filter(Number.isFinite)
      assert.equal(values.length, 9)
      return fmt(median(values))
    })
  const pct = (x) => (100 * x).toFixed(1) + '%'
  data.windows[mode] = {
    stock: pair(
      (v) => v.stock / 720,
      (v) => v.toFixed(1),
    ),
    near: pair((v) => v.near / v.adult, pct),
    intake: pair((v) => v.eaten / v.spent, pct),
    kills: pair((v) => v.kills),
  }
}
for (const [mode, n] of Object.entries({ herds: 10, spatial: 10, herdsWild: 25, spatialWild: 5 })) {
  data[mode] = Array.from({ length: n }, (_, i) =>
    summary(
      mode === 'spatialWild' || (mode === 'spatial' && i >= 2) ? previous : rows,
      mode,
      i + 1,
    ),
  )
}
data.controls = ['herds', 'solo', 'fixedRange', 'openLand', 'neutral'].map((m) =>
  summary(rows, m, 3, 3),
)
data.single = rows
  .filter((r) => r.mode === 'herds' && r.seed === 731)
  .map(({ y, pop, deer, boar, wolves, hunger }) => ({ y, pop, deer, boar, wolves, hunger }))
const html = read('experiments/herd-page.html').replace(/\/\*DATA\*\/\s*null/, () =>
  JSON.stringify(data),
)
assert.ok(html.includes('"controls":['))
writeFileSync(join(path, 'index.html'), html)
console.log(count, 'annual records verified')
for (const mode of ['herds', 'herdsWild'])
  for (const y of [1, 2, 3, 5, 10, 25]) {
    const r = data[mode][y - 1]
    if (r) console.log(mode, y, r.pop, r.prey, r.wolves, r.hunger, r.wolfDay)
  }
