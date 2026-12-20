// Usage: node experiments/compare-exchange.mjs run1.jsonl run2.jsonl ... > worlds.csv
// Each input is the complete stdout of a separate survival.mjs run.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

const runs = new Map()
const fields = ['mode','supply','seed','magic','rules','days','horizon','lastYear','hours','extinction',
  'peak','lastBirth','lastHunger','lastDelivery','lastLocalPair','lastAnyPair','n10','n25','n50','n100','n200','n','births','deaths','hunger','hungryChildren',
  'clashes','personHours','attacks','interAttacks','localFatal','interFatal','raids','afterRefusal',
  'adultWomenBorn','adultDaughtersOfLocals','depth','schools','lessons','visits','settled','reunions',
  'trips','missed','requests','unavailable','refused','gifts','trades','returnedGifts','earlierHelp',
  'kinRequests','woodTraded','deliveries','sent','delivered','lost','cacheKcal']
const series = ['year','n','births','deaths','hunger','clashes','localPairs','distantPairs','raids',
  'trips','requests','refused','unavailable','gifts','trades','delivered','depth']
const key = r => [r.mode, r.seed, r.magic, r.rules].join('/')
const csv = row => row.map(x => x ?? '').join(',')
console.log(csv(fields))
for (const file of process.argv.slice(2)) {
  const rows = readFileSync(file, 'utf8').trim().split('\n').map(s => JSON.parse(s))
  const last = rows.at(-1), id = key(last), days = last.mode === 'calories' ? 48 : 365
  assert.ok(!runs.has(id) && last.supply === 'normal',id)
  assert.ok(last.n === 0 || last.year === 5000,'Partial run: ' + id)
  let lastBirth = 0, peak = 72, lastHunger, lastDelivery, lastLocalPair, lastAnyPair
  for (const [i,r] of rows.entries()) {
    assert.equal(key(r),id)
    assert.equal(r.year,i+1)
    assert.equal(Math.ceil(r.hours / (days*24)),r.year)
    assert.equal(r.n,72+r.births-r.deaths)
    if (r.n) assert.equal(r.hours,r.year*days*24)
    if (i) {
      assert.ok(rows[i-1].n > 0)
      for (const col of ['births','deaths','hunger','clashes','requests','delivered','trips'])
        if (r[col] != null) assert.ok(r[col] >= rows[i-1][col])
    }
    if (r.trips != null) {
      assert.equal(r.requests,r.refused+r.unavailable+r.gifts+r.trades)
      assert.ok(r.trips >= r.missed+r.requests)
      assert.ok(r.sent >= r.delivered+r.lost)
      if (!r.n) {
        assert.equal(r.sent,r.delivered+r.lost)
        assert.equal(r.trips,r.missed+r.requests)
      }
    }
    if (r.births > (rows[i-1]?.births ?? 0)) lastBirth = r.year
    if (r.hunger > (rows[i-1]?.hunger ?? 0)) lastHunger = r.year
    if (r.delivered > (rows[i-1]?.delivered ?? 0)) lastDelivery = r.year
    if (r.localPairs) lastLocalPair = r.year
    if (r.localPairs || r.distantPairs) lastAnyPair = r.year
    peak = Math.max(peak,r.n)
  }
  const summary = {...last,days,horizon:5000,lastYear:last.year,extinction:last.n ? null : last.year,peak,lastBirth,
    lastHunger,lastDelivery,lastLocalPair,lastAnyPair}
  for (const t of [10,25,50,100,200]) summary['n'+t] = rows[t-1]?.n ?? 0
  console.log(csv(fields.map(f => summary[f])))
  runs.set(id, rows.map(row => series.map(col => row[col] ?? null)))
}
if (process.env.EXCHANGE_SERIES) {
  const record = {series, runs:Object.fromEntries(runs)}
  writeFileSync(process.env.EXCHANGE_SERIES,'const observations = '+JSON.stringify(record)+'\n')
}
