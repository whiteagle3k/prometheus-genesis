import test from 'node:test'
import assert from 'node:assert/strict'
import { annualIsland } from '../src/annualPersistence.js'
import { tick } from '../src/world.js'
import { Carcass, hydrate } from '../src/resources.js'
import { DAY, yearHours } from '../src/species.js'
import { balance, feedPack, takeMeat } from '../src/wolves.js'
import { residual, metabolicHour } from '../src/reserves.js'
import { fieldMeatKcal } from '../src/calibration.js'
import { startWolfResilience, markCarcass, movementCost, handleCarcass } from '../src/wolfResilience.js'

function setup() {
  const w=annualIsland(6648,'seasonal')
  w.resilience={wolves:true}
  startWolfResilience(w)
  const a=w.animals.find(b=>b.kind===7)
  return {w,a,range:w.ranges.packs[a.pack]}
}

test('Old wolves keep the same reference costs and no new counters',()=>{
  const w=annualIsland(6648,'seasonal')
  const a=w.animals.find(b=>b.kind===7)
  startWolfResilience(w)
  assert.equal(w.resilience,undefined)
  assert.equal(movementCost(w,a),1)
  assert.equal(a.lastWolfFix,undefined)
})

test('Wolf movement charges displacement and recovers the field reference at 17.8 km per day',()=>{
  const {w,a}=setup()
  assert.equal(movementCost(w,a),9.9/15.8)
  assert.equal(w.resilience.pack.restingHours,1)
  a.x+=17.8/DAY/w.region.km
  assert.ok(Math.abs(movementCost(w,a)-1)<1e-10)
  a.z+=4/w.region.km
  assert.ok(movementCost(w,a)>1)
  assert.equal(w.resilience.pack.trailHours,2)
  a.born=w.time-yearHours(w)+1
  assert.equal(movementCost(w,a),1)
})

test('A pack can return for a later meal only while its kill is accessible',()=>{
  const {w,a,range}=setup()
  const meat=new Carcass(w,{x:a.x,z:a.z,uid:99999,kind:0,adult:()=>true},50,'wolf')
  w.carcasses.push(meat)
  markCarcass(w,a,meat)
  assert.equal(meat.expires,w.time+5*DAY)
  assert.equal(w.resilience.pack.ungulateKills,1)
  w.time++
  metabolicHour(w,a,null,[a])
  const initial=a.kcal
  assert.ok(handleCarcass(w,a,[a],feedPack))
  const kg=w.resilience.pack.recoveredKg
  assert.ok(kg>0)
  assert.equal(initial+fieldMeatKcal*kg,a.kcal)
  assert.equal(meat.available,50-kg)
  assert.equal(balance(w,'wolf'),0)
  assert.equal(takeMeat(w,meat,50,'human'),50-kg)
  assert.equal(balance(w,'wolf'),0)
  assert.equal(handleCarcass(w,a,[a],feedPack),false)
  assert.equal(range.mealSite,undefined)
  assert.equal(w.resilience.pack.recoveredKg,kg)
})

test('A distant carcass cannot feed remotely, reset its clock, or duplicate food',()=>{
  const {w,a,range}=setup()
  const meat=new Carcass(w,{x:a.x,z:a.z,uid:99888,kind:1,adult:()=>true},30,'wolf')
  w.carcasses.push(meat)
  markCarcass(w,a,meat)
  a.x+=4
  assert.ok(handleCarcass(w,a,[a],()=>assert.fail('Remote feeding')))
  w.time=meat.expires
  assert.equal(handleCarcass(w,a,[a],()=>assert.fail('Expired meal')),false)
  assert.equal(range.mealSite,undefined)
  assert.equal(meat.available,30)
  assert.equal(balance(w,'wolf'),0)
})

test('Resilience survives save and replay with closed energy and carcass ledgers',()=>{
  const {w}=setup()
  for(let i=0;i<60;i++) tick(w)
  const copy=hydrate(JSON.parse(JSON.stringify(w)))
  for(let i=0;i<50;i++) {
    tick(w)
    tick(copy)
    assert.ok(Math.abs(residual(w))<0.01)
    for (const key of Object.keys(w.packs.meat)) assert.equal(balance(w,key),0)
  }
  assert.ok(w.resilience.pack.trailHours>0)
  assert.deepEqual(copy.resilience.pack,w.resilience.pack)
  assert.deepEqual(copy.packs.meat,w.packs.meat)
  assert.deepEqual(copy.links.wolves,w.links.wolves)
})
