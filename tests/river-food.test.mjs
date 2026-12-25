import test from 'node:test'
import assert from 'node:assert/strict'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {energyBalance} from '../src/nutrition.js'
import {riverStudy,attempts,takeSession,linePit,rootLife,viableSplit,boarWeight,mealChoices} from '../src/riverFood.js'
import {herdOpportunity} from '../src/islandHerds.js'
import {residual} from '../src/reserves.js'

test('J and P match on the opening world, populations and decisions for all twelve seeds',()=>{
  for(const seed of studySeeds){
    const p=rangeTrial(seed,'P'),j=rangeTrial(seed,'J')
    assert.ok(!p.riverFood && j.riverFood && j.steward && j.lean)
    for(const k of ['time','people','groves','animals','fish','tribes','nutrition','region','seed','fertility'])
      assert.deepEqual(p[k],j[k],k)
  }
})
test('Fishing effort is seasonal, method-specific and never creates fish',()=>{
  const w=rangeTrial(731,'J'),r=w.fish[0]
  assert.equal(attempts(w,r,'solo'),2)
  w.time=225*24
  assert.equal(attempts(w,r,'solo'),4)
  assert.equal(attempts(w,r,'both'),9)
  r.amount=3
  const n=takeSession(w,r,'both',1)
  assert.ok(n>0 && n<=3)
  assert.equal(r.available+n,3)
  assert.equal(w.riverFood.stats.trapCatch,n)
  assert.equal(w.riverFood.stats.driveCatch,n)
  assert.equal(w.riverFood.stats.runCatch,n)
  assert.equal(takeSession(w,r,'solo',0),0)
})
test('Insulation has an expiry and a physical capacity and costs labor and wood once',()=>{
  const w={time:1,yearDays:365,riverFood:riverStudy()},a={stock:[0,0,0,2000]}
  const c={wood:1},p={energy:20}
  linePit(w,c,a,a.stock,p)
  assert.equal(rootLife(w,a),45)
  c.wood=3
  linePit(w,c,a,a.stock,p)
  linePit(w,c,a,a.stock,p)
  assert.deepEqual([p.energy,c.wood,w.riverFood.stats.pits],[15,2,1])
  assert.equal(rootLife(w,a),100)
  a.stock[3]=72000
  assert.ok(rootLife(w,a)<100 && rootLife(w,a)>45)
  w.time+=90*24
  assert.equal(rootLife(w,a),45)
})
test('A daughter group cannot split a child from their resident carer',()=>{
  const w={time:0,yearDays:365,riverFood:riverStudy()},c={size:12,food:30}
  const people=Array.from({length:12},(_,id)=>({id,born:-20*8760,hp:90,parents:[]}))
  const party=people.slice(0,6)
  people[5].born=-2*8760
  people[5].parents=[9]
  assert.ok(!viableSplit(w,c,people,party))
  people[5].guardian=3
  assert.ok(viableSplit(w,c,people,party))
  c.food=12
  assert.ok(!viableSplit(w,c,people,party))
})
test('Frail packs shift toward accessible boar but tiny piglets are discounted',()=>{
  const w={time:200*24,yearDays:365}
  assert.ok(boarWeight(w,{condition:.3},{kind:1,born:0},1)>1)
  assert.equal(boarWeight(w,{condition:.3},{kind:0,born:0},1),1)
  assert.ok(boarWeight(w,{condition:.3},{kind:1,born:w.time-24},1)<1)
  const dam={kind:0,yearDays:365,born:-4*8760,condition:1,canMate:()=>true}
  assert.ok(herdOpportunity({...w,riverFood:riverStudy()},dam,0)>herdOpportunity(w,dam,0))
  assert.equal(herdOpportunity({...w,riverFood:riverStudy()},dam,1),0)
})
test('Stalking continuity requires the same target and an immediately preceding hour',()=>{
  const w={riverFood:riverStudy(),time:12},p={work:{uid:4,at:11,action:'hunt'}}
  const options=[['hunt',1,'',{uid:4,profile:{risk:.3}}]]
  mealChoices(w,p,{food:0,size:8},options)
  assert.ok(options[0][1]>1)
  const value=options[0][1]
  w.time++
  mealChoices(w,p,{food:0,size:8},options)
  assert.equal(options[0][1],value)
})
test('Daily costs, storage, catch delivery and wolf consumption conserve energy',()=>{
  const w=rangeTrial(731,'J')
  for(let i=0;i<24*30;i++)tick(w)
  assert.equal(energyBalance(w),0)
  assert.ok(Math.abs(residual(w))<.01)
  assert.equal(w.steward.stats.troutKcal,119*w.tribes.reduce((n,c)=>n+c.ledger.caught,0))
})
