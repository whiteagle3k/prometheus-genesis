import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {studySeeds} from '../src/annualPersistence.js'

const read=name=>readFileSync(new URL('../docs/passage/'+name,import.meta.url),'utf8')
function records(name){
  const [header,...lines]=read(name+'.csv').trimEnd().split('\n')
  const keys=header.split(',')
  return lines.map(line=>{
    const values=line.split(',')
    assert.equal(values.length,keys.length)
    return Object.fromEntries(keys.map((k,i)=>[k,values[i]]))
  })
}
const {seeds,runs,panel,cases}=runInNewContext(read('series.js')+'trial')
const annual=records('annual')

test('The three arms match the archived AA founders, on-screen series and year-end totals',()=>{
  assert.deepEqual([...seeds],studySeeds)
  assert.equal(annual.length,396)
  assert.equal(new Set(annual.map(r=>[r.arm,r.seed,r.year].join('/'))).size,396)
  const prior=records('../field-trial/annual').filter(r=>r.arm==='AA' && r.hash)
  assert.equal(prior.length,36)
  for(const old of prior){
    const row=annual.find(r=>r.arm==='AA' && r.seed===old.seed && r.year===old.year)
    assert.equal(row.hash,old.hash)
  }
  for(const r of annual){
    const line=runs['settled'+r.arm][r.seed][r.year]
    assert.equal(line.length,panel.length)
    panel.forEach((key,i)=>assert.equal(line[i],r[key]===''?null:Number(r[key]),key))
    assert.equal(+r.people,72+Number(r.births)-Number(r.deaths))
    assert.ok(+r.milkAgeDeaths<=+r.infantDeaths && +r.infantDeaths<=+r.youngHunger)
    assert.ok(+r.reunionMilk<=+r.otherMilk && +r.otherMilk<=+r.allMilk)
    if(r.arm!=='AAcare')assert.ok(+r.gravid<=+r.hinds && +r.hinds<=r.deer-r.fawns)
    if(r.arm==='AB'){
      assert.ok(+r.turnbacks+Number(r.arrivals)<=+r.departures)
      assert.ok(+r.onRoadKcal<=+r.packedKcal)
      assert.ok(+r.assistedBuilds<=+r.barriers && +r.barriers<=+r.trapPlans)
    }
  }
  const ends=annual.filter(r=>r.year==='10')
  assert.equal(cases.length,ends.reduce((n,r)=>n+Number(r.stockedDeaths),0))
  assert.equal(records('nursing').length,ends.reduce((n,r)=>n+Number(r.milkAgeDeaths),0))
})

test('Paired estimates use whole islands and exclude undefined measurements',()=>{
  const data=records('paired')
  for(const [pair,right] of [['package','AB'],['care','AAcare']])for(const year of [1,5,10]){
    for(const metric of ['people','hunger','milkAgeDeaths','wolves','deer','caught','reunionMilk']){
      const r=data.find(r=>r.pair===pair && +r.year===year && r.metric===metric)
      const get=(arm,s)=>runs['settled'+arm][s][year][panel.indexOf(metric)]
      const changes=seeds.map(s=>get(right,s)-get('AA',s))
      assert.equal(+r.mean,changes.reduce((a,b)=>a+b)/12)
      assert.equal(+r.higher,changes.filter(x=>x>0).length)
      assert.equal(+r.lower,changes.filter(x=>x<0).length)
      assert.equal(+r.equal,changes.filter(x=>!x).length)
      assert.ok(+r.low<=+r.high)
    }
  }
  assert.ok(!data.some(r=>r.pair==='care' && r.metric==='hinds'))
})

test('Animal losses reconcile and isolated milk sensitivity is limited to 42 hours',()=>{
  const herds=records('herds')
  assert.equal(herds.length,720)
  for(const r of herds)
    assert.equal(+r.end,+r.start+Number(r.born)-r.food-r.orphan-r.age-r.wolf-r.human)
  const trial=records('window')
  for(const branch of ['AA','window']){
    const rows=trial.filter(r=>r.branch===branch)
    assert.equal(+rows.at(-1).hour,branch==='AA'?9255:9198)
    assert.equal(+rows.at(-1).childAlive,0)
    const early=rows.slice(0,42)
    const sum=k=>early.reduce((n,r)=>n+Number(r[k]),0)
    assert.equal(sum('milk'),branch==='AA'?210:1002)
    assert.equal(sum('motherMilkCostFromReserve'),sum('milk')/.8)
    for(const [i,r] of rows.entries()){
      assert.equal(+r.elapsed,i+1)
      assert.ok(+r.motherReserve>=0 && +r.milk<=30 && +r.motherMilkCostFromReserve<=37.5)
      if(branch==='AA'||i>=42)assert.ok(+r.motherMilkCostFromReserve<=170/24+1e-8)
    }
  }
})
