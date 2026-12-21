// node experiments/compare-refuge.mjs /path/to/runs/*.jsonl > docs/refuge/worlds.csv
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const series = [
  'alive',
  'camps',
  'births',
  'hunger',
  'raids',
  'deliveries',
  'depth',
  'stays',
  'jointHunts',
  'jointKills',
  'earlyMergers',
]
const columns = [
  'seed',
  'days',
  'horizon',
  'founders',
  'rules',
  'year',
  'alive',
  'n10',
  'n25',
  'n100',
  'n200',
  'camps',
  'personHours',
  'births',
  'lastBirth',
  'lastPair',
  'hunger',
  'raids',
  'depth',
  'deliveries',
  'agreements',
  'reports',
  'jointHunts',
  'jointKills',
  'stays',
  'guests',
  'returns',
  'absorbed',
  'earlyMergers',
]
const histories = {}
const key = (r) => [r.days, r.seed, r.founders, r.rules].join('/')
console.log(columns.join(','))
for (const filename of process.argv.slice(2)) {
  const rows = readFileSync(filename, 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
  const last = rows.at(-1),
    id = key(last)
  assert.ok(!histories[id] && (last.alive === 0 || last.year === last.horizon), id)
  for (const [i, r] of rows.entries()) {
    assert.equal(r.year, i + 1)
    assert.equal(key(r), id)
    assert.equal(r.horizon, last.horizon)
    assert.ok(r.alive >= 0 && r.alive <= r.founders + r.births && r.alive >= r.camps)
    assert.ok(r.lastBirth <= r.year && r.lastPair <= r.year)
    assert.ok(r.hunger <= r.founders + r.births - r.alive)
    if (i) {
      assert.ok(rows[i - 1].alive > 0 && rows[i - 1].personHours < r.personHours)
      for (const f of series.slice(2))
        if (r[f] != null) assert.ok(rows[i - 1][f] <= r[f], id + ' ' + f)
    }
    if (r.rules === 'alliance') {
      assert.ok(r.jointKills <= r.jointHunts)
      assert.ok(r.guests >= r.stays && r.stays >= r.returns + r.absorbed)
    }
  }
  histories[id] = rows.map((r) => series.map((k) => r[k] ?? null))
  for (const year of [10, 25, 100, 200])
    last['n' + year] = rows[year - 1]?.alive ?? (last.alive ? null : 0)
  console.log(columns.map((k) => last[k] ?? '').join(','))
}
for (const id of Object.keys(histories)) {
  const [days, seed, n] = id.split('/')
  for (const side of ['alliance', 'exchange']) assert.ok(histories[[days, seed, n, side].join('/')])
}
if (process.env.REFUGE_SERIES)
  writeFileSync(
    process.env.REFUGE_SERIES,
    'const observations = ' + JSON.stringify({ series, histories }) + '\n',
  )
