import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {studySeeds} from '../src/annualPersistence.js'
import {chainArms} from '../src/bottlenecks.js'

const read=file=>readFileSync(new URL('../docs/chain/'+file,import.meta.url),'utf8')
function records(name){
  const [header,...lines]=read(name+'.csv').trimEnd().split('\n')
  const keys=header.split(',')
  assert.equal(new Set(keys).size,keys.length)
  return lines.map(line=>{
    const row=line.split(',')
    assert.equal(row.length,keys.length)
    return Object.fromEntries(keys.map((k,i)=>[k,row[i]]))
  })
}
const view=runInNewContext(read('series.js')+'study')
const rows=records('annual')
const byId=new Map(rows.map(r=>[[r.arm,r.seed,r.year].join('/'),r]))
const get=(arm,seed,y=10)=>byId.get([arm,seed,y].join('/'))
const sum=(items,key)=>items.reduce((v,r)=>v+Number(r[key]),0)

test('The previous AF census is reproduced and all annual records reach the viewer',()=>{
  assert.deepEqual([...view.arms],['AF',...chainArms])
  assert.deepEqual([...view.seeds],studySeeds)
  assert.equal(byId.size,924)
  assert.equal(rows.length,924)
  const baseline=records('../trophic/annual').filter(r=>r.arm==='AF')
  assert.equal(baseline.length,132)
  for(const old of baseline){
    const row=get('AF',old.seed,old.year)
    for(const k of Object.keys(old))if(k!=='controlHash')assert.equal(row[k],old[k],k)
    assert.equal(!!row.controlHash,['0','1','10'].includes(row.year))
  }
  for(const r of rows){
    const point=view.series[r.arm][r.seed][r.year]
    assert.equal(point.length,view.keys.length)
    view.keys.forEach((k,i)=>assert.equal(point[i],r[k]===''?null:Number(r[k]),k))
  }
})

test('All meat and calories reconcile across origins, inventory and losses',()=>{
  for(const r of rows){
    const check=(total,parts)=>assert.equal(+r[total],parts.split(' ').reduce((n,k)=>n+Number(r[k]),0),total)
    const prev=get(r.arm,r.seed,Math.max(0,+r.year-1))
    assert.equal(+r.annualHunger,r.hunger-prev.hunger)
    assert.equal(+r.annualMeat,r.eatenMeat-prev.eatenMeat)
    assert.equal(+r.annualFood,r.kcal-prev.kcal)
    check('humanYield','humanField humanFox humanToWolf humanSpoiled cutOwn')
    check('collected','cutOwn otherCuts')
    check('collected','carried deliveredKg transit stranded')
    assert.equal(+r.grossMeat,1540*r.deliveredKg)
    check('grossMeat','meat spill')
    check('meat','storedMeat meatPrep pantryRot otherWaste meatRot eatenMeat')
    check('kcal','eatenMeat eatenFish eatenPlants')
    check('aidSent','aidKcal aidLost aidReturning')
    assert.ok(+r.unusedProtein<=+r.protein)
    assert.ok(+r.helpReceived<=+r.helpDepartures && +r.helpKcal<=+r.aidKcal)
    assert.ok(+r.shelters<=+r.expeditionDepartures && +r.fieldNights<=+r.shelters)
  }
  for(const [arm,key] of [['AGhaul','returnTrips'],['AGhaul','extraPorters'],['AGhaul','expeditionLoads'],
    ['AGdiet','unusedProtein'],['AGaid','helpReceived']]){
    assert.ok(sum(studySeeds.map(s=>get(arm,s)),key)>0)
    assert.equal(sum(studySeeds.map(s=>get('AF',s)),key),0)
  }
})

test('Pooled rates use exposure and paired differences use islands',()=>{
  const losses=records('losses')
  assert.equal(view.summary.length,77)
  for(const r of view.summary){
    const points=studySeeds.map(s=>get(r.arm,s,r.year))
    assert.equal(losses.filter(e=>e.arm===r.arm && +e.elapsed<=r.year*8760).length,r.hunger)
    for(const k of ['hunger','exposure','people','deer','wolves','collected','grossMeat','wolfHours','packDays'])
      assert.equal(sum(points,k),r[k])
    if(r.year){
      assert.equal(r.perPack,r.wolfKills/r.packDays)
      assert.equal(r.dailyKg,24*r.wolfMeat/r.wolfHours)
      assert.equal(r.haulPct,100*r.deliveredKg/r.collected)
      assert.equal(r.mealPct,100*r.eatenMeat/r.grossMeat)
    }
  }
  for(const e of view.paired){
    const d=studySeeds.map(s=>get(e.arm,s,e.year)[e.metric]-get('AF',s,e.year)[e.metric])
    assert.equal(e.higher,d.filter(x=>x>0).length)
    assert.equal(e.lower,d.filter(x=>x<0).length)
    assert.ok(Math.abs(e.mean-d.reduce((a,b)=>a+b)/12)<1e-8)
  }
})

test('Terminal comparisons exclude survivors and match the season within 15 days',()=>{
  const ends=records('windows').filter(r=>r.final==='1')
  assert.equal(ends.length,84)
  for(const w of ends){
    const end=+get(w.arm,w.seed).wolfEndHour
    assert.equal(+w.end,end||87600)
    const pair=view.diagnostics[w.arm][w.seed]
    if(!end){assert.ok(!pair);continue}
    const [prior,last]=pair
    assert.equal(last.end,end)
    assert.ok(Math.abs(last.end-prior.end-8760)<=360)
    for(const r of pair)assert.ok(r.medium<=r.boar && r.boar<=r.hours && r.solo<=r.hours)
  }
})
