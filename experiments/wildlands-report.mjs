import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const folder = 'docs/wildlands'
const input = process.argv[2]
const read = (file) => readFileSync(file, 'utf8')
const lines = (file) =>
  read(file)
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l))
const seeds = [731, 331, 6908, 19, 41, 83, 157, 307, 601]
const extra = Array.from({ length: 9 }, (_, i) => 91001 + i)
const ablations = ['fixedTerritory', 'stablePacks', 'fixedDiet', 'siteFaithful']
const runs = [
  ['control', 'herds', seeds, 5],
  ['main', 'wildlands', seeds, 10],
  ['wild', 'wildlandsWild', seeds, 25],
  ...ablations.map((mode) => ['variants', mode, seeds, 3]),
  ['validation', 'wildlands', extra, 5],
]
const file = join(folder, 'census.ndjson')
const rows = input ? [] : lines(file)
const earlier = lines('docs/herds/census.ndjson').concat(lines('docs/herds/validation.ndjson'))
const prior = earlier.filter((r) => r.mode === 'herds' || r.mode === 'herdsWild')
const sum = (list, f) => list.reduce((s, v) => s + f(v), 0)
const median = (list, f) => list.map(f).sort((a, b) => a - b)[Math.floor(list.length / 2)]
for (const [dir, mode, keys, limit] of runs)
  for (const seed of keys) {
    const n = seed === 731 && mode === 'wildlands' ? 25 : limit
    const series = input
      ? lines(join(input, dir, mode + '-' + seed + '.ndjson'))
      : rows.filter((r) => r.mode === mode && r.seed === seed)
    assert.equal(series.length, n)
    let extinct = false
    for (const [i, r] of series.entries()) {
      assert.deepEqual([r.seed, r.mode, r.y], [seed, mode, i + 1])
      const old = prior.find(
        (p) =>
          p.seed === seed &&
          p.y === r.y &&
          p.mode === (mode === 'wildlandsWild' ? 'herdsWild' : 'herds'),
      )
      assert.equal(old.weather, r.weather)
      if (mode === 'herds')
        for (const [current, key] of Object.entries({
          pop: 'pop',
          wolves: 'wolves',
          prey: 'prey',
          deer: 'deer',
          boar: 'boar',
          hunger: 'hunger',
          pups: 'pups',
          yearlings: 'yearlings',
          last: 'lastWolfDay',
          starved: 'starved',
          kg: 'kg',
          attempts: 'wolfAttempts',
          kills: 'wolfKills',
        }))
          assert.equal(r[current], old[key], key + ' changed in control')
      if (extinct) assert.equal(r.wolves, 0)
      extinct = r.wolves === 0
      assert.equal(r.prey, r.deer + r.boar)
      assert.ok(
        r.pairs * 2 <= r.wolves &&
          r.lastPair <= r.last &&
          r.last <= 365 * r.y &&
          r.daysWithPair <= r.lastPair,
      )
      assert.equal(
        r.kg,
        sum(r.diet.flat(), (x) => x),
      )
      assert.ok(r.closeHours <= r.pairHours && r.kills <= r.attempts)
      if (mode === 'herds') continue
      const e = r.events
      assert.ok(e.rejoined <= e.scouts)
      for (const k of [0, 1]) {
        assert.ok(e.relocated[k] + e.failed[k] <= e.departed[k])
        assert.ok(e.recruited[k] <= e.returned[k] && e.returned[k] <= e.vacant[k])
      }
      if (mode === 'stablePacks') assert.equal(e.scouts + e.mergers, 0)
      if (mode === 'siteFaithful') assert.equal(e.departed[0] + e.departed[1], 0)
      if (mode === 'fixedTerritory') assert.equal(r.packDays, 0)
      if (r.packDays) assert.ok(r.maxArea <= 310 && r.areaSum / r.packDays >= 116)
    }
    if (input) rows.push(...series)
  }
assert.equal(rows.length, 528)
const island = JSON.parse(read(join(folder, 'island.json')))
const single = rows.filter((r) => r.mode === 'wildlands' && r.seed === 731)
assert.equal(island.frames.length, 61)
for (let i = 1; i <= 5; i++) {
  const frame = island.frames[12 * i],
    r = single[i - 1]
  assert.deepEqual(
    [frame.time, frame.deer.length, frame.boar.length, frame.wolves.length, frame.pairs],
    [i * 8760 + 8, r.deer, r.boar, r.wolves, r.pairs],
  )
}
const save = JSON.parse(read(join(folder, 'year25.json')))
assert.equal(save.time, 25 * 8760 + 8)
assert.equal(save.links.mode, 'wildlands')
assert.equal(save.origin, 731)
assert.deepEqual(save.dynamics.events, single.at(-1).events)
assert.equal(save.people.filter((p) => !p.died).length, single.at(-1).pop)
for (const [k, key] of [
  [0, 'deer'],
  [1, 'boar'],
  [7, 'wolves'],
])
  assert.equal(save.animals.filter((a) => a.amount && a.kind === k).length, single.at(-1)[key])
if (input) writeFileSync(file, rows.map((r) => JSON.stringify(r) + '\n').join(''))

function metrics(list) {
  assert.equal(list.length, 9)
  const med = (k) => median(list, (r) => r[k])
  const total = (k) => sum(list, (r) => r[k])
  const rich = list[0].diet != null
  const m = {
    pop: med('pop'),
    hunger: med('hunger'),
    deer: med('deer'),
    boar: med('boar'),
    prey: med('prey'),
    wolves: list.filter((r) => r.wolves > 0).length,
    pairs: rich ? list.filter((r) => r.pairs > 0).length : null,
    last: med(rich ? 'last' : 'lastWolfDay'),
    lastPair: rich ? med('lastPair') : null,
    pups: total('pups'),
    yearlings: total('yearlings'),
    starved: total('starved'),
  }
  if (!rich) return m
  m.diet = [0, 1].map((i) =>
    [0, 1, 2, -1].map((k) =>
      sum(list, (r) => (k === -1 ? sum(r.diet[i].slice(3), (x) => x) : r.diet[i][k])),
    ),
  )
  m.area = total('packDays') ? total('areaSum') / total('packDays') : null
  m.km = (24 * total('wolfKm')) / total('walkHours')
  m.success = total('kills') / total('attempts')
  m.association = total('pairHours') ? total('closeHours') / total('pairHours') : null
  m.newPacks = total('newPacks')
  if (list[0].events) {
    for (const k of Object.keys(list[0].events)) {
      m[k] = Array.isArray(list[0].events[k])
        ? [0, 1].map((i) => sum(list, (r) => r.events[k][i]))
        : sum(list, (r) => r.events[k])
    }
  }
  return m
}
const aggregate = (mode, keys, y) =>
  metrics(rows.filter((r) => keys.includes(r.seed) && r.mode === mode && r.y === y))
const data = {
  island,
  series: {},
  controls: {},
  single: single.map(({ y, pop, deer, boar, wolves, hunger }) => ({
    y,
    pop,
    deer,
    boar,
    wolves,
    hunger,
  })),
}
for (const [group, keys, years, mode] of [
  ['camps', seeds, 10, 'wildlands'],
  ['empty', seeds, 25, 'wildlandsWild'],
  ['extra', extra, 5, 'wildlands'],
]) {
  data.series[group] = Array.from({ length: years }, (_, i) => {
    const previous =
      group === 'camps' && i < 5
        ? aggregate('herds', seeds, i + 1)
        : metrics(
            prior.filter(
              (r) =>
                keys.includes(r.seed) &&
                r.y === i + 1 &&
                r.mode === (group === 'empty' ? 'herdsWild' : 'herds'),
            ),
          )
    return { old: previous, now: aggregate(mode, keys, i + 1) }
  })
}
for (const mode of ['wildlands', ...ablations]) data.controls[mode] = aggregate(mode, seeds, 3)
const html = read('experiments/wildlands-page.html').replace(/\/\*DATA\*\/\s*null/, () =>
  JSON.stringify(data).replaceAll('<', '\\u003c'),
)
assert.ok(html.includes('"controls":{'))
writeFileSync(join(folder, 'index.html'), html)
console.log('Verified', rows.length, 'annual observations and', island.frames.length, 'map frames')
for (const [group, series] of Object.entries(data.series))
  for (const y of [1, 2, 3, 5, 10, 25])
    if (series[y - 1]) {
      const { old, now } = series[y - 1]
      console.log(group, y, old.pop, now.pop, old.prey, now.prey, old.wolves, now.wolves, now.pairs)
    }
