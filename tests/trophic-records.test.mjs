import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {studySeeds} from '../src/annualPersistence.js'
import {webArms} from '../src/bottlenecks.js'

const read=file=>readFileSync(new URL('../docs/trophic/'+file,import.meta.url),'utf8')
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

test('AE replay matches the previous 132 records and the browser has all seven branches',()=>{
  assert.deepEqual([...view.arms],['AE',...webArms])
  assert.deepEqual([...view.seeds],studySeeds)
  assert.equal(byId.size,924)
  assert.equal(rows.length,924)
  const baseline=records('../bottlenecks/annual').filter(r=>r.arm==='AE')
  assert.equal(baseline.length,132)
  for(const old of baseline){
    const row=get('AE',old.seed,old.year)
    for(const k of Object.keys(old))if(k!=='controlHash')assert.equal(row[k],old[k],k)
  }
  for(const r of rows){
    const point=view.series[r.arm][r.seed][r.year]
    assert.equal(point.length,view.keys.length)
    view.keys.forEach((k,i)=>assert.equal(point[i],r[k]===''?null:Number(r[k]),k))
    assert.equal(+r.people,72+Number(r.births)-r.deaths)
    assert.equal(+r.cached,Number(r.retrieved)+Number(r.rot)+Number(r.cacheRemaining))
    assert.equal(+r.hunger,Number(r.springDeaths)+Number(r.summerDeaths)+Number(r.autumnDeaths)+Number(r.winter))
    assert.equal(+r.deer,294+Number(r.deerBalance)-r.deer_food-r.deer_age-r.deer_orphan)
    assert.equal(+r.deerTake,Number(r.deer_human)+Number(r.deer_wolf))
    assert.equal(+r.boar,315+Number(r.boarBorn)-r.boar_human-r.boar_wolf-r.boar_food-r.boar_age-r.boar_orphan)
    assert.equal(+r.scavengedKg,Number(r.humanToWolf)+Number(r.foxToWolf)+Number(r.naturalToWolf))
    assert.equal(+r.plant,Number(r.rootsDelivered)+Number(r.nutsDelivered)+Number(r.seedsDelivered)+Number(r.otherDelivered))
    assert.ok(+r.carcassKg>=Number(r.wolfToWolf)+Number(r.wolfToHuman)+Number(r.wolfRot))
    assert.equal(+r.kcal,Number(r.eatenMeat)+Number(r.eatenPlants)+Number(r.eatenFish))
    assert.ok(+r.adultHareKills<=+r.adultHareTries)
  }
})

test('Completed birth cohorts exclude founders and the latest year',()=>{
  for(const r of rows){
    const prior=get(r.arm,r.seed,Math.max(0,+r.year-1))
    for(const [key,kind] of [['calf','deer'],['piglet','boar']]){
      const n=+prior[kind+'Born']
      assert.equal(+r[key+'Cohort'],n)
      const deaths=['human','wolf','orphan','food','age'].reduce((v,k)=>v+Number(r[key+'_'+k]),0)
      assert.equal(+r[key+'Alive'],n-deaths)
      if(n)assert.equal(+r[key+'Survival'],100*(n-deaths)/n)
      else assert.equal(r[key+'Survival'],'')
    }
  }
})

test('Terminal events, exposure, completed wolf records and paired estimates reconcile',()=>{
  const losses=records('losses')
  assert.equal(view.summary.length,77)
  for(const r of view.summary){
    const points=studySeeds.map(s=>get(r.arm,s,r.year))
    const cases=losses.filter(e=>e.arm===r.arm && +e.elapsed<=r.year*8760)
    assert.equal(cases.length,r.hunger)
    assert.equal(cases.filter(e=>+e.empty===7).length,r.leanWeek)
    assert.equal(cases.filter(e=>e.plantKm!=='' && +e.plantKm<=3).length,r.nearPlants)
    assert.equal(cases.filter(e=>e.donorKm!=='' && +e.donorKm<=10).length,r.nearHelp)
    for(const k of ['hunger','exposure','people','deer','wolves','cached','rot','calfAlive','calfCohort','pigletAlive','pigletCohort'])
      assert.equal(sum(points,k),r[k])
  }
  const ends=records('windows').filter(r=>r.final==='1')
  assert.equal(ends.length,84)
  for(const w of ends)assert.equal(+w.end,+get(w.arm,w.seed).wolfEndHour||87600)
  for(const e of view.paired){
    const d=studySeeds.map(s=>get(e.arm,s,e.year)[e.metric]-get('AE',s,e.year)[e.metric])
    assert.equal(e.higher,d.filter(x=>x>0).length)
    assert.equal(e.lower,d.filter(x=>x<0).length)
    assert.ok(Math.abs(e.mean-d.reduce((a,b)=>a+b)/12)<1e-8)
  }
  for(const [arm,key] of [['AFcache','priorityDraws'],['AFherd','herdDays'],['AFpressure','pressurePass'],['AFprey','adultHareTries'],['AFdiet','dietUpdates']]){
    assert.ok(sum(studySeeds.map(s=>get(arm,s)),key)>0)
    assert.equal(sum(studySeeds.map(s=>get('AE',s)),key),0)
  }
})
