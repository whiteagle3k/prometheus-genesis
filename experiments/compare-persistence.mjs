// node experiments/compare-persistence.mjs INPUT_DIRECTORY OUTPUT_DIRECTORY
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const [, , input, output] = process.argv
const read = (file) =>
  readFileSync(join(input, file), 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
const series = {},
  annual = [],
  worlds = [],
  cohorts = []
const tests = ['control', 'window', 'yield', 'both', 'dig', 'feeding']
const gates = ['spacing', 'condition', 'food', 'noPartner', 'noBond', 'apart', 'ready']
const total = (a, k) => a.reduce((s, r) => s + r[k], 0)
const rate = (n, d) => (d ? +(n / d).toFixed(4) : '')
function compare(group, seed, days, arms) {
  const horizon = days === 365 ? 25 : 5000
  const key = days + '/' + seed
  series[key] = {}
  let baseline
  for (const arm of arms) {
    const rows = read([seed, arm, horizon, days].join('-') + '.jsonl')
    const last = rows.at(-1)
    assert(last.alive === 0 || last.year === horizon, 'Unfinished ' + key + ' ' + arm)
    for (const [i, r] of rows.entries()) {
      assert.deepEqual(
        [r.seed, r.days, r.arm, r.horizon, r.year],
        [seed, days, arm, horizon, i + 1],
      )
      assert(r.year <= horizon && r.exposure > (rows[i - 1]?.exposure ?? 0))
      assert(r.alive >= 0 && (r.alive > 0 || r === last))
      assert(r.hours > (r.year - 1) * days * 24 && r.hours <= r.year * days * 24)
      if (r.alive) assert.equal(r.hours, r.year * days * 24)
      const { gates: counts, kcal, ...census } = r
      const [plantKcal, meatKcal, fishKcal] = kcal
      annual.push({
        ...census,
        plantKcal,
        meatKcal,
        fishKcal,
        ...Object.fromEntries(gates.map((g) => [g, counts[g] ?? 0])),
      })
    }
    const at = (y, k = 'alive') => (y > horizon ? '' : (rows[y - 1]?.[k] ?? 0))
    const extinction = last.alive ? '' : last.year
    const summary = {
      group,
      seed,
      days,
      arm,
      horizon,
      observed: last.year,
      extinction,
      n10: at(10),
      n25: at(25),
      n50: at(50),
      n100: at(100),
      n200: at(200),
      n500: at(500),
      births: last.births,
      lastBirth: last.lastBirth,
      lastPair: last.lastPair,
      hunger: last.hunger,
      childHunger: last.childHunger,
      background: last.background,
      personHours: last.exposure,
      hungerPer1000: rate(last.hunger * 1000 * days * 24, last.exposure),
      cohort: last.cohort,
      reached18: last.reached18,
      share18: rate(last.reached18, last.cohort),
    }
    if (arm === 'control') baseline = summary
    summary.deltaExtinction =
      extinction && baseline.extinction ? extinction - baseline.extinction : ''
    summary.delta25 = summary.n25 - baseline.n25
    summary.delta100 = horizon >= 100 ? summary.n100 - baseline.n100 : ''
    worlds.push(summary)
    series[key][arm] = {
      ...summary,
      points: rows.map((r) => [r.alive, r.births, r.hunger, r.women, r.paired]),
    }
    if (group === 'pilot' || (group === 'screen' && !['control', 'feeding'].includes(arm))) continue
    const people = read(
      (group === 'screen' && arm === 'control' ? seed : seed + '-' + arm) + '.cohort',
    )
    assert.equal(people.length, last.births)
    for (const [i, p] of people.entries())
      assert.deepEqual([p.seed, p.days, p.arm, p.id], [seed, days, arm, 72 + i])
    assert.equal(people.filter((p) => p.deathAge >= 18).length, last.reached18)
    for (const through of [25, 'all']) {
      const subset = people.filter((p) => through === 'all' || p.birthYear <= through)
      const women = subset.filter((p) => p.sex === 'F' && p.deathAge >= 18)
      const early = women.filter((p) => p.deathAge < 40)
      cohorts.push({
        group,
        seed,
        arm,
        through,
        born: subset.length,
        adultWomen: women.length,
        diedBefore40: early.length,
        hungerBefore40: early.filter((p) => p.cause === 'Hunger').length,
        noChildren: women.filter((p) => !p.children).length,
        children: total(women, 'children'),
        daughters: total(women, 'daughters'),
        adultDaughters: total(women, 'adultDaughters'),
        replacement: rate(total(women, 'adultDaughters'), women.length),
      })
    }
  }
}
for (const seed of [307, 731, 6648, 6908]) compare('screen', seed, 48, tests)
for (const seed of [1101, 1102, 1103, 1104]) compare('replication', seed, 48, ['control', 'both'])
compare('pilot', 6648, 365, tests.slice(0, 4))
mkdirSync(output, { recursive: true })
for (const [name, rows] of Object.entries({ annual, worlds, cohorts })) {
  const keys = Object.keys(rows[0])
  const text = [keys.join(','), ...rows.map((r) => keys.map((k) => r[k]).join(','))].join('\n')
  writeFileSync(join(output, name + '.csv'), text + '\n')
}
writeFileSync(join(output, 'series.js'), 'const histories = ' + JSON.stringify(series) + '\n')
console.log(
  worlds.length + ' runs, ' + annual.length + ' census records, ' + cohorts.length + ' cohorts',
)
