import test from 'node:test'
import assert from 'node:assert/strict'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {checksum} from '../experiments/living-census.mjs'
import {gatherHour} from '../src/gathering.js'
import {expenditure,spend,deliver} from '../src/nutrition.js'
import {checkCare,nurse} from '../src/households.js'
import {herdOpportunity} from '../src/islandHerds.js'
import {fish} from '../src/harvest.js'
import {rangeMove} from '../src/territory.js'

test('Y changes no founder, resource, pregnancy, map, or seed on any island',()=>{
  for(const seed of studySeeds){
    const y=rangeTrial(seed,'Y')
    assert.ok(Object.values(y.returns).every(v=>v===0))
    y.range.mode='X'
    delete y.returns
    assert.equal(checksum(y),checksum(rangeTrial(seed,'X')))
  }
})

test('A small root portion occupies one quarter and only that quarter is surcharged',()=>{
  const w=rangeTrial(731,'Y'),c=w.tribes[0]
  const p=w.people.find(a=>!a.tribe && w.time-a.born>=18*8760)
  Object.assign(p,{action:'forage',x:c.x,z:c.z})
  const site={x:c.x,z:c.z,uid:24,kind:3,available:.05,
    harvest(w,n){assert.equal(n,.05);this.available=0;return n}}
  assert.equal(gatherHour(w,p,site),.05)
  assert.equal(p.digTicks,1)
  assert.equal(w.returns.digTicks,1)
  w.time++
  const base=expenditure(w,p,0,1)
  const extra=Math.round((Math.round(4.54*p.body.mass)-base)/4)
  const cost=expenditure(w,p,1,1)
  spend(w,c,p,1,1)
  assert.equal(w.foodAccess.digExpense,extra)
  assert.equal(p.lastKcal,cost+extra)
  w.time++
  spend(w,c,p,0,1)
  assert.equal(p.lastKcal,base)
})

test('The sensitivity credit cannot pay for walking or apply twice to the same allowance',()=>{
  const w=rangeTrial(731,'X'),c=w.tribes[0]
  w.overlapTest={included:0}
  w.timedDig={adultTicks:0}
  const p=w.people.find(a=>!a.tribe && w.time-a.born>=18*8760)
  Object.assign(p,{action:'forage',digTicks:4})
  for(let i=0;i<8;i++){
    p.dugAt=w.time++
    const base=expenditure(w,p,2,1)
    spend(w,c,p,2,1)
    assert.ok(p.lastKcal>=base)
  }
  assert.ok(w.overlapTest.included>0 && w.foodAccess.digExpense>0)
  assert.equal(p.includedDig,0)
  assert.equal(w.timedDig.adultTicks,32)
  assert.equal(w.overlapTest.included+w.foodAccess.digExpense,
    8*(Math.round(4.54*p.body.mass)-expenditure(w,p,0,1)))
})

test('The new birth season preserves integrated opportunity under constant exposure',()=>{
  const w={yearDays:365,returns:{},shortfall:{},time:0}
  const dam={kind:1,condition:1,born:-4*8760,canMate:()=>true}
  let spring=0,all=0
  for(let d=0;d<365;d++){
    w.time=24*d
    const hazard=-Math.log1p(-herdOpportunity(w,dam,0))
    all+=hazard
    if((d+114)%365<92)spring+=hazard
  }
  assert.ok(Math.abs(spring/all-.574)<1e-10)
  assert.ok(Math.abs(Math.exp(-all)-.1)<1e-10)
})

test('A relief nurse must be local and able to feed, and changes no parent',()=>{
  const w=rangeTrial(731,'Y'),c=w.tribes[0]
  const [m,q]=w.people.filter(a=>a.tribe===0 && a.sex && w.time-a.born>=18*8760)
  const p=w.people.find(a=>!a.tribe && a!==m && a!==q)
  Object.assign(p,{parents:[m.id],born:w.time-6,hunger:30,x:c.x,z:c.z})
  Object.assign(m,{died:w.time})
  Object.assign(q,{x:c.x+10,z:c.z,youngest:null,hunger:10,ill:false,lactatingUntil:w.time+24})
  const group=[q,p]
  checkCare(w,p,group)
  assert.equal(p.relief,undefined)
  q.x=c.x
  checkCare(w,p,group)
  assert.equal(p.relief,q.id)
  nurse(w,p,group)
  assert.equal(w.returns.careFeeds,30)
  assert.equal(w.households.stats.cost,37.5)
  assert.deepEqual(p.parents,[m.id])
  q.ill=true
  checkCare(w,p,group)
  assert.equal(p.relief,undefined)
})

test('A second catch consumes fresh stock and two hours, and the combined load is delivered once',()=>{
  const w=rangeTrial(731,'Y'),p=w.people[0],r=w.fish[0],c=w.tribes[p.tribe]
  Object.assign(p,{x:r.x,z:r.z,action:'fish',load:.375,cargo:'fish',catchKcal:238,
    fishingAgain:{uid:r.uid,until:w.time+2}})
  p.skills.spear=1
  w.weather=0
  r.amount=r.capacity
  const remaining=r.available
  fish(w,p,r,()=>{})
  assert.equal(r.available,remaining)
  assert.equal(p.catchKcal,238)
  w.time++
  fish(w,p,r,()=>{})
  const n=remaining-r.available
  assert.ok(n>0)
  assert.equal(p.catchKcal,238+119*n)
  assert.equal(w.returns.repeatCasts,1)
  assert.equal(p.fishingAgain,undefined)
  const before=c.diet.delivered[2]
  deliver(c,p)
  assert.equal(c.diet.delivered[2]-before,238+119*n)
  assert.equal(p.load,0)
  assert.equal(p.catchKcal,undefined)
})

test('A hungry wolf can scout after low contact without knowing the location of distant animals',()=>{
  const w=rangeTrial(731,'Y')
  const a=w.animals.find(b=>b.kind===7),r=w.ranges.packs[a.pack]
  w.animals=[a]
  r.encounters=.1
  a.condition=.55
  a.dest=null
  const pos=[a.x,a.z]
  rangeMove(w,a,true)
  assert.equal(w.returns.scouts,1)
  assert.deepEqual([a.x,a.z],pos)
  assert.ok(Number.isFinite(a.dest.x))
})

test('An older ward can receive only the remainder after a younger infant eats',()=>{
  const w=rangeTrial(731,'Y'),c=w.tribes[0]
  const q=w.people.find(a=>!a.tribe && a.sex && w.time-a.born>=18*8760)
  const [ward,own]=w.people.filter(a=>!a.tribe && a!==q)
  Object.assign(q,{x:c.x,z:c.z,hunger:20,ill:false,youngest:own.id,lactatingUntil:w.time+24})
  Object.assign(ward,{x:c.x,z:c.z,parents:[],born:w.time-200,hunger:40,guardian:q.id})
  Object.assign(own,{x:c.x,z:c.z,parents:[q.id],born:w.time-100,hunger:22/48})
  const group=[ward,q,own]
  w.nursingQueue=[]
  nurse(w,ward,group)
  assert.equal(w.nursingQueue.length,1)
  assert.equal(w.households.stats.milk,0)
  nurse(w,own,group)
  assert.equal(q.milkUsed,22)
  w.nursingQueue.shift()()
  assert.equal(q.milkUsed,30)
  assert.equal(w.households.care.otherMilk,8)
  assert.equal(w.households.stats.cost,37.5)
  assert.equal(own.hunger,0)
})
