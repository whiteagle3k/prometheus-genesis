import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {studySeeds} from '../src/annualPersistence.js'

const read=name=>readFileSync(new URL('../docs/recovery/'+name,import.meta.url),'utf8')
// These numeric exports have neither quoted cells nor embedded delimiters.
function csv(name){
  const [header,...lines]=read(name+'.csv').trimEnd().split('\n')
  const keys=header.split(',')
  assert.equal(new Set(keys).size,keys.length)
  return lines.map(line=>{
    const row=line.split(',')
    assert.equal(row.length,keys.length)
    return Object.fromEntries(keys.map((k,i)=>[k,row[i]]))
  })
}
const {trial,families}=runInNewContext(read('series.js')+'({trial,families})')
const {seeds,runs,panel,cases}=trial
const annual=csv('annual')
const rows=new Map(annual.map(r=>[[r.arm,r.seed,r.year].join('/'),r]))
const get=(arm,seed,y=10)=>rows.get([arm,seed,y].join('/'))
const ends=annual.filter(r=>r.year==='10')
const total=(arm,k)=>studySeeds.reduce((s,id)=>s+Number(get(arm,id)[k]),0)

test('All five worlds on each island reproduce their displayed census and the control',()=>{
  assert.deepEqual([...seeds],studySeeds)
  assert.equal(rows.size,660)
  assert.equal(annual.length,rows.size)
  assert.equal(new Set(panel).size,panel.length)
  const prior=csv('../passage/annual').filter(r=>r.arm==='AB')
  assert.equal(prior.filter(r=>r.hash).length,36)
  for(const old of prior){
    const row=get(old.arm,old.seed,old.year)
    for(const [k,v] of Object.entries(old))if(v)assert.equal(row[k],v,k)
  }
  for(const row of annual){
    const line=runs['settled'+row.arm][row.seed][row.year]
    assert.equal(line.length,panel.length)
    panel.forEach((k,i)=>assert.equal(line[i],row[k]===''?null:Number(row[k]),k))
    assert.equal(+row.people,72+Number(row.births)-row.deaths)
    const bands='under6m months6to11 age1 age2 age3to5 age6to11 age12to14 age15to17 age18to49 age50plus'.split(' ')
    assert.equal(bands.reduce((n,k)=>n+Number(row[k]),0),+row.hunger)
    assert.equal(bands.slice(0,7).reduce((n,k)=>n+Number(row[k]),0),+row.youngHunger)
    assert.ok(+row.milkAgeDeaths<=+row.infantDeaths && +row.infantDeaths<=+row.youngHunger)
    if(row.arm==='ACrest')assert.equal(Number(row.deer_human)+Number(row.deerAttempts),0)
    if(['AC','ACrest','AD'].includes(row.arm)){
      assert.equal(+row.packedBrush,+row.brushUsed+Number(row.brushReturned)+Number(row.brushLost)+Number(row.brushHeld))
      assert.ok(+row.youngerChecks<=+row.sharedChecks && +row.sharedChecks<=+row.checks)
      assert.ok(+row.backupMilk<=+row.otherMilk && +row.otherMilk<=+row.allMilk)
    }
  }
  assert.equal(csv('nursing').length,ends.reduce((n,r)=>n+Number(r.milkAgeDeaths),0))
  assert.equal(cases.length,ends.reduce((n,r)=>n+Number(r.stockedDeaths),0))
  assert.equal(total('AC','wolfRecalls'),0)
  assert.ok(total('AD','wolfRecalls')>=total('AD','seasonRoutes') && total('AD','seasonRoutes')>0)
})

test('Paired comparisons have the intended controls and report estimates per island',()=>{
  const results=csv('paired')
  for(const [pair,a,b] of [['package','AB','AD'],['milk','AB','ACmilk'],['memory','AC','AD'],['rest','AC','ACrest']]){
    for(const y of [1,5,10])for(const k of ['people','hunger','milkAgeDeaths','deer','wolves','barriers','caught']){
      const row=results.find(r=>r.metric===k && r.pair===pair && Number(r.year)===y)
      const differences=studySeeds.map(s=>get(b,s,y)[k]-get(a,s,y)[k])
      assert.equal(+row.mean,differences.reduce((sum,n)=>sum+n,0)/12)
      assert.equal(+row.lower,differences.filter(n=>n<0).length)
      assert.equal(+row.higher,differences.filter(n=>n>0).length)
      assert.equal(+row.equal,differences.filter(n=>n===0).length)
      assert.ok(+row.low<=+row.high)
    }
  }
})

test('Each annual herd closes its ledger without imported prey',()=>{
  const pressure=csv('pressure')
  assert.equal(pressure.length,1200)
  for(const r of pressure){
    const {arm,seed,year,species}=r
    assert.equal(+r.start,+get(arm,seed,year-1)[species])
    assert.equal(+r.end,+get(arm,seed,year)[species])
    assert.equal(+r.netBeforeHuman,r.born-r.food-r.wolf-r.orphan-r.age)
    assert.equal(+r.change,r.netBeforeHuman-r.human)
    assert.equal(+r.end,+r.start+Number(r.change))
    assert.equal(+r.density,r.end/r.km2)
  }
})

test('Twenty-one days of the family replay trace the hourly payments',()=>{
  const hours=csv('families')
  for(const [id,loss,mother] of [[72,8681,53],[73,8648,51]]){
    for(const [i,branch] of ['AB','milkFromBirth'].entries()){
      const rows=hours.filter(r=>r.branch===branch && Number(r.child)===id)
      assert.equal(+rows.at(-1).hour,10841)
      assert.equal(+rows.at(-1).motherAlive,1)
      assert.equal(+rows.at(-1).childAlive,i)
      assert.ok(rows.every(r=>+r.mother===mother && +r.allDonorsCost===r.milk/.8))
      if(i===0)assert.equal(+rows.find(r=>r.childAlive==='0').hour,loss)
      for(let d=-20;d<=0;d++){
        const end=loss+d*24
        const part=rows.filter(r=>r.hour<=end && r.hour>end-24)
        assert.equal(part.length,24)
        const sum=k=>part.reduce((s,r)=>s+Number(r[k]),0)
        assert.deepEqual([...families[id][i][d+20]],[sum('milk'),sum('motherMilkReserve'),
          Number(part.at(-1).childHunger),Number(part.at(-1).motherReserve)])
      }
    }
  }
})
