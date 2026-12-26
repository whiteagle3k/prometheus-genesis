import test from 'node:test'
import assert from 'node:assert/strict'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {habitatArms,limitArm} from '../src/bottlenecks.js'
import {Timeline} from '../src/timeline.js'
import {tick} from '../src/world.js'
import {checksum} from '../experiments/living-census.mjs'
import {feedingUnits,graze} from '../src/foodWeb.js'
import {herdOpportunity} from '../src/islandHerds.js'
import {mastYield,edibleKg,fieldMeatKcal} from '../src/calibration.js'
import {storeFood} from '../src/nutrition.js'
import {contested,shiftRange} from '../src/habitat.js'
import {clearPath,dist,land} from '../src/island.js'

test('AH arms share AG founders, stocks, seed and clock on every map',()=>{
  for(const seed of studySeeds){
    const ref=checksum(rangeTrial(seed,'AG'))
    for(const arm of habitatArms){
      const w=rangeTrial(seed,arm)
      assert.equal(limitArm(w.limits),arm)
      for(const key of habitatArms.slice(0,-1))
        assert.equal(w.habitat[key.slice(2)],arm==='AH'||key===arm)
      delete w.limits.habitat
      delete w.habitat
      assert.equal(checksum(w),ref)
    }
  }
})

test('All habitat rules survive rewind',()=>{
  for(const arm of habitatArms){
    const w=rangeTrial(731,arm),t=Timeline.fresh(w)
    const initial=JSON.parse(t.first)
    tick(w)
    const restored=Timeline.restore(t.snapshot())
    assert.equal(restored.origin.limits,arm)
    assert.deepEqual(JSON.parse(restored.first),initial)
  }
})

test('Small boar consume finite forage and must reach first breeding mass',()=>{
  const w=rangeTrial(731,'AHherd'),c=w.tribes[0]
  const dam={...c,kind:1,born:w.time-8760,condition:1,body:.9,sex:1,canMate:()=>true}
  const kg=edibleKg(w,dam,true)
  assert.ok(kg<30)
  const patch={x:c.x,z:c.z,browse:1}
  assert.equal(herdOpportunity(w,dam,0),0)
  assert.equal(w.habitat.stats.lightSows,1)
  assert.equal(graze(w,dam,[patch]),1)
  assert.equal(patch.browse,1-(kg/80)**.75)
  dam.born-=8760
  assert.ok(herdOpportunity(w,dam,0)>0)
  assert.equal(herdOpportunity(w,dam,1),0)
  assert.equal(feedingUnits(rangeTrial(731,'AG'),dam),1)
})

test('A seasonal shift requires better reachable food and changes home only after travel',()=>{
  const w=rangeTrial(731,'AHmove'),c=w.tribes[0]
  w.time=6*24
  const a={x:c.x,z:c.z,home:{x:c.x,z:c.z},uid:1,herd:1,dependent:()=>false,pace:1}
  const goal=Array.from({length:16},(_,i)=>({x:c.x+9*Math.cos(i),z:c.z+9*Math.sin(i),browse:1,available:0}))
    .find(g=>land(g.x,g.z)&&clearPath(a,g))
  assert.ok(goal)
  const local=()=>[{x:c.x,z:c.z,browse:1,available:0},goal]
  assert.equal(shiftRange(w,a,local),false)
  goal.browse=3
  assert.equal(shiftRange(w,a,local),true)
  assert.equal(dist(a.home,c),0)
  assert.ok(dist(a,goal)>1.5)
  for(let i=0;i<36 && a.shift;i++){w.time++;shiftRange(w,a,local)}
  assert.equal(w.habitat.stats.arrivals,1)
  assert.ok(dist(a.home,goal)<1.5)
  w.time=13*24
  assert.equal(shiftRange(w,a,local),false)
  assert.equal(w.habitat.stats.departures,1)
})

test('Mast amplitude is stable within a year, with no crop in a failed year',()=>{
  const w=rangeTrial(731,'AHflora'),f=w.calibration
  f.mast=false
  assert.equal(mastYield(w),0)
  f.mast=true
  const before=f.seed
  const values=new Set()
  for(f.years=1;f.years<=27;f.years++){
    const yieldKg=mastYield(w)
    assert.equal(mastYield(w),yieldKg)
    values.add(yieldKg)
  }
  assert.deepEqual(values,new Set([.053,.339]))
  assert.equal(f.seed,before)
  w.habitat.flora=false
  assert.equal(mastYield(w),.196)
})

test('Each additional batch pays labour, firewood and preparation losses once',()=>{
  const w=rangeTrial(731,'AHstore'),c=w.tribes[0],n=w.habitat.stats
  const helpers=Array.from({length:4},()=>({x:c.x,z:c.z,tribe:c.id,born:-20*8760,energy:50,stamina:60}))
  helpers[1].ill=true
  c.wood=4
  c.fire=10
  c.diet.stock.fill(0)
  c.diet.stock[1]=100*fieldMeatKcal
  c.diet.dried=0
  const original=c.diet.stock[1]+c.diet.waste[1]
  storeFood(w,c,helpers,0)
  assert.equal(c.wood,1)
  assert.equal(n.extraBatches,2)
  assert.deepEqual(helpers.map(p=>p.energy),[46,50,46,46])
  assert.equal(c.diet.stock[6],12*fieldMeatKcal*.9)
  storeFood(w,c,helpers,0)
  assert.equal(c.diet.stock[1]+c.diet.waste[1],original)
  assert.equal(n.extraBatches,2)
})

test('Predator competition is local, with urgency overrides for each side',()=>{
  const w=rangeTrial(731,'AHspace'),c=w.tribes[0]
  const p={x:c.x,z:c.z,hunger:35,action:'hunt'},a={x:c.x,z:c.z,kind:7,condition:.8}
  assert.equal(contested(w,p,c,[a],false),true)
  assert.equal(contested(w,a,c,[p],true),true)
  p.hunger=80
  a.condition=.3
  assert.equal(contested(w,p,c,[a],false),false)
  assert.equal(contested(w,a,c,[p],true),false)
  a.condition=.9
  p.action='sleep'
  assert.equal(contested(w,a,c,[p],true),false)
  p.action='hunt'
  p.x+=20
  assert.equal(contested(w,a,c,[p],true),false)
})
