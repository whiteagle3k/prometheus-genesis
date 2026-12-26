import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {studySeeds} from '../src/annualPersistence.js'
import {limitArms} from '../src/bottlenecks.js'

const read=name=>readFileSync(new URL('../docs/bottlenecks/'+name,import.meta.url),'utf8')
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
const ages=['baby','wean','small','junior','teen','older']
const sum=(items,key)=>items.reduce((v,r)=>v+Number(r[key]),0)

test('Eight treatments, twelve islands, eleven snapshots and unchanged AD controls',()=>{
  assert.deepEqual([...view.arms],['AD',...limitArms])
  assert.deepEqual([...view.seeds],studySeeds)
  assert.equal(rows.length,1056)
  assert.equal(byId.size,rows.length)
  const baseline=records('../recovery/annual').filter(r=>r.arm==='AD')
  assert.equal(baseline.length,132)
  assert.equal(baseline.filter(r=>r.hash).length,36)
  for(const old of baseline){
    const row=get('AD',old.seed,old.year)
    assert.equal(row.controlHash,old.hash)
    for(const k of ['people','births','deaths','wolves','deer','hunger','fish','cached','rot'])
      assert.equal(row[k],old[k],k)
  }
  for(const r of rows){
    const point=view.series[r.arm][r.seed][r.year]
    assert.equal(point.length,view.keys.length)
    view.keys.forEach((k,i)=>assert.equal(point[i],r[k]===''?null:Number(r[k]),k))
    assert.equal(Number(r.people),72+Number(r.births)-r.deaths)
    for(const categories of [['home','away','moving','closed'],['root','nut','seed','fruit','meat','fish']])
      assert.equal(categories.reduce((n,k)=>n+Number(r[k+'Rot']),0),Number(r.rot))
    assert.equal(Number(r.cached),Number(r.retrieved)+Number(r.rot)+Number(r.cacheRemaining))
    assert.equal(Number(r.deer_human),Number(r.springSummerHunt)+Number(r.autumnWinterHunt))
    assert.equal(Number(r.deer),294+Number(r.deerBorn)-r.deer_human-r.deer_wolf-r.deer_food-r.deer_age-r.deer_orphan)
    assert.equal(Number(r.exposure),Number(r.hours)-r.births+Number(r.deaths))
    assert.equal(ages.reduce((s,k)=>s+Number(r[k+'Hours']),0),Number(r.exposure))
    assert.equal(ages.reduce((s,k)=>s+Number(r[k+'Loss']),0),Number(r.hunger))
    if(+r.year>5){
      const midpoint=get(r.arm,r.seed,5)
      assert.equal(+r.lateLoss,r.hunger-midpoint.hunger)
      assert.equal(+r.lateHours,r.exposure-midpoint.exposure)
    }else assert.equal(r.lateLoss,'')
    assert.equal(+r.multipleWolves,Number(+r.wolves>=2))
    const prior=get(r.arm,r.seed,Math.max(0,+r.year-1))
    assert.equal(+r.recentPups,Number(+r.wolves>=2 && +r.pups>+prior.pups))
    assert.ok(+r.emptySeven<=+r.empty && +r.empty<=+r.days)
    assert.ok(+r.helperKcal<=+r.otherMilk && +r.otherMilk<=+r.allMilk)
    assert.ok(+r.fish<=+r.troutKcal)
  }
})

test('All age exposures and death counts in the browser reconcile to terminal events',()=>{
  const losses=records('losses')
  assert.equal(view.summary.length,88)
  for(const r of view.summary){
    const points=studySeeds.map(s=>get(r.arm,s,r.year))
    const events=losses.filter(e=>e.arm===r.arm && +e.elapsed<=r.year*8760)
    assert.equal(events.length,r.hunger)
    for(const k of ['hunger','people','deer','wolves','cached','caught','fish','empty','emptySeven'])
      assert.equal(sum(points,k),r[k])
    const starts=[0,.5,3,6,12,15,Infinity]
    ages.forEach((a,i)=>{
      const count=events.filter(e=>+e.ageHours>=starts[i]*8760 && +e.ageHours<starts[i+1]*8760).length
      assert.equal(count,r[a+'Loss'])
      assert.equal(r[a+'Hours'],sum(points,a+'Hours'))
      assert.equal(r[a+'Rate'],r[a+'Hours']?876000*count/r[a+'Hours']:null)
    })
  }
})

test('Each contrast is paired to the same map, including the control pursuit audit',()=>{
  const windows=records('windows').filter(r=>r.final==='1')
  assert.equal(windows.length,96)
  for(const w of windows)assert.equal(+w.end,+get(w.arm,w.seed).wolfEndHour||87600)
  for(const arm of limitArms){
    for(const y of [1,5,10])for(const key of ['people','hunger','wolfYears','deer','fishNet','emptyPercent']){
      const row=view.paired.find(r=>r.arm===arm && r.year===y && r.metric===key)
      const d=studySeeds.map(s=>get(arm,s,y)[key]-get('AD',s,y)[key])
      if(!row){
        assert.ok(studySeeds.some(s=>[arm,'AD'].some(a=>get(a,s,y)[key]==='')))
        continue
      }
      assert.equal(row.higher,d.filter(x=>x>0).length)
      assert.equal(row.lower,d.filter(x=>x<0).length)
      assert.equal(row.equal,d.filter(x=>!x).length)
      assert.ok(Math.abs(row.mean-d.reduce((a,b)=>a+b)/12)<1e-8)
      assert.ok(row.high>=row.low)
    }
  }
  for(const [arm,key] of [['AD','pursuitKm'],['AEtravel','pursuitKm'],['AEhunt','passes'],
    ['AEfish','declinedTrips'],['AEstore','bufferKcal'],['AEchild','earlyFeeds'],['AEcare','helperKcal']])
    assert.ok(sum(studySeeds.map(s=>get(arm,s)),key)>0)
})
