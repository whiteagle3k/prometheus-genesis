import test from 'node:test'
import assert from 'node:assert/strict'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {checksum} from '../experiments/living-census.mjs'
import {markHunt,precaution,trapEffort,chooseReach} from '../src/competition.js'
import {disturbed,occupiedCamps} from '../src/disturbance.js'
import {takeSession} from '../src/riverFood.js'
import {nurse} from '../src/households.js'

test('Shared hunting grounds preserve every Z founding state',()=>{
  for(const seed of studySeeds){
    const base=rangeTrial(seed,'Z'),w=rangeTrial(seed,'AA')
    delete w.competition
    delete w.reliefFirst
    w.range.mode='Z'
    assert.equal(checksum(w),checksum(base))
  }
})

test('Only independent, nearby survivors of the same species learn about the strike',()=>{
  for(const kind of [0,1]){
    const w=rangeTrial(731,'AA'),c=w.tribes[0]
    const make=()=>({kind,x:c.x,z:c.z,dependent:()=>false})
    const a=make(),b=make(),far={...make(),x:c.x+2/w.region.km}
    const calf={...make(),dependent:()=>true},other={...make(),kind:1-kind}
    w.animals=[a,b,far,calf,other]
    markHunt(w,a,true)
    assert.equal(b.waryUntil,w.time+(kind?26:144))
    for(const animal of [a,far,calf,other])assert.equal(animal.waryUntil,undefined)
    assert.equal(w.competition.alarmed,1)
  }
})

test('Night access keeps hearths protected and does not change ungulate avoidance',()=>{
  const w=rangeTrial(731,'AA')
  w.time=1
  const sites=occupiedCamps(w),c=sites[0],edge={...c,x:c.x+c.radius-1}
  assert.ok(disturbed(sites,c,7))
  assert.ok(!disturbed(sites,edge,7))
  assert.ok(disturbed(sites,edge,1))
  w.time=12
  assert.ok(disturbed(occupiedCamps(w),edge,7))
})

test('Earlier requests require both loss of income and a seasonal risk window',()=>{
  const w=rangeTrial(731,'AA'),c={outlook:{recent:.97}}
  for(const d of [0,44,45,244,245,364,365]){
    w.time=d*24
    assert.equal(precaution(w,c),d<45 || d>=245)
    assert.equal(precaution(w,{outlook:{recent:1}}),false)
    assert.equal(precaution({},c),false)
  }
})

test('Checking a weir spends accumulated effort once and respects stock and load',()=>{
  const w=rangeTrial(731,'AA'),r=w.fish.find(r=>r.grayling)
  r.barrier={checked:w.time,until:w.time+72,camp:0}
  assert.equal(trapEffort(w,r),0)
  w.time+=24
  const n=r.available
  assert.ok(trapEffort(w,r)>0 && trapEffort(w,r)<=n*.15)
  assert.equal(takeSession(w,r,'both',2,2),2)
  assert.equal(n-r.available,2)
  assert.equal(trapEffort(w,r),0)
  assert.equal(w.competition.trapHours,24)
  w.time+=48
  assert.equal(trapEffort(w,r),0)
  assert.equal(chooseReach(w,r,r,1,()=>false),undefined)
  assert.equal(chooseReach(w,r,w.tribes[0],1,q=>q===r),r)
})

test('A weaned-in-part child can draw on two remaining allowances without minting milk',()=>{
  const w=rangeTrial(731,'AA'),c=w.tribes[0]
  const [a,b]=w.people.filter(p=>!p.tribe && p.sex && w.time-p.born>=18*8760)
  const p=w.people.find(p=>!p.tribe && p!==a && p!==b)
  for(const donor of [a,b])Object.assign(donor,{x:c.x,z:c.z,hunger:20,youngest:null,
    lactatingUntil:w.time+240,milkAt:w.time,milkUsed:25})
  Object.assign(p,{x:c.x,z:c.z,born:w.time-8760,parents:[],guardian:a.id,hunger:1})
  nurse(w,p,[a,b,p])
  assert.equal(w.reliefFirst.multiHours,1)
  assert.equal(w.households.care.otherMilk,10)
  assert.equal(w.households.stats.cost,10/.8)
  for(const donor of [a,b])assert.equal(donor.milkUsed,30)
})
