import test from 'node:test'
import assert from 'node:assert/strict'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {checksum} from '../experiments/living-census.mjs'
import {growBrowse} from '../src/foodWeb.js'
import {milkCapacity,nurse} from '../src/households.js'
import {herdCapacity} from '../src/islandHerds.js'
import {feedPack,balance} from '../src/wolves.js'
import {Carcass} from '../src/resources.js'
import {fieldMeatKcal} from '../src/calibration.js'
import {attempts,spawningRun,takeSession,troutPortion} from '../src/riverFood.js'

test('Z pairs identical founders, map and pregnancies while replacing only fish and study settings',()=>{
  for(const s of studySeeds){
    const y=rangeTrial(s,'Y'),z=rangeTrial(s,'Z')
    assert.ok(z.fish.some(r=>r.grayling) && z.fish.some(r=>!r.grayling))
    for(const [i,r] of z.fish.entries()){
      const old=y.fish[i]
      assert.equal(r.uid,old.uid)
      assert.ok(Math.abs(r.amount/r.capacity-old.amount/old.capacity)<=.5/r.capacity)
      assert.ok(Math.abs(r.capacity*(r.grayling?.35:.1875)/r.ha-40)<.2)
    }
    z.fish=y.fish
    for(const k of ['balance','overlapTest','nursingQueue','lactation'])delete z[k]
    z.range.mode='Y'
    assert.equal(checksum(z),checksum(y))
  }
})

test('Dormant forage uses actual growth and winter deficits limit next breeding',()=>{
  const w=rangeTrial(731,'Z'),g=w.groves[0]
  g.dormant=36
  const prior=w.fieldwork.winterGrowth
  growBrowse(w,g)
  assert.ok(g.dormant>36)
  assert.ok(Math.abs(g.dormant-36-(w.fieldwork.winterGrowth-prior))<1e-8)
  for(let i=0;i<500;i++)growBrowse(w,g)
  assert.equal(g.dormant,45)
  const k=herdCapacity(w,0,.7)
  w.balance.winterCoverage=.5
  assert.equal(herdCapacity(w,0,.7),k/2)
})

test('Supply adapts over days to distinct dependants, retries do not duplicate demand',()=>{
  const w={time:0,lactation:{}},m={hunger:20},a={id:1},b={id:2}
  for(;w.time<24;w.time++){
    assert.equal(milkCapacity(w,m,a,26),30)
    assert.equal(milkCapacity(w,m,a,26),30)
    assert.equal(milkCapacity(w,m,b,26),30)
  }
  assert.ok(Math.abs(m.supply.demand-52)<1e-8)
  const higher=milkCapacity(w,m,a,25)
  assert.ok(higher>30 && higher<52)
  m.hunger=80
  assert.ok(milkCapacity(w,m,a,25)<higher)
  m.reserve=m.fatLimit=100
  assert.equal(milkCapacity(w,m,a,25),higher)
  w.time+=24*60
  assert.equal(milkCapacity(w,m,a,25),30)
})

test('A wet nurse pays for all milk including the second child and keeps the first claim for her own',()=>{
  const w=rangeTrial(731,'Z'), c=w.tribes[0]
  const m=w.people.find(a=>!a.tribe && a.sex && w.time-a.born>=18*8760)
  const [a,b]=w.people.filter(p=>!p.tribe && p!==m)
  Object.assign(m,{x:c.x,z:c.z,hunger:20,youngest:a.id,lactatingUntil:w.time+240})
  for(const p of [a,b])Object.assign(p,{x:c.x,z:c.z,born:w.time-30,parents:p===a?[m.id]:[],guardian:m.id})
  for(let i=0;i<120;i++,w.time++){
    m.hunger=20
    a.hunger=b.hunger=22/48
    const party=[m,a,b]
    nurse(w,b,party)
    nurse(w,a,party)
    assert.equal(m.milkUsed,22)
    for(const retry of w.nursingQueue.splice(0))retry()
    assert.ok(m.milkUsed<=44)
  }
  assert.ok(w.lactation.extra>0)
  assert.equal(w.households.stats.milk,120*22+w.households.care.otherMilk)
  assert.equal(w.households.stats.cost,w.households.stats.milk/.8)
})

test('Paired drives debit live fish and follow the local spawning window',()=>{
  const w=rangeTrial(731,'Z'),g=w.fish.find(r=>r.grayling),t=w.fish.find(r=>!r.grayling)
  assert.ok(spawningRun(w,g) && !spawningRun(w,t))
  assert.equal(troutPortion(w,g).kcal,223)
  const n=g.available
  const cap=attempts(w,g,'drive')
  assert.ok(cap>attempts(w,g,'solo'))
  const caught=takeSession(w,g,'drive',2)
  assert.equal(n-g.available,caught)
  assert.equal(caught,cap)
  assert.equal(caught,w.balance.graylingRun)
  w.time=214*24
  assert.ok(!spawningRun(w,g) && spawningRun(w,t))
  g.amount=1
  assert.equal(takeSession(w,g,'both',2),1)
  assert.equal(takeSession(w,g,'both',2),0)
  assert.equal(g.amount,0)
})

test('Attending wolves share finite carrion by relative hunger with separate energy accounting',()=>{
  const w=rangeTrial(731,'Z')
  const [a,b]=w.animals.filter(a=>a.kind===7)
  for(const p of [a,b])Object.assign(p,{normal:50000,kcal:30000,daily:3600,meal:0})
  b.kcal=12000
  const prey=w.animals.find(p=>p.kind===0)
  for(const origin of ['natural','wolf']){
    const c=new Carcass(w,prey,1,origin)
    w.carcasses.push(c)
    const start=b.kcal
    assert.equal(feedPack(w,[a,b],c),1)
    assert.equal(b.kcal-start,origin==='natural'?1040:fieldMeatKcal)
    assert.equal(a.kcal,30000)
    assert.equal(feedPack(w,[a,b],c),0)
    assert.equal(balance(w,origin),0)
  }
  assert.equal(w.balance.leanKg,1)
  assert.equal(w.links.wolves.eaten,1040+fieldMeatKcal)
})
