import test from 'node:test'
import assert from 'node:assert/strict'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {limitArms,configureLimits,passDeer,legRatio} from '../src/bottlenecks.js'
import {movementCost} from '../src/wolfResilience.js'
import {childrenFirst,complement,nurse,packMeal} from '../src/households.js'
import {takeSession} from '../src/riverFood.js'
import {energyBalance,totalKcal} from '../src/nutrition.js'
import {preserve} from '../src/seasons.js'
import {tick} from '../src/world.js'
import {checksum} from '../experiments/living-census.mjs'
import {observeLimits} from '../experiments/bottlenecks.mjs'
import {dietObserver} from '../experiments/diet-observer.mjs'
import {Timeline} from '../src/timeline.js'

test('Matched treatments retain the seed, living cohorts and initial food',()=>{
  for(const seed of studySeeds){
    const base=rangeTrial(seed,'AD')
    assert.ok(!base.limits)
    const control=checksum(base)
    for(const arm of limitArms){
      const w=rangeTrial(seed,arm)
      assert.equal(Object.values(w.limits).filter(x=>x===true).length,arm==='AE'?6:1)
      assert.throws(()=>configureLimits(w,arm))
      if(w.limits.fish)for(const r of w.fish){
        assert.ok(r.capacity>r.referenceCapacity)
        r.capacity=r.referenceCapacity
        delete r.referenceCapacity
      }
      delete w.limits
      assert.equal(checksum(w),control)
    }
  }
})

test('Reference travel budget is conserved and only the completed chase leg is charged',()=>{
  assert.equal(legRatio(17.8/24,false),1)
  assert.ok(legRatio(0,true)>0)
  const w=rangeTrial(731,'AEtravel')
  const a=w.animals.find(b=>b.kind===7)
  Object.assign(a,{born:w.time-3*8760,lastWolfFix:{x:a.x-1,z:a.z},daily:3600,chasingAt:w.time-1})
  assert.equal(movementCost(w,a),legRatio(w.region.km,true))
  assert.equal(w.limits.stats.pursuitSteps,1)
  assert.equal(w.limits.stats.pursuitKm,w.region.km)
  w.time++
  assert.equal(movementCost(w,a),legRatio(0,false))
  assert.equal(w.limits.stats.pursuitSteps,1)
})

test('The control observer distinguishes pack prey from attacks on people',()=>{
  const w=rangeTrial(731,'AD')
  const a=w.animals.find(b=>b.kind===7)
  const spy=observeLimits(w,w.time)
  w.onWolfLeg(2,120,true,a)
  assert.equal(spy.census().pursuitSteps,0)
  w.onPursuePrey(a)
  w.time++
  w.onWolfLeg(1,150,false,a)
  w.time++
  w.onWolfLeg(1,100,false,a)
  assert.equal(spy.census().pursuitSteps,1)
  assert.equal(spy.census().pursuitKcal,150)
})

test('An observed hind can be passed over, without a ban when hungry or a global census',()=>{
  const w=rangeTrial(731,'AEhunt'),c=w.tribes[0]
  w.time=45*24
  c.food=2*c.size
  const p={hunger:10},a={uid:1,sex:1,born:-4*8760}
  assert.equal(passDeer(w,c,a,p),true)
  assert.equal(passDeer(w,c,a,{hunger:70}),false)
  assert.equal(c.deerSightings.length,1)
  w.time=195*24
  assert.equal(passDeer(w,c,a,p),false)
  for(let uid=2;uid<=6;uid++)passDeer(w,c,{...a,uid,sex:0},p)
  assert.equal(passDeer(w,c,a,p),true)
  passDeer(w,c,{...a,uid:7,born:w.time-180*24},p)
  assert.equal(passDeer(w,c,a,p),false)
  w.time+=31*24
  passDeer(w,c,a,p)
  assert.equal(c.deerSightings.length,1)
})

test('Extra habitat capacity creates no fish and empty water pays no catch',()=>{
  const w=rangeTrial(731,'AEfish'),r=w.fish[0]
  const before=r.available
  const caught=takeSession(w,r,'solo',1,1)
  assert.equal(caught,1)
  assert.equal(r.available,before-1)
  r.take(r.available)
  assert.equal(takeSession(w,r,'solo',1),0)
})

test('A half batch consumes fuel, processed calories and real pantry surplus',()=>{
  const w=rangeTrial(731,'AEstore'),c=w.tribes[0],p=w.people[0]
  Object.assign(c,{wood:5,fire:1,outlook:{gap:2,perPerson:2100}})
  Object.assign(p,{born:w.time-20*8760,tribe:c.id,x:c.x,z:c.z,energy:80})
  c.diet.stock.fill(0)
  c.diet.stock[0]=2100*c.size+1500
  c.diet.stock[3]=c.diet.stock[0]
  c.food=c.diet.stock[0]/2400
  const balance=energyBalance(w)
  preserve(w,c,[p])
  assert.equal(w.limits.stats.smallBatches,1)
  assert.equal(w.limits.stats.packedKcal,1500)
  assert.equal(totalKcal(c.diet.stock),2100*c.size)
  assert.ok(c.wood<5)
  assert.equal(energyBalance(w),balance)
})

test('The age schedule starts after six months. An early meal can only repay actual debt',()=>{
  const w=rangeTrial(731,'AEchild'),c=w.tribes[0],p=w.people[0]
  assert.deepEqual([.49,.5,.75,1,2].map(complement),[0,200,300,550,1000])
  Object.assign(p,{born:w.time-4380,tribe:c.id,x:c.x,z:c.z,hunger:3})
  const stock=totalKcal(c.diet.stock)
  childrenFirst(w,[p])
  assert.equal(w.limits.stats.earlyFeeds,1)
  assert.equal(stock-totalKcal(c.diet.stock),144)
  packMeal(w,p,c)
  assert.equal(totalKcal(p.provisions),200)
  assert.equal(stock-totalKcal(c.diet.stock),344)
})

test('An available backup can relieve a strained mother, but her infant takes priority',()=>{
  const w=rangeTrial(731,'AEcare'),c=w.tribes[0]
  const [p,m,q,b]=w.people
  for(const a of [p,m,q,b])Object.assign(a,{tribe:0,x:c.x,z:c.z,hunger:15})
  c.diet.stock.fill(0)
  Object.assign(p,{born:w.time-50,parents:[m.id],backup:q.id})
  Object.assign(m,{sex:1,hunger:65,lactatingUntil:w.time+24,youngest:p.id})
  Object.assign(q,{sex:1,lactatingUntil:w.time+24,youngest:b.id})
  b.born=w.time-40
  nurse(w,p,[m,q,b,p])
  assert.equal(w.limits.stats.helperKcal,0)
  w.time++
  b.fedAt=w.time
  nurse(w,p,[m,q,b,p])
  assert.ok(w.limits.stats.helperKcal>0)
  assert.equal(w.limits.stats.helperKcal,w.households.care.otherMilk)
  assert.equal(w.households.stats.cost,w.households.stats.milk/.8)
})

test('Combined study resumes with identical decisions and food balance',()=>{
  const w=rangeTrial(6648,'AE')
  for(let i=0;i<48;i++)tick(w)
  const restored=JSON.parse(JSON.stringify(w))
  for(let i=0;i<48;i++){tick(w);tick(restored)}
  assert.equal(checksum(w),checksum(restored))
  assert.equal(energyBalance(restored),0)
})


test('Only casts completing a real opening shift can use its first hour',()=>{
  const w=rangeTrial(731,'AEfish'),spy=dietObserver(w)
  const p=w.people[12],r=w.fish.find(t=>t.uid===p.work.uid)
  assert.equal(p.work.hours,1)
  w.time++
  const row={casts:1,eatenPlants:0,eatenMeat:0,eatenFish:0,driveCatch:0}
  w.onBankHour()
  w.onCast(p,{uid:-1})
  assert.throws(()=>spy.census(row))
  w.onCast(p,r)
  assert.equal(spy.census(row).bankHours,1)
  w.onCast(p,r)
  w.onBankHour()
  assert.throws(()=>spy.census({...row,casts:2}))
})


test('Saving and rewinding to the first hour retains each treatment and fishing limit',()=>{
  for(const arm of limitArms){
    const w=rangeTrial(731,arm)
    const t=Timeline.fresh(w)
    const initial=JSON.parse(t.first)
    tick(w)
    const history=Timeline.restore(t.snapshot())
    const restored=JSON.parse(history.first)
    assert.equal(history.origin.limits,arm)
    assert.deepEqual(restored.limits,initial.limits)
    assert.deepEqual(restored.fish,initial.fish)
    assert.deepEqual(restored,initial)
  }
})
