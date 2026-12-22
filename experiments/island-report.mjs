// Run from the repository root. Read 48 complete histories + the food follow-up,
// or re-validate the published CSVs and regenerate their derivatives in memory.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {annualSeeds,studySeeds as seeds,studyVariants} from '../src/annualPersistence.js'
import {mouseKcal} from '../src/woodMice.js'

const [input, dest='docs/island-trials']=process.argv.slice(2)
if(!input) throw Error('Supply the directory containing the JSONL runs, or --check')
const check=input==='--check', arms=['combined',...studyVariants]
const foodArms=['combined','neither','calendar','rates','closed']
const file=name=>join(dest,name)
const read=path=>readFileSync(path,'utf8')
function jsonl(path){
  const text=read(join(input,path+'.jsonl'))
  assert.ok(text.endsWith('\n'),path)
  return text.trimEnd().split('\n').map(l=>JSON.parse(l))
}
// These tables contain only simple identifiers and numeric fields.
function table(path) {
  const [header,...lines]=read(path).trimEnd().split('\n')
  const keys=header.split(',')
  return lines.map(line=>{
    const row={},parts=line.split(',')
    assert.equal(parts.length,keys.length)
    for(const [i,key] of keys.entries())if(parts[i]!=='')
      row[key]=i===0?parts[i]:Number(parts[i])
    return row
  })
}
function csv(rows,keys=Object.keys(rows[0])){
  return keys.join(',')+'\n'+rows.map(r=>keys.map(k=>r[k]??'').join(',')+'\n').join('')
}
function save(name,text) {
  if(check)assert.ok(read(file(name))===text,'Outdated '+name)
  else writeFileSync(file(name),text)
}
const rows=check?table(file('annual.csv')):seeds.flatMap(seed=>
  arms.flatMap(arm=>jsonl(arm+'/'+seed)))
const food=check?table(file('food.csv')):foodArms.flatMap(arm=>jsonl('food/'+arm))
const original=table('docs/annual-persistence/annual.csv').filter(r=>r.variant==='combined')
assert.equal(rows.length,201*seeds.length*arms.length)
assert.equal(food.length,3*seeds.length*foodArms.length)
const base=Object.keys(original[0]), full=Object.keys(rows[201])
assert.ok(full.includes('mouseEnergy') && full.includes('youngWolfKg') && full.includes('spillKcal'))
const matches=(a,b,fields)=>{for(const k of fields)assert.equal(a[k],b[k],[a.seed,a.variant,a.year,k].join('/'))}
function numeric(r){
  for(const [k,v] of Object.entries(r))
    if(k!=='variant'&&k!=='arm')assert.ok(Number.isFinite(v) && v>=0,k+' '+v)
}
let offset=0
const histories=new Map(),paired=[]
for(const seed of seeds){
  const data={}
  histories.set(seed,data)
  for(const arm of arms){
    const series=data[arm]=rows.slice(offset,offset+=201)
    const start=series[0]
    matches(start,{people:72,wolves:8,camps:6,deer:294,boar:315,hare:56},['people','wolves','camps','deer','boar','hare'])
    for(const [year,r] of series.entries()){
      numeric(r)
      assert.deepEqual(Object.keys(r),arm==='combined'?base:full)
      assert.equal(r.seed,seed)
      assert.equal(r.variant,arm)
      assert.equal(r.year,year)
      assert.equal(r.hour,8760*year)
      assert.equal(r.climate,data.combined[year].climate)
      assert.equal(r.people,72+r.births+(r.arrivals??0)-r.deaths)
      assert.equal(r.wolves,8+r.pups-r.starved-r.early-r.orphaned-r.aged)
      assert.equal(r.moves,r.spring+r.summer+r.autumn+r.winter)
      if(!r.wolves)assert.ok(r.wolfEnd>0 && r.wolfEnd<=r.hour)
      else assert.equal(r.wolfEnd,0)
      if(!r.people)assert.ok(r.humanEnd>0 && r.humanEnd<=r.hour)
      else assert.equal(r.humanEnd,0)
      if(year) {
        const previous=series[year-1]
        for(const k of ['wolfEnd','humanEnd'])if(previous[k])assert.equal(r[k],previous[k])
        for(const k of ['hunger','births','deaths','moves','wolfKills','hunts','miceCaught','pupMice','pupHares','arrivals'])
          if(k in r)assert.ok(r[k]>=previous[k])
      }
      if(arm==='combined'){
        if(annualSeeds.includes(seed))assert.deepEqual(r,original.find(a=>a.seed===seed&&a.year===year))
        continue
      }
      assert.equal(r.mouseStock,start.mouseStock+r.miceBorn-r.miceLost-r.miceCaught)
      assert.equal(r.mouseEnergy,r.miceCaught*mouseKcal)
      assert.ok(r.mouseEnergy<=r.wolvesKcal && r.pupMice<=r.miceCaught && r.pupHares<=r.pupHareAttempts)
      assert.ok(r.humanCutKg+r.wolfScavengeKg+r.foxScavengeKg+r.humanSpoiledKg<=r.humanKillKg)
      assert.ok(r.dressingHours<=r.cutHours && r.extraTrips<=r.intercampTrips)
      assert.equal(r.contactWindows,arm==='open'?Math.floor(year/10):0)
      assert.ok(r.arrivals<=r.contactWindows && r.newcomerBirths<=r.births)
      if(arm==='noMice')assert.equal(r.mouseStock+r.miceBorn+r.mouseAttempts,0)
      if(arm==='open' && r.arrivals===0)matches(r,data.closed[year],full.filter(k=>k!=='variant'&&k!=='contactWindows'))
    }
  }
  for(const [left,right] of [['closed','combined'],['open','closed'],['closed','noMice']]){
    for(const year of [1,2,3,5,10,25,50,100,150,200]){
      const a=data[left][year],b=data[right][year]
      const delta={left, right, seed, year}
      for(const field of ['people','camps','possiblePairs','births','deaths','hunger','hunts','moves','wolves',
        'pairDays','pups','yearlings','starved','wolfDays','deer','boar','hare','personHours'])
        delta[field]=a[field]-b[field]
      delta.hoursWithWolves=(a.wolfEnd||a.hour)-(b.wolfEnd||b.hour)
      delta.hoursWithPeople=(a.humanEnd||a.hour)-(b.humanEnd||b.hour)
      paired.push(delta)
    }
  }
}
let count=0
for(const arm of foodArms)for(const seed of seeds)for(const year of [1,2,3]){
  const r=food[count++]
  numeric(r)
  assert.deepEqual([r.arm,r.seed,r.year],[arm,seed,year])
  const h=histories.get(seed)
  assert.equal(r.climate,h.combined[year].climate)
  if(h[arm])matches(h[arm][year],r,Object.keys(r).filter(k=>k in h[arm][year]))
  for(const name of ['deer','boar'])
    assert.equal(r[name],h.combined[0][name]+r[name+'Born']-r[name+'Hunted']-r[name+'Wolves']-r[name+'Other'])
}
// Store columns once in the offline plot. Keep the full precision in the CSV.
const columns='variant seed year people camps possiblePairs births deaths hunger moves hunts plants meat fish wolves adultPairs wolfEnd pairDays litters pups yearlings starved mouseStock miceCaught pupMouseAttempts pupMice hare pupHareAttempts pupHares deer boar intercampTrips extraTrips crossBirths contactWindows arrivals newcomerBirths'.split(' ')
const series={seeds,arms,columns,values:rows.map(r=>columns.map(k=>r[k]??null))}
const js='window.islandTrials = '+JSON.stringify(series)+'\n'+
  'window.islandTrials.rows = window.islandTrials.values.map(row => Object.fromEntries(window.islandTrials.columns.map((k,i)=>[k,row[i]])))\n'+
  'delete window.islandTrials.values\n'
if(!check)mkdirSync(dest,{recursive:true})
save('annual.csv',csv(rows,full))
save('food.csv',csv(food))
save('paired.csv',csv(paired))
save('series.js',js)
console.log(rows.length+' censuses, '+food.length+' follow-up censuses, '+paired.length+' paired differences. Matched '+original.length+' archived control records.')
