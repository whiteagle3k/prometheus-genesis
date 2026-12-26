import test from 'node:test'
import assert from 'node:assert/strict'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {webArms,limitArm} from '../src/bottlenecks.js'
import {Timeline} from '../src/timeline.js'
import {tick} from '../src/world.js'
import {checksum} from '../experiments/living-census.mjs'
import {drawPerishable} from '../src/seasonalStorage.js'
import {storageLives} from '../src/stewardship.js'
import {deerUnits} from '../src/foodWeb.js'
import {screened,terrain} from '../src/herds.js'
import {chaseHare} from '../src/woodMice.js'
import {learnDiet} from '../src/nutrition.js'

test('AF arms open with exactly the AE world and no unrequested changes',()=>{
  for(const seed of studySeeds){
    const ref=checksum(rangeTrial(seed,'AE'))
    for(const arm of webArms){
      const w=rangeTrial(seed,arm)
      assert.equal(limitArm(w.limits),arm)
      for(const key of webArms.slice(0,-1))
        assert.equal(w.trophic[key.slice(2)],arm==='AF'||key===arm)
      delete w.limits.foodWeb
      delete w.trophic
      assert.equal(checksum(w),ref)
    }
  }
})

test('Rewind restores the study rules as well as the map',()=>{
  for(const arm of webArms){
    const w=rangeTrial(731,arm),t=Timeline.fresh(w)
    const initial=JSON.parse(t.first)
    tick(w)
    const restored=Timeline.restore(t.snapshot())
    assert.equal(restored.origin.limits,arm)
    assert.deepEqual(JSON.parse(restored.first),initial)
  }
})

test('Perishability order is independent of proportions and conserves nested acorns',()=>{
  const lives=[3,2,1,45,180,210,60,45,35]
  const batch=[700,200,100,100,500,0,200,100,100,300]
  const first=drawPerishable(batch,150,lives)
  assert.deepEqual(first,[50,0,100,50,0,0,0,0,100])
  for(let amount=0;amount<=1100;amount++){
    const stock=batch.slice(),out=drawPerishable(stock,amount,lives)
    assert.equal(out[0]+out[1]+out[2],Math.min(amount,850))
    stock.forEach((v,i)=>assert.equal(v+(out[i]??0),batch[i]))
    for(const x of [stock,out]){
      assert.ok(x.every(n=>n>=0 && Number.isInteger(n)))
      assert.ok((x[9]??0)<=x[4])
      assert.ok(x[3]+x[4]+x[5]+x[7]<=x[0] && x[6]<=x[1] && x[8]<=x[2])
    }
  }
})

test('Plant hazard uses one seasonal multiplier, inspection does not count as storage',()=>{
  const w=rangeTrial(731,'AFcache')
  const a={stock:[500,0,0,500,0,0,0,0,0]}
  w.time=120*24
  const summer=storageLives(w,a,false,false)
  assert.equal(summer[3],45)
  w.time=310*24
  const cold=storageLives(w,a,true,false)
  assert.ok(Math.abs((cold[3]/.4)/summer[3]-2**1.8)<1e-10)
  a.linedUntil=w.time+24
  const old=w.riverFood.stats.pitDays
  assert.ok(storageLives(w,a,true,false)[3]>cold[3])
  assert.equal(w.riverFood.stats.pitDays,old)
  storageLives(w,a,true)
  assert.equal(w.riverFood.stats.pitDays,old+1)
})

test('Relative browse rises with age and differs by adult mass',()=>{
  const w=rangeTrial(731,'AFherd')
  const a={kind:0,body:1,sex:1,maturity:8760*2,born:w.time-3*8760}
  assert.equal(deerUnits(w,a),1)
  assert.ok(deerUnits(w,{...a,sex:0})>1)
  assert.ok(deerUnits(w,{...a,born:w.time-4380})<1)
})

test('An alert is local to cover and cannot hide animals nearby or after expiry',()=>{
  const w=rangeTrial(731,'AFpressure')
  const a=w.animals.find(b=>b.kind===0 && terrain(w,b)===0)
  a.waryUntil=w.time+1
  assert.equal(screened(w,a,4,10),false)
  assert.equal(screened(w,a,7,10),true)
  w.time++
  assert.equal(screened(w,a,7,10),false)
})

test('Only depleted adult followers get a new hare attempt, never twice in one hour',()=>{
  const w=rangeTrial(731,'AFprey')
  const a=w.animals.find(b=>b.kind===7)
  w.time+=(4-(w.time+a.uid)%4)%4
  Object.assign(a,{meal:0,normal:50000,kcal:30000,daily:3900,condition:.9,fedUntil:0})
  const near=()=>({})
  assert.equal(chaseHare(w,a,near),undefined)
  a.condition=.6
  assert.notEqual(chaseHare(w,a,near),undefined)
  assert.equal(chaseHare(w,a,near),undefined)
  assert.equal(w.trophic.stats.adultHareTries,1)
})

test('Net returns include failed trips and allow a later switch without changing food',()=>{
  const w=rangeTrial(731,'AFdiet'),c=w.tribes[0]
  const before=c.diet.stock.slice()
  for(const i of [0,1,2]){
    for(let n=0;n<12;n++){
      c.diet.hours=[30,30,30]
      c.diet.workCost=[5500,5500,5500]
      c.diet.returns=[0,0,0]
      c.diet.returns[i]=25000
      learnDiet(c,w.trophic)
    }
    assert.equal(c.diet.focus,i)
    assert.ok(c.diet.weights.every(x=>x>=.6 && x<=1.5))
    assert.deepEqual(c.diet.stock,before)
  }
})
