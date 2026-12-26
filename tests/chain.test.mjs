import test from 'node:test'
import assert from 'node:assert/strict'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {chainArms,limitArm} from '../src/bottlenecks.js'
import {Timeline} from '../src/timeline.js'
import {tick} from '../src/world.js'
import {checksum} from '../experiments/living-census.mjs'
import {edibleKg,portableKg,fieldMeatKcal} from '../src/calibration.js'
import {newDietMemory,recordMeal} from '../src/winterDiet.js'
import {pantry} from '../src/nutrition.js'
import {reportKill,recallKill} from '../src/annual.js'
import {seekHelp} from '../src/exchange.js'
import {canEat,metabolicHour,mealCapacity} from '../src/reserves.js'
import {observeChain} from '../experiments/provision-chain.mjs'

test('AG keeps the same AF world on each map, including the calendar',()=>{
  for(const seed of studySeeds){
    const ref=checksum(rangeTrial(seed,'AF'))
    for(const arm of chainArms){
      const w=rangeTrial(seed,arm)
      assert.equal(w.yearDays,365)
      assert.equal(limitArm(w.limits),arm)
      for(const key of chainArms.slice(0,-1))
        assert.equal(w.chain[key.slice(2)],arm==='AG'||key===arm)
      assert.equal(!!w.expeditions,w.chain.haul)
      for(const c of w.tribes){
        assert.equal(!!c.diet.proteinLimit,w.chain.diet)
        delete c.diet.proteinLimit
      }
      delete w.limits.chain
      delete w.chain
      delete w.expeditions
      assert.equal(checksum(w),ref)
    }
  }
})

test('All AG rule sets survive rewind',()=>{
  for(const arm of chainArms){
    const w=rangeTrial(731,arm),t=Timeline.fresh(w)
    const initial=JSON.parse(t.first)
    tick(w)
    const restored=Timeline.restore(t.snapshot())
    assert.equal(restored.origin.limits,arm)
    assert.deepEqual(JSON.parse(restored.first),initial)
  }
})

test('Human dressing is specific to deer and boar and leaves carnivore yield intact',()=>{
  const w=rangeTrial(731,'AGyield'),ref=rangeTrial(731,'AF')
  for(const kind of [0,1,2]){
    const a=w.animals.find(a=>a.kind===kind)
    assert.equal(edibleKg(w,a),edibleKg(ref,a))
    assert.equal(portableKg(w,a),kind===2?edibleKg(w,a):edibleKg(w,a,true)/2)
    assert.equal(portableKg(ref,a),edibleKg(ref,a))
  }
})

test('Diet limits discount only the new excess and are inherited by daughter camps',()=>{
  const d=pantry(rangeTrial(731,'AGdiet').tribes[0].diet)
  assert.equal(recordMeal(d,[0,1000,0]),200)
  assert.equal(recordMeal(d,[1000,0,0]),0)
  assert.equal(recordMeal(d,[0,1000,0]),100)
  assert.equal(d.mix.kcal,3000)
  assert.equal(d.unusedProtein,300)
  assert.equal(recordMeal({mix:newDietMemory()},[0,1000,0]),0)
})

test('Only eligible helpers hear a kill report. Expired sites are dropped',()=>{
  const w=rangeTrial(731,'AGhaul'),c=w.tribes[0]
  const person=()=>({...w.people[0],x:c.x,z:c.z,tribe:0,born:w.time-20*8760,
    load:0,energy:85,stamina:85,hunger:20,thirst:20,ill:false,due:null,errand:null,trek:null,returning:false})
  const p=person(),q=person(),child={...person(),born:w.time-14*8760},busy={...person(),errand:{}}
  const site={x:p.x,z:p.z,uid:999,available:50,expires:w.time+24}
  reportKill(w,p,site,[p,child,busy,q])
  assert.equal(q.killSite.porter,true)
  assert.ok(!child.killSite && !busy.killSite)
  w.time+=24
  assert.equal(recallKill(w,q,c,8),undefined)
  assert.equal(q.killSite,null)
})

test('Larger wolf meal caps do not add energy or lower the cost of movement',()=>{
  function wolf(arm){
    const w=rangeTrial(731,arm),a=w.animals.find(a=>a.kind===7)
    a.born=w.time-2*8760
    a.genes.size=.5
    metabolicHour(w,a,null,[a])
    a.meal=7
    return a
  }
  const a=wolf('AGwolf'),b=wolf('AF')
  assert.equal(a.kcal,b.kcal)
  assert.equal(a.daily,b.daily)
  assert.equal(a.gutKcal,9*fieldMeatKcal)
  assert.equal(mealCapacity(b),7)
  assert.ok(canEat(a) && !canEat(b))
  a.meal=9
  assert.ok(!canEat(a))
})

test('Emergency couriers recheck trusted but stale information without remote delivery',()=>{
  function request(arm,age,ally){
    const w=rangeTrial(731,arm),c=w.tribes[0]
    w.time=100*24
    c.outlook={...c.outlook,recent:.6}
    c.water=20
    c.contacts={1:{at:w.time-72,asked:w.time-30,x:c.x,z:c.z}}
    c.provisionNews={1:{at:w.time-age,surplus:false}}
    if(ally)w.alliances.ties['0/1']={until:w.time+48}
    const people=w.people.slice(0,2).map(p=>({...p,tribe:0,born:-20*8760,parents:[],
      load:0,flask:0,hunger:20,thirst:20,energy:90,stamina:90,hp:100,x:c.x,z:c.z,due:null}))
    const before=w.exchange.stats.delivered
    seekHelp(w,c,people,()=>{},.5)
    assert.equal(w.exchange.stats.delivered,before)
    return people.some(p=>p.errand?.relief)
  }
  assert.equal(request('AGaid',72,true),true)
  assert.equal(request('AGaid',12,true),false)
  assert.equal(request('AGaid',72,false),false)
  assert.equal(request('AF',72,true),false)
})

test('The external chain observer does not perturb AF state or random draws',()=>{
  function run(trace){
    const w=rangeTrial(731,'AF')
    w.onStrike=()=>{}
    const observer=trace?observeChain(w):null
    for(let i=0;i<48;i++){
      tick(w)
      if(w.time%24===0)observer?.day()
    }
    observer?.census()
    return checksum(w)
  }
  assert.equal(run(true),run(false))
})
