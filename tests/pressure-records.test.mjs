import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {studySeeds} from '../src/annualPersistence.js'
import {adaptationArms} from '../src/bottlenecks.js'

const read=file=>readFileSync(new URL('../docs/pressure/'+file,import.meta.url),'utf8')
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

test('The previous AH census is reproduced and the viewer contains the complete series',()=>{
  assert.deepEqual([...view.arms],['AH',...adaptationArms])
  assert.deepEqual([...view.seeds],studySeeds)
  assert.equal(byId.size,924)
  assert.equal(rows.length,924)
  const baseline=records('../habitat/annual').filter(r=>r.arm==='AH')
  assert.equal(baseline.length,132)
  for(const old of baseline){
    const row=get('AH',old.seed,old.year)
    for(const k of Object.keys(old))if(k!=='controlHash')assert.equal(row[k],old[k],k)
    assert.equal(!!row.controlHash,['0','1','10'].includes(row.year))
  }
  for(const r of rows){
    const point=view.series[r.arm][r.seed][r.year]
    assert.equal(point.length,view.keys.length)
    view.keys.forEach((k,i)=>assert.equal(point[i],r[k]===''?null:Number(r[k]),k))
  }
})

test('All deaths, meals and annual kills reconcile by island and year',()=>{
  for(const r of rows){
    const causes='backgroundDeaths bearDeaths wolfDeaths thirstDeaths feverDeaths injuryDeaths exhaustionDeaths clashDeaths residualDeaths'.split(' ')
    const deaths=causes.reduce((n,k)=>n+Number(r[k]),0)
    assert.equal(deaths,+r.otherDeaths)
    assert.equal(deaths+Number(r.hunger),+r.deaths)
    assert.equal(+r.people,72+Number(r.births)-r.deaths)
    assert.equal(+r.annualFood,+r.annualGather+Number(r.annualMeat)+Number(r.annualFish))
    assert.equal(+r.annualLarge,+r.year_deer_human+Number(r.year_boar_human))
    assert.equal(+r.annualWolfGame,+r.year_deer_wolf+Number(r.year_boar_wolf))
    assert.ok(+r.annualHinds<=+r.year_deer_human)
    assert.equal(+r.sightChecks,+r.woodChecks+Number(r.openChecks))
    assert.equal(+r.seenTotal,+r.woodSeen+Number(r.openSeen))
    for(const k of ['open','wood'])assert.equal(r[k+'Pct']===''?null:+r[k+'Pct'],
      +r[k+'Checks']?100*r[k+'Seen']/r[k+'Checks']:null)
  }
  for(const [arm,key] of Object.entries({AJview:'sightChecks',AJmemory:'detours',AJchoice:'choiceChecks',AJdiet:'fishBoost',AJpack:'forays'})){
    for(const a of view.arms)assert.equal(sum(studySeeds.map(s=>get(a,s)),key)>0,a===arm||a==='AJ')
  }
})

test('Kill sites, times, seasons and distances match the first-year panels',()=>{
  const sites=records('sites')
  let count=0
  for(const seed of studySeeds)for(const arm of ['AH','AJview']){
    const events=sites.filter(e=>+e.seed===seed && e.arm===arm)
    count+=events.length
    const map=view.diagnostics.maps[seed],points=map[arm],r=get(arm,seed,1)
    assert.equal(points.length,events.length)
    for(const animal of ['deer','boar'])for(const hunter of ['human','wolf'])
      assert.equal(events.filter(e=>e.species===animal && e.hunter===hunter).length,+r[animal+'_'+hunter])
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
      assert.equal(match,Number(events.some(q=>q.hunter!==e.hunter && q.species===e.species &&
        Math.abs(q.hour-h)<=168 && Math.hypot(q.xKm-e.xKm,q.zKm-e.zKm)<=2)))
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
    for(const k of ['hunger','exposure','people','deer','wolves','humanSows','wolfHinds','seenTotal'])
      assert.equal(sum(points,k),r[k])
    if(r.year)assert.equal(r.hungerRate,876000*r.hunger/r.exposure)
  }
  for(const e of view.paired){
    const d=studySeeds.map(s=>get(e.arm,s,e.year)[e.metric]-get('AH',s,e.year)[e.metric])
    assert.equal(e.higher,d.filter(x=>x>0).length)
    assert.equal(e.lower,d.filter(x=>x<0).length)
    assert.ok(Math.abs(e.mean-d.reduce((a,b)=>a+b)/12)<1e-8)
  }
})

test('Surviving wolves are censored at the last simulated hour',()=>{
  const ends=records('windows').filter(r=>r.final==='1')
  assert.equal(ends.length,84)
  for(const w of ends){
    const row=get(w.arm,w.seed),end=+row.wolfEndHour
    assert.equal(+w.end,end||87600)
    assert.equal(end===0,+row.wolves>0)
    const pair=view.diagnostics[w.arm][w.seed]
    if(!end){assert.ok(!pair);continue}
    if(pair)assert.ok(Math.abs(end-pair[0].end-8760)<=360)
  }
})

test('The featured food crisis and wolf survival can be reconstructed from the downloads',()=>{
  const deaths=records('losses').filter(e=>e.arm==='AJ' && e.seed==='3701' &&
    +e.elapsed>7*8760 && +e.elapsed<=8*8760)
  assert.equal(deaths.length,23)
  assert.equal(deaths.filter(e=>+e.ageHours<15*8760).length,14)
  assert.equal(deaths.filter(e=>e.donorKm && +e.donorKm<=10 && +e.donorDays>2).length,22)
  assert.ok(deaths.every(e=>+e.pantry===0 && +e.couriers===0 && e.fishKm && +e.fishKm<=1.83))
  const last=get('AJ',3701)
  assert.equal(+last.wolves,5)
  assert.equal(last.pups,get('AJ',3701,4).pups)
})
