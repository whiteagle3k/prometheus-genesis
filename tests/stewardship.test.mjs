import test from 'node:test'
import assert from 'node:assert/strict'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {deliver,energyBalance,totalKcal} from '../src/nutrition.js'
import {classify,decayStorage,packStorage} from '../src/seasonalStorage.js'
import {packForMove,considerMove} from '../src/seasonalMoves.js'
import {cacheCapacity,planCacheTrips} from '../src/cacheTrips.js'
import {stewardship,smokeBatch,storageLives,troutEnergy,restSite} from '../src/stewardship.js'
import {storeObserver} from '../experiments/store-observer.mjs'
import {updateOutlook} from '../src/foodOutlook.js'

test('P begins on the same twelve L islands with identical opening decisions',()=>{
  for(const seed of studySeeds){
    const l=rangeTrial(seed,'L'),p=rangeTrial(seed,'P')
    assert.ok(!l.steward && p.steward && p.lean && p.winter)
    assert.equal(p.yearDays,365)
    for(const k of ['people','groves','animals','fish','tribes','nutrition','region','seed','fertility'])
      assert.deepEqual(p[k],l[k],k)
  }
})
test('One processed trout credits the human pantry once, other fish retain legacy units',()=>{
  const c=rangeTrial(731,'P').tribes[0]
  assert.equal(troutEnergy,119)
  const p={cargo:'fish',load:2,catchKcal:troutEnergy}
  const before=c.diet.delivered[2]
  deliver(c,p)
  assert.equal(c.diet.delivered[2]-before,119)
  assert.equal(p.catchKcal,undefined)
  deliver(c,{cargo:'marine',load:2})
  assert.equal(c.diet.delivered[2]-before,3219)
})
test('Smoking consumes fuel and effort, without creating calories or treating old stock twice',()=>{
  const w={steward:stewardship()},c={wood:3},p={energy:30}
  const a={stock:[0,0,0]},food=classify([0,2000,1000]),waste=[0,0,0],f={saved:0,processed:0}
  smokeBatch(w,c,a,food,p)
  packStorage(food,a.stock,waste,f)
  assert.deepEqual([p.energy,c.wood,a.smokedMeat,a.smokedFish],[25,2,1,1])
  assert.equal(w.steward.stats.smokeKcal,2700)
  assert.equal(totalKcal(a.stock)+totalKcal(waste),3000)
  const plain=classify([0,2000,1000])
  c.wood=1
  smokeBatch(w,c,a,plain,p)
  packStorage(plain,a.stock,waste,f)
  assert.equal(a.smokedMeat,.5)
  assert.equal(a.smokedFish,.5)
  const decay=(cold,cache=a)=>totalKcal(decayStorage(a.stock.slice(),1,true,false,storageLives(w,cache,cold)))
  assert.ok(decay(true)<decay(false))
  assert.ok(decay(false)<decay(false,{stock:a.stock}))
  assert.equal(f.saved+f.processed,6000)
})
test('Resource breaks require observation, expire and yield to urgent hunger',()=>{
  const w={time:0,steward:stewardship()},c={food:24,size:10},p={hunger:5}
  const patch={uid:12,available:2,capacity:10}
  assert.ok(!restSite(w,p,c,patch,false))
  assert.ok(restSite(w,p,c,patch,true))
  patch.available=10
  assert.ok(restSite(w,p,c,patch,false))
  assert.ok(!restSite(w,{...p,hunger:80},c,patch,true))
  w.time+=14*24
  assert.ok(!restSite(w,p,c,patch,true))
  patch.available=1
  assert.ok(restSite(w,p,c,patch,true,true))
  c.food=1
  assert.ok(!restSite(w,p,c,patch,true,true))
})
test('Moving carriers only use spare capacity, including existing provisions',()=>{
  const w=rangeTrial(731,'P'),c=w.tribes[0]
  const p={body:{mass:50},provisions:classify([8000,0,0],3)}
  const a={owner:c.id,x:c.x,z:c.z,stock:classify([20000,0,0],3)}
  w.region.caches=[a]
  packForMove(w,c,[p])
  assert.equal(totalKcal(p.provisions),cacheCapacity(p))
  assert.equal(totalKcal(p.provisions)+totalKcal(a.stock),28000)
  assert.equal(w.steward.stats.extraPacked,1600)
})
test('A second porter needs remembered surplus, water and another adult to stay',()=>{
  for(const [adults,kcal,expected] of [[3,35000,2],[2,35000,1],[3,9000,1]]){
    const w=rangeTrial(731,'P'),c=w.tribes[0]
    w.time=6
    c.water=20
    c.diet.stock=classify([18000,0,0],3)
    const s=w.sites.find(s=>s.x!==c.x && Math.hypot(s.x-c.x,s.z-c.z)<18)
    c.cacheReports=[{x:s.x,z:s.z,kcal,at:w.time}]
    const alive=Array.from({length:adults},(_,id)=>({id,tribe:c.id,x:c.x,z:c.z,
      hp:90,energy:100,hunger:20,thirst:0,born:-20*8760}))
    planCacheTrips(w,alive,()=>{})
    assert.equal(alive.filter(p=>p.errand).length,expected)
    assert.equal(w.steward.stats.groupTrips,expected-1)
  }
})
test('Repeated local shortfalls advance a move review, recovery relaxes pressure',()=>{
  const w=rangeTrial(731,'P'),c=w.tribes[0]
  c.diet.stock=classify([4*2400*c.size,0,0],3)
  updateOutlook(w)
  for(let i=0;i<8;i++){
    w.time+=24
    c.diet.expense+=2400*c.size
    c.diet.delivered[0]+=1800*c.size
    updateOutlook(w)
  }
  assert.ok(c.outlook.strain>=7)
  assert.ok(considerMove(w,c))
  assert.ok(!considerMove({...w,steward:null},c))
  for(let i=0;i<6;i++){
    w.time+=24
    c.diet.expense+=2400*c.size
    c.diet.delivered[0]+=4800*c.size
    updateOutlook(w)
  }
  assert.ok(c.outlook.strain<7)
})
test('The independent store observer preserves the energy balance and partitions spoilage',()=>{
  const w=rangeTrial(731,'P'),survey=storeObserver(w)
  for(let i=0;i<30*24;i++)tick(w)
  const r=survey()
  assert.equal(energyBalance(w),0)
  assert.ok(w.region.rot>0)
  assert.equal(w.region.rot,r.homeRot+r.awayRot+r.movingRot+r.closedRot)
  assert.equal(w.region.saved,w.region.rot+w.region.retrieved+r.cacheRemaining)
})
