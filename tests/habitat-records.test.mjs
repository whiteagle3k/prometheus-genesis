import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {studySeeds} from '../src/annualPersistence.js'
import {habitatArms} from '../src/bottlenecks.js'

const read=file=>readFileSync(new URL('../docs/habitat/'+file,import.meta.url),'utf8')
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

test('The previous AG census is reproduced and all annual records reach the viewer',()=>{
  assert.deepEqual([...view.arms],['AG',...habitatArms])
  assert.deepEqual([...view.seeds],studySeeds)
  assert.equal(byId.size,924)
  assert.equal(rows.length,924)
  const baseline=records('../chain/annual').filter(r=>r.arm==='AG')
  assert.equal(baseline.length,132)
  for(const old of baseline){
    const row=get('AG',old.seed,old.year)
    for(const k of Object.keys(old))if(k!=='controlHash')assert.equal(row[k],old[k],k)
    assert.equal(!!row.controlHash,['0','1','10'].includes(row.year))
  }
  for(const r of rows){
    const point=view.series[r.arm][r.seed][r.year]
    assert.equal(point.length,view.keys.length)
    view.keys.forEach((k,i)=>assert.equal(point[i],r[k]===''?null:Number(r[k]),k))
  }
})

test('Annual herd budgets close and each treatment uses only its own mechanisms',()=>{
  const flags={
    AHherd:'lightSows boarDays', AHmove:'shiftStarts shiftEnds seasonKm',
    AHflora:'oakUnits protectedRoots', AHstore:'extraBatches extraDry',
    AHspace:'wolfChecks wolfTurns humanChecks humanTurns'
  }
  for(const a of view.arms){
    const group=studySeeds.map(s=>get(a,s))
    for(const [arm,fields] of Object.entries(flags))for(const k of fields.split(' ')){
      const n=sum(group,k)
      if(a!==arm && a!=='AH')assert.equal(n,0,k)
      else if(k!=='wolfTurns')assert.ok(n>0,k)
    }
  }
  for(const r of rows){
    const prev=get(r.arm,r.seed,Math.max(0,+r.year-1))
    for(const species of ['deer','boar']){
      const delta=r[species]-prev[species]
      assert.equal(delta,+r[species+'Change'])
      const deaths=['human','wolf','food','age','orphan'].reduce((v,k)=>v+Number(r['year_'+species+'_'+k]),0)
      assert.equal(delta,r['born'+species]-deaths)
    }
    assert.equal(+r.people,72+Number(r.births)-r.hunger-r.otherDeaths)
    assert.equal(+r.meat,['storedMeat','meatPrep','pantryRot','otherWaste','meatRot','eatenMeat'].reduce((n,k)=>n+Number(r[k]),0))
    assert.ok(+r.shiftEnds<=+r.shiftStarts && +r.wolfTurns<=+r.wolfChecks && +r.humanTurns<=+r.humanChecks)
  }
})

test('Kill maps reproduce the census and mark only matching kills on the same island',()=>{
  const sites=records('sites')
  let count=0
  for(const seed of studySeeds)for(const arm of ['AG','AHspace']){
    const events=sites.filter(e=>+e.seed===seed && e.arm===arm)
    count+=events.length
    const map=view.diagnostics.maps[seed],points=map[arm],r=get(arm,seed,1)
    assert.equal(map.camps.length,6)
    assert.equal(points.length,events.length)
    for(const animal of ['deer','boar'])for(const hunter of ['human','wolf']){
      assert.equal(events.filter(e=>e.species===animal && e.hunter===hunter).length,+r[animal+'_'+hunter])
    }
    for(const [i,e] of events.entries()){
      const [x,z,h,kind,wolf,match,season,expected]=points[i]
      assert.ok(Math.abs(x-e.xKm/map.km)<=.00501 && Math.abs(z-e.zKm/map.km)<=.00501)
      assert.equal(h,+e.hour)
      assert.equal(kind,Number(e.species==='boar'))
      assert.equal(wolf,Number(e.hunter==='wolf'))
      assert.equal(match,+e.weekly)
      assert.equal(expected,+e.expectedWeekly)
      const day=Math.floor((h+8)/24)%365
      assert.equal(season,day<92?0:day<184?1:day<275?2:3)
      const other=events.filter(q=>q.hunter!==e.hunter && q.species===e.species)
      const near=other.filter(q=>Math.hypot(q.xKm-e.xKm,q.zKm-e.zKm)<=2)
      const dates=events.filter(q=>q.hunter===e.hunter && q.species===e.species && +q.season===season)
      assert.equal(expected,dates.filter(q=>near.some(r=>Math.abs(q.hour-r.hour)<=168)).length/dates.length)
      for(const [field,km,days] of [['near',.6,1],['weekly',2,7],['wide',5,30]]){
        assert.equal(+e[field],Number(other.some(q=>Math.abs(q.hour-e.hour)<=days*24 &&
          Math.hypot(q.xKm-e.xKm,q.zKm-e.zKm)<=km)))
      }
    }
  }
  assert.equal(count,sites.length)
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
    const d=studySeeds.map(s=>get(e.arm,s,e.year)[e.metric]-get('AG',s,e.year)[e.metric])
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
    const eligible=end && Math.abs(end-8760-Math.max(1,Math.round((end-8760)/720))*720)<=360
    if(!eligible){assert.ok(!pair);continue}
    const [prior,last]=pair
    assert.equal(last.end,end)
    assert.ok(Math.abs(last.end-prior.end-8760)<=360)
    for(const r of pair)assert.ok(r.medium<=r.boar && r.boar<=r.hours && r.solo<=r.hours)
  }
})
