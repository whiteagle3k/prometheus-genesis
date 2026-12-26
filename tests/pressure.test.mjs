import test from 'node:test'
import assert from 'node:assert/strict'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {adaptationArms,limitArm} from '../src/bottlenecks.js'
import {Timeline} from '../src/timeline.js'
import {tick} from '../src/world.js'
import {checksum} from '../experiments/living-census.mjs'
import {visibleGame,rememberRisk,avoidRisk,hunterPreference,packPreference,recordSearch,dietShift} from '../src/foragingRisk.js'
import {breedPacks} from '../src/wolves.js'
import {packDay} from '../src/dynamics.js'
import {dist,clearPath,land} from '../src/island.js'

test('AJ uses identical AH founders on the 12 maps and independent switches',()=>{
  for(const seed of studySeeds){
    const ref=checksum(rangeTrial(seed,'AH'))
    for(const arm of adaptationArms){
      const w=rangeTrial(seed,arm)
      assert.equal(limitArm(w.limits),arm)
      for(const key of adaptationArms.slice(0,-1))
        assert.equal(w.adaptation[key.slice(2)],arm==='AJ'||arm===key)
      delete w.limits.adaptation
      delete w.adaptation
      assert.equal(checksum(w),ref)
    }
  }
})

test('All AJ variants retain their rules after restoring a timeline',()=>{
  for(const arm of adaptationArms){
    const w=rangeTrial(731,arm),t=Timeline.fresh(w)
    const initial=JSON.parse(t.first)
    tick(w)
    const restored=Timeline.restore(t.snapshot())
    assert.equal(restored.origin.limits,arm)
    assert.deepEqual(JSON.parse(restored.first),initial)
  }
})

test('Repeated observations cannot reroll the same sighting. Cover, night and distance decrease detection',()=>{
  const w=rangeTrial(731,'AJview'),p=w.people[0],before=w.seed
  const visit=(metres,wood,at)=>{
    w.time=at
    let n=0
    for(let i=0;i<5000;i++){
      const a={uid:i,x:0,z:0},patches=()=>wood?[{x:0,z:0,kind:8}]:[]
      const seen=visibleGame(w,p,a,metres/(1000*w.region.km),patches)
      assert.equal(seen,visibleGame(w,p,a,metres/(1000*w.region.km),patches))
      n+=Number(seen)
    }
    return n/5000
  }
  const base=visit(300,false,10)
  assert.ok(Math.abs(base-1/Math.E)<.025)
  assert.ok(visit(300,true,10)<base && visit(300,false,23)<base)
  assert.ok(visit(600,false,10)<base)
  assert.equal(w.seed,before)
})

test('Risk memory refreshes, expires and only diverts animals to reachable forage',()=>{
  const w=rangeTrial(731,'AJmemory'),c=w.tribes[0]
  const a={x:c.x,z:c.z,kind:1,dependent:()=>false,condition:1,pace:.5}
  const g=Array.from({length:24},(_,i)=>({x:c.x+8*Math.cos(i),z:c.z+8*Math.sin(i),browse:1}))
    .find(g=>land(g.x,g.z)&&clearPath(a,g))
  assert.ok(g)
  rememberRisk(w,a,c)
  assert.equal(a.dangerSites[0].until,w.time+26)
  rememberRisk(w,a,c)
  assert.equal(a.dangerSites.length,1)
  assert.equal(a.dangerSites[0].until,w.time+52)
  assert.equal(avoidRisk(w,a,()=>[]),false)
  a.condition=.5
  assert.equal(avoidRisk(w,a,()=>[g]),false)
  a.condition=1
  assert.equal(avoidRisk(w,a,()=>[g]),true)
  assert.ok(dist(a,c)>0 && dist(a,c)<=.501)
  w.time+=52
  assert.equal(avoidRisk(w,a,()=>[g]),false)
  assert.equal(a.dangerSites,undefined)
})

test('Hunters can pass an attended female. Hunger overrides restraint and wolf groups rank independently',()=>{
  const w=rangeTrial(731,'AJchoice'),c=w.tribes[0]
  const p={tribe:c.id,x:c.x,z:c.z,hunger:20}
  const dam={...p,kind:0,uid:7,sex:1,born:-4*8760,profile:{life:16}}
  const calf={...dam,uid:8,born:0,parents:[7],dependent:()=>true}
  c.food=3*c.size
  assert.equal(hunterPreference(w,p,dam,[calf]),0)
  assert.ok(hunterPreference(w,p,dam,[])>0)
  dam.pregnancy={due:w.time+24}
  assert.equal(hunterPreference(w,p,dam,[]),0)
  p.hunger=80
  assert.ok(hunterPreference(w,p,dam,[calf])>0)
  assert.ok(packPreference(w,calf,2)>packPreference(w,dam,2))
})

test('Repeated empty searches change the ranking of available alternatives only',()=>{
  const w=rangeTrial(731,'AJdiet'),p=w.people[0]
  p.energy=80;p.thirst=20
  const options=[['fish',1],['hunt',1,'',{kind:2}],['forage',1],['sleep',1],['hunt',1,'',{kind:0}]]
  for(let i=0;i<40;i++){recordSearch(w,p,null);recordSearch(w,p,null);w.time++}
  assert.equal(p.fieldSearch.checks,40)
  dietShift(w,p,options)
  assert.ok(options.slice(0,3).every(o=>o[1]>1))
  assert.ok(options.slice(3).every(o=>o[1]===1))
  for(let uid=0;uid<20;uid++){recordSearch(w,p,{uid});w.time++}
  const restored=[['fish',1]]
  dietShift(w,p,restored)
  assert.equal(restored[0][1],1)
})

test('Pack stress requires poor condition and poor recent encounters and reverses with recovery',()=>{
  const w=rangeTrial(731,'AJpack'),wolves=w.animals.filter(a=>a.kind===7)
  const wolf=wolves[0],r=w.ranges.packs[wolf.pack],byId=new Map([[wolf.uid,wolf]])
  r.encounters=.1
  wolf.condition=1
  packDay(w,[wolf],byId)
  assert.equal(r.scarce,false)
  wolf.condition=.55
  for(let i=0;i<7;i++){r.searches=10;packDay(w,[wolf],byId)}
  assert.equal(r.scarce,true)
  wolf.condition=1
  for(let i=0;i<7;i++){r.searches=r.contacts=10;packDay(w,[wolf],byId)}
  assert.equal(r.scarce,false)
})

test('Pack stress can defer a mating proposal without removing a pregnancy or rerolling',()=>{
  function trial(scarce){
    const w=rangeTrial(731,'AJpack'),pair=w.animals.filter(a=>a.kind===7).slice(0,2)
    const [male,female]=pair
    for(const a of pair){
      a.born=-5*8760
      a.partner=a===male?female.uid:male.uid
    }
    const r=w.ranges.packs[male.pack]
    r.scarce=scarce
    r.recentCondition=.5
    let accepted=0
    for(let i=0;i<100;i++){
      w.packs.seed=1950+i
      delete female.mate
      delete male.approach
      breedPacks(w,pair)
      if(female.mate===male.uid)accepted++
      assert.ok(!female.pregnancy)
    }
    return {accepted,deferred:w.adaptation.stats.missedLitters,seed:w.packs.seed}
  }
  const stressed=trial(true),normal=trial(false)
  assert.equal(stressed.seed,normal.seed)
  assert.ok(stressed.deferred>0 && stressed.accepted>0)
  assert.equal(stressed.accepted+stressed.deferred,normal.accepted)
})
