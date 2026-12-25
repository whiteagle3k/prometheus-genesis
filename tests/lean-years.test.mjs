import test from 'node:test'
import assert from 'node:assert/strict'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {bankWork,familyClaim,fishingMethod,fishingValue,localChoices,scarcity} from '../src/leanSeason.js'
import {supplyScore} from '../src/provisioning.js'
import {childrenFirst} from '../src/households.js'
import {preserve} from '../src/seasons.js'
import {hungerKcal,energyBalance,totalKcal} from '../src/nutrition.js'
import {checksum} from '../experiments/living-census.mjs'

const trial=()=>rangeTrial(731,'L')
test('L starts all twelve W worlds with the same resources, agents, clock and fertility',()=>{
  for(const seed of studySeeds){
    const l=rangeTrial(seed,'L'),w=rangeTrial(seed,'W')
    assert.ok(l.lean && l.winter && !w.lean && w.winter)
    assert.equal(l.yearDays,365)
    // create() calls act at hour 8. Drop only the new signal and
    // scouting metadata before checking the two entire populations.
    for(const p of l.people)delete p.driveWith
    for(const r of l.fish)delete r.fisher
    for(const c of l.tribes)for(const r of Object.values(c.reports??{}))delete r.shallows
    for(const k of ['people','groves','animals','fish','tribes','nutrition','region','seed','fertility'])
      assert.deepEqual(w[k],l[k],k)
  }
})
test('Hunger opens a low-density alternative without erasing stock or walking costs',()=>{
  const p={x:1,z:1,energy:80,thirst:0,hunger:88,stamina:60}
  const c={x:1,z:1,food:0,size:8}
  const t={x:2,z:1,available:2,capacity:40,uid:30}
  const options=[['fish',1,'',t]]
  const urgent=scarcity(p,c,options,false)
  assert.equal(urgent,1)
  assert.equal(scarcity(p,c,options,true),0)
  assert.equal(scarcity(p,{...c,food:8},options,false),0)
  assert.equal(scarcity(p,c,[...options,['forage',1,'',t]],false),.25)
  const score=(x)=>{
    const o=[['fish',1,'',{...t,x}]]
    supplyScore(p,c,o,false,false,undefined,urgent)
    localChoices({time:8},p,c,o,urgent)
    return o[0][1]
  }
  assert.ok(score(2)>score(12))
  assert.equal(t.available,2)
})
test('A fisher needs a co-worker at the same bank and real brush to set a temporary trap',()=>{
  const w=trial(),r=w.fish[0],[p,q]=w.people
  for(const a of [p,q])Object.assign(a,{x:r.x,z:r.z,tribe:0,action:'fish',practice:{fish:6},work:{uid:r.uid}})
  w.weather=0
  r.amount=r.capacity
  w.wood=[w.wood[0]]
  Object.assign(w.wood[0],{x:r.x,z:r.z,amount:1})
  bankWork(w,p,r)
  assert.equal(fishingMethod(w,p,r),'solo')
  bankWork(w,q,r)
  assert.equal(fishingMethod(w,q,r),'build')
  assert.equal(w.wood[0].available,0)
  assert.equal(r.available,r.capacity)
  assert.equal(fishingMethod(w,p,r),'both')
  w.time+=72
  assert.equal(fishingMethod(w,q,r),'solo')
  bankWork(w,p,r)
  w.time+=2
  bankWork(w,q,r)
  assert.equal(fishingMethod(w,q,r),'solo')
})
test('Only recent winter or March reports change the value of a move',()=>{
  const w=trial()
  w.time=300*24
  const report={at:w.time,shallows:600}
  assert.equal(fishingValue(w,report),20)
  report.shallows=0
  assert.equal(fishingValue(w,report),0)
  report.shallows=100
  w.time+=31*24
  assert.equal(fishingValue(w,report),0)
  w.time=150*24
  assert.equal(fishingValue(w,{...report,at:w.time}),0)
})
test('Nursing claims require proximity, pay real debts and never feed infants solid food',()=>{
  const w=trial(),c=w.tribes[0],[m,a,b]=w.people
  for(const p of [m,a,b])Object.assign(p,{tribe:0,x:c.x,z:c.z,hunger:70,born:w.time-30*8760})
  m.youngest=b.id
  m.lactatingUntil=w.time+500
  b.born=w.time-300
  b.x+=6
  assert.equal(familyClaim(w,m,hungerKcal),0)
  b.x=c.x
  assert.equal(familyClaim(w,m,hungerKcal),450)
  w.region.caches=[]
  c.diet.stock=[1000,0,0,1000,0,0,0,0,0]
  childrenFirst(w,[a,b,m])
  assert.equal(b.hunger,70)
  assert.ok(a.hunger>m.hunger && a.hunger<70)
  assert.equal(totalKcal(c.diet.stock),0)
  assert.equal(Math.round((140-m.hunger-a.hunger)*hungerKcal),1000)
})
test('Winter preservation charges fuel, labour and processing losses only once',()=>{
  const w=trial(),c=w.tribes[0],p=w.people[0]
  w.time=300*24
  w.region.caches=[]
  Object.assign(c,{size:1,wood:3,fire:12})
  Object.assign(p,{x:c.x,z:c.z,tribe:0,energy:50,born:w.time-24*8760})
  c.diet.stock=[5000,0,3000,0,0,0,0,0,0]
  const before=energyBalance(w)
  preserve(w,c,[p])
  assert.equal(c.diet.stock[8],2700)
  assert.equal(c.diet.stock[2],2700)
  assert.equal(c.wood,2)
  assert.equal(p.energy,45)
  preserve(w,c,[p])
  assert.equal(c.wood,2)
  assert.equal(energyBalance(w),before)
})
test('Daily observations leave the state, RNG and calorie ledger unchanged',()=>{
  const a=trial(),b=trial()
  let days=0
  b.onFamilyDay=()=>days++
  b.onFamilyWindow=()=>{}
  for(let i=0;i<96;i++){tick(a);tick(b)}
  assert.ok(days>0)
  assert.equal(checksum(a),checksum(b))
  assert.equal(energyBalance(a),0)
})
