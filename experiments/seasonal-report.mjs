// See docs/seasonal-trials/README.md. Recheck all raw or archived
// observations before allowing any derived data to be published.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { studySeeds } from '../src/annualPersistence.js'
import { mouseKcal } from '../src/woodMice.js'

const [input, dest = 'docs/seasonal-trials'] = process.argv.slice(2)
if (!input) throw Error('Pass a directory with raw observations, or --check')
const check = input === '--check'
const arms = ['closed', 'seasonal', 'coldControl', 'seasonalCold']
const years = [1, 2, 3, 5, 10, 25, 50, 100, 150, 200]
const read = path => readFileSync(path, 'utf8')
function table(path) {
  const [header, ...lines] = read(path).trimEnd().split('\n')
  const keys = header.split(',')
  return lines.map(line => {
    const row = {}, parts = line.split(',')
    assert.equal(parts.length, keys.length)
    for (const [i, k] of keys.entries()) {
      if (parts[i] !== '') row[k] = ['variant','arm','omit'].includes(k) ? parts[i] : Number(parts[i])
    }
    return row
  })
}
function csv(rows, keys = Object.keys(rows[0])) {
  return [keys.join(','), ...rows.map(row => keys.map(k => row[k] ?? '').join(','))].join('\n') + '\n'
}
function save(name, value) {
  if (check) assert.ok(read(join(dest,name)) === value, 'Invalid or stale ' + name)
  else writeFileSync(join(dest,name), value)
}
function raw(variant, seed, length = 201) {
  const s = read(join(input,variant,seed + '.jsonl'))
  assert.ok(s.endsWith('\n'))
  const history = s.trimEnd().split('\n').map(line => JSON.parse(line))
  assert.equal(history.length, length)
  return history
}

const baseline = table('docs/island-trials/annual.csv').filter(r => r.variant === 'closed')
const lessons = check ? table(join(dest,'lessons.csv')) : studySeeds.map(seed =>
  JSON.parse(read(join(input,'lesson',seed + '.jsonl'))))
assert.equal(lessons.length,studySeeds.length)
const marchControl = read('experiments/seasonal-gathering.jsonl').trimEnd().split('\n')
  .map(line => JSON.parse(line)).filter(r => r.arm === 'closed')
const march = check ? table(join(dest,'march.csv')) : studySeeds.flatMap(seed =>
  read(join(input,'march',seed + '.jsonl')).trimEnd().split('\n').map(line=>JSON.parse(line)))
assert.equal(march.length,2*studySeeds.length)
for (const [i,seed] of studySeeds.entries()) {
  const [a,b] = march.slice(i*2,i*2+2)
  assert.deepEqual(a,marchControl[i])
  assert.deepEqual([b.arm,b.seed,b.climate,b.openingKcal,b.dormantAtStart],
    ['seasonal',seed,a.climate,a.openingKcal,a.dormantAtStart])
  for (const k of Object.keys(a)) if (k!=='arm') assert.ok(Number.isInteger(b[k]) && b[k]>=0,k)
  assert.ok(b.rootUnits>=b.rootPickups && b.rootStockLeft<=b.rootPickups)
}
const rows = check ? table(join(dest,'annual.csv')) : studySeeds.flatMap(seed => arms.flatMap(a => raw(a,seed)))
const switches = ['trips','memory','reserves','storage']
const short = check ? table(join(dest,'sensitivity.csv')) : studySeeds.flatMap(seed =>
  switches.flatMap(omit=>raw('omissions',seed+'-'+omit,6)))
assert.equal(short.length,studySeeds.length*switches.length*6)
const months = check ? table(join(dest,'months.csv')) : studySeeds.flatMap(seed =>
  arms.slice(0,2).flatMap(arm=>raw('months',seed+'-'+arm,36)))
assert.equal(months.length,studySeeds.length*72)
const losses=check ? table(join(dest,'losses.csv')) : studySeeds.flatMap(seed =>
  arms.slice(0,2).flatMap(arm=>JSON.parse(read(join(input,'where',seed+'-'+arm+'.json')))))
assert.equal(losses.length,months.reduce((s,r)=>s+r.hunger,0))
const width = 201, hours = 8760
assert.equal(baseline.length, studySeeds.length * width)
assert.equal(rows.length, baseline.length * arms.length)
const columns = Object.keys(rows[width])
assert.ok(columns.includes('taughtVisits') && columns.includes('rootUnits') && columns.includes('plantWaste'))
const diffFields = ('people camps possiblePairs births deaths hunger hunts moves wolves adultPairs wolfDays pairDays ' +
  'pups yearlings starved deer boar hare personHours plants meat fish').split(' ')
const comparisons = [
  ['seasonal', 'closed'], ['seasonalCold', 'coldControl'],
  ['coldControl', 'closed'], ['seasonalCold', 'seasonal'],
]
const paired = [], summary = {}
let offset = 0, matched = 0
for (const seed of studySeeds) {
  const history = {}
  for (const variant of arms) {
    const h = history[variant] = rows.slice(offset, offset += width)
    const control = variant === 'closed'
    const enabled = variant === 'seasonal' || variant === 'seasonalCold'
    for (let year = 0; year <= 200; year++) {
      const row = h[year]
      const key = [variant,seed,year].join('/')
      assert.deepEqual([row.variant,row.seed,row.year,row.hour], [variant,seed,year,year*hours],key)
      if (control) assert.deepEqual(row, baseline[matched++],key)
      else assert.deepEqual(Object.keys(row),columns,key)
      for (const [field,n] of Object.entries(row)) {
        if (field !== 'variant') assert.ok(Number.isFinite(n) && n >= 0,key+' '+field)
      }
      assert.equal(row.climate,history.closed[year].climate,key)
      if (!year) {
        for (const field of Object.keys(history.closed[0]))
          if (field !== 'variant') assert.equal(row[field],history.closed[0][field],key+' '+field)
      }
      assert.equal(row.arrivals,0,key)
      assert.equal(row.people,72 + row.births - row.deaths,key)
      assert.ok(row.hunger <= row.deaths,key)
      assert.equal(row.wolves,8 + row.pups - row.starved - row.orphaned - row.early - row.aged,key)
      assert.equal(row.moves,row.spring + row.summer + row.autumn + row.winter,key)
      assert.equal(row.mouseStock,h[0].mouseStock + row.miceBorn - row.miceLost - row.miceCaught,key)
      assert.equal(row.mouseEnergy,row.miceCaught * mouseKcal,key)
      assert.equal(row.humanEnd > 0,!row.people,key)
      assert.equal(row.wolfEnd > 0,!row.wolves,key)
      assert.ok(row.humanEnd <= row.hour && row.wolfEnd <= row.hour,key)
      if (!control) {
        assert.ok(row.cacheRot + row.cacheUsed <= row.cacheSaved,key)
        assert.ok(row.taughtVisits <= row.seasonalVisits && row.seasonalMisses <= row.seasonalVisits,key)
        assert.ok(row.reservesMade >= row.reservesUsed + row.reservesExpired,key)
        assert.ok(row.childLessons <= row.lessons && row.baskets <= row.starts,key)
        assert.ok(row.rootUnits >= row.rootBaskets && row.rootUnits <= row.plantUnits,key)
        assert.ok(row.workHours >= row.baskets + row.topUps,key)
        if (!enabled) assert.equal(row.workHours + row.lessons + row.reservesMade,0,key)
      }
      if (!year) continue
      const prior = h[year-1]
      for (const field of ['humanEnd','wolfEnd']) if (prior[field]) assert.equal(row[field],prior[field],key)
      for (const field of ['births','deaths','hunger','hunts','personHours','moves','plants','meat','fish','lessons'])
        if (field in prior) assert.ok(row[field] >= prior[field],key+' '+field)
    }
  }
  const lesson = lessons[studySeeds.indexOf(seed)]
  for (const [i,arm] of arms.slice(0,2).entries()) {
    let hunger=0, exposure=0, elapsed=0
    const records=losses.filter(r=>r.seed===seed && r.variant===arm)
    assert.equal(new Set(records.map(r=>r.person)).size,records.length)
    for (const r of records) {
      for (const [k,v] of Object.entries(r)) if(k!=='variant') assert.ok(Number.isSafeInteger(v) && v>=0,k)
      assert.equal(r.age,Math.floor(r.monthsOld/12))
      assert.ok(r.moving<=1 && r.withinSix<=1)
    }
    const start=(studySeeds.indexOf(seed)*2+i)*36
    for(let n=0; n<36; n++) {
      const m=months[start+n]
      const year=Math.floor(n/12)+1
      const current=records.filter(r=>r.hour>elapsed && r.hour<=m.hour)
      assert.equal(current.length,m.hunger)
      assert.equal(current.filter(r=>r.age<12).length,m.under12)
      assert.equal(current.filter(r=>r.age<3).length,m.under3)
      elapsed += 24*[31,30,31,30,31,31,30,31,30,31,31,28][n%12]
      assert.deepEqual([m.variant,m.seed,m.year,m.month,m.hour],[arm,seed,year,(n+2)%12+1,elapsed])
      for (const [k,v] of Object.entries(m)) if (k!=='variant') assert.ok(Number.isSafeInteger(v) && v>=0,k)
      assert.ok(m.under3<=m.under12 && m.under12<=m.hunger)
      hunger+=m.hunger
      exposure+=m.monthPersonHours
      assert.equal(exposure,m.personHours)
      if(n%12===11) {
        const census=history[arm][year]
        assert.equal(hunger,census.hunger)
        for(const k of ['people','births','deaths','personHours','plants','meat','fish','hunts']) assert.equal(m[k],census[k],k)
      }
    }
  }
  for (const [i,omit] of switches.entries()) {
    const start = (studySeeds.indexOf(seed)*switches.length+i)*6
    for (let year=0; year<=5; year++) {
      const {omit:off,...r} = short[start+year]
      assert.deepEqual([off,r.variant,r.seed,r.year,r.hour], [omit,'seasonal',seed,year,year*hours])
      assert.equal(r.climate,history.seasonal[year].climate)
      assert.deepEqual(Object.keys(r),columns)
      if (!year) assert.deepEqual(r,history.seasonal[0])
      for (const [k,v] of Object.entries(r)) if(k!=='variant') assert.ok(Number.isFinite(v) && v>=0,k)
      assert.equal(r.people,72+r.births-r.deaths)
      assert.equal(r.arrivals,0)
      if(omit==='trips') assert.equal(r.workHours,0)
      if(omit==='memory') assert.equal(r.learned+r.lessons+r.reservesMade,0)
      if(omit==='reserves') assert.equal(r.reservesMade,0)
    }
  }
  for (const [k,v] of Object.entries(lesson)) {
    assert.ok(Number.isSafeInteger(v) && v >= 0,k)
    if (k in history.seasonal[10]) assert.equal(v,history.seasonal[10][k],seed+' '+k)
  }
  assert.equal(lesson.childLessons,lesson.childrenEligible+lesson.diedBefore12+lesson.lostBefore12+lesson.stillYoung)
  assert.ok(lesson.sameSite<=lesson.eligible && lesson.childrenSameSite<=lesson.childrenEligible)
  for (const [left, right] of comparisons) {
    for (const year of years) {
      const a = history[left][year], b = history[right][year]
      const d = { left, right, seed, year }
      for (const field of diffFields) d[field] = a[field] - b[field]
      d.hoursWithPeople = (a.humanEnd || a.hour) - (b.humanEnd || b.hour)
      d.hoursWithWolves = (a.wolfEnd || a.hour) - (b.wolfEnd || b.hour)
      paired.push(d)
    }
  }
}

const median = values => {
  const a = values.slice().sort((x,y) => x-y)
  return (a[(a.length-1)>>1]+a[a.length>>1])/2
}
const round = n => Number(n.toFixed(2))
for (const variant of arms) {
  const yearly = summary[variant] = {}
  for (const year of years) {
    const subset = rows.filter(r => r.year === year && r.variant === variant)
    const sum = k => subset.reduce((s,r) => s+r[k],0)
    const count = k => subset.filter(r => r[k] > 0).length
    yearly[year] = {
      occupied:count('people'), withPairs:count('possiblePairs'), withWolves:count('wolves'),
      withPairsAndRecentBirths:subset.filter(r=>r.possiblePairs>0 && r.lastBirth>Math.max(0,year-10)*hours).length,
      medianPeople:median(subset.map(r=>r.people)), medianHunger:median(subset.map(r=>r.hunger)),
      medianHunts:median(subset.map(r=>r.hunts)), births:sum('births'), hunger:sum('hunger'),
      personYears:round(sum('personHours')/hours),
      hungerPer1000:round(1000*hours*sum('hunger')/sum('personHours')),
      medianInhabitedYears:round(median(subset.map(r=>r.humanEnd||r.hour))/hours),
    }
  }
}
for (const [left,right] of comparisons) {
  const delta = paired.filter(r => r.left===left && r.right===right && r.year===200)
  const out = {}
  for (const [field,unit] of [['hoursWithPeople','yearsWithPeople'],['personHours','personYears'],
    ['births','births'],['hoursWithWolves','yearsWithWolves']]) {
    const scale = field==='births' ? 1 : hours
    const values = delta.map(r => r[field]/scale)
    out[unit] = { median:round(median(values)), mean:round(values.reduce((a,b)=>a+b)/values.length),
      higher:values.filter(n=>n>0).length, same:values.filter(n=>!n).length, lower:values.filter(n=>n<0).length }
  }
  summary[left+' minus '+right] = out
}

// Compress repeating object keys in the offline plot. Keep numeric precision.
const plot = ('variant seed year people camps possiblePairs births deaths hunger personHours humanEnd wolfEnd moves hunts plants meat fish '+
  'wolves adultPairs pups yearlings pupMice pupHares deer boar hare mouseStock rootBaskets rootUnits baskets workHours '+
  'lessons childLessons reservesMade reservesUsed taughtVisits seasonalVisits seasonalMisses annualVisits cacheSaved cacheUsed cacheRot').split(' ')
for (const k of plot) assert.ok(columns.includes(k), k)
const js = 'window.seasonalTrials = '+JSON.stringify(rows.map(r => plot.map(k => r[k]??null)))+
  '.map(r => Object.fromEntries('+JSON.stringify(plot)+'.map((k,i)=>[k,r[i]])))\n'+
  'window.seasonalMonths = '+JSON.stringify(months.map(m=>{
    const here=losses.filter(r=>r.seed===m.seed && r.variant===m.variant && r.hour<=m.hour &&
      r.hour>m.hour-24*[31,28,31,30,31,30,31,31,30,31,30,31][m.month-1])
    assert.equal(here.length,m.hunger)
    const empty=here.filter(r=>!r.hearth && !r.localCache)
    return [m.variant,m.seed,m.year,m.month,m.hunger,m.under12,m.monthPersonHours,empty.length,
      empty.filter(r=>r.awayCache>0).length]
  }))+'.map(([arm,seed,year,month,hunger,child,hours,empty,away])=>({arm,seed,year,month,hunger,child,hours,empty,away}))\n'
if (!check) mkdirSync(dest,{recursive:true})
save('annual.csv', csv(rows,columns))
save('march.csv', csv(march))
save('lessons.csv', csv(lessons))
save('sensitivity.csv',csv(short))
save('months.csv',csv(months))
save('losses.csv',csv(losses))
save('paired.csv', csv(paired))
save('series.js',js)
save('summary.json',JSON.stringify(summary,null,2)+'\n')
console.log(rows.length+' censuses, '+matched+' archived controls matched, '+paired.length+' paired differences.')
