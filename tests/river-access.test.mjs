import test from 'node:test'
import assert from 'node:assert/strict'
import {watchWorld} from '../src/annualPersistence.js'
import {riverMovement,bankChoice,recordBank} from '../src/riverAccess.js'
import {storeRiverSurplus} from '../src/seasons.js'
import {energyBalance} from '../src/nutrition.js'
import {Timeline} from '../src/timeline.js'
import {simplify,project} from '../web/seasonal.mjs'
import {restoreRiver} from '../web/seasonalRiver.mjs'

test('Migrants conserve adults within species and river, with no return of harvested fish',()=>{
  const w=watchWorld(6648)
  const totals=()=>[0,1,2].flatMap(b=>[false,true].map(g=>w.fish.reduce((s,r)=>s+(r.river===b&&r.grayling===g?r.available:0),0)))
  for(const [spawn,back] of [[31,61],[245,306]]){
    const start=totals()
    w.time=24*spawn
    riverMovement(w)
    assert.deepEqual(totals(),start)
    const recipient=w.fish.find(r=>r.visitors?.length)
    assert.ok(recipient)
    recipient.take(recipient.available)
    const depleted=totals()
    w.time=24*back
    riverMovement(w)
    assert.deepEqual(totals(),depleted)
    assert.ok(w.fish.every(r=>!r.visitors && r.amount>=0 && r.amount<=r.capacity))
  }
})

test('Unseen banks cannot reveal their catch. A low observation expires after two weeks',()=>{
  const w=watchWorld(6648),c=w.tribes[0],p=w.people[0]
  Object.assign(p,{x:c.x,z:c.z,energy:100,hunger:5,thirst:0,stamina:100})
  w.time=32
  c.food=0
  const visit=()=>{p.bankTrail=null;bankChoice(w,p,c,[],0);return p.bankTrail?.uid}
  const first=visit()
  assert.ok(first)
  const r=w.fish.find(t=>t.uid===first)
  r.amount=0
  assert.equal(visit(),first)
  recordBank(w,p,r)
  assert.notEqual(visit(),first)
  w.time+=14*24
  assert.equal(visit(),first)
})

test('Only fresh surplus can be dried or smoke-dried. All calories, wood and effort are charged',()=>{
  for(const fuel of [0,1,2]){
    const w=watchWorld(731),c=w.tribes[0],p=w.people[0]
    c.fire=10
    c.wood=fuel
    p.energy=80
    c.diet.stock[2]=4000
    c.diet.stock[8]=1000
    c.diet.delivered[2]=4000
    const before=energyBalance(w)
    assert.equal(storeRiverSurplus(w,c,p,57600),fuel>0)
    assert.equal(energyBalance(w),before)
    assert.equal(c.diet.stock[2],fuel?1000:4000)
    assert.equal(c.diet.stock[8],1000)
    assert.equal(w.riverAccess.smoked,fuel===2?2700:0)
    assert.equal(w.riverAccess.dried,fuel===1?2700:0)
    assert.equal(c.wood,0)
    assert.equal(p.energy,80-5*fuel)
  }
})

test('Previous Watch rules keep their river physics. New projections restore seasonal memories',async()=>{
  for(const access of [true,false]){
    const w=watchWorld(731,false,true,true,true,access)
    const t=Timeline.fresh(w)
    const restart=Timeline.restore(JSON.parse(JSON.stringify(t.snapshot()))).restart(731)
    assert.equal(!!restart.current.riverAccess,access)
    assert.equal(restart.first,t.first)
    const v=simplify(w)
    await project(v,v.setup)
    const copy=JSON.parse(JSON.stringify(v))
    restoreRiver(copy)
    for(let i=0;i<4;i++){
      await project(v,v.setup)
      await project(copy,copy.setup)
    }
    assert.deepEqual(JSON.parse(JSON.stringify(v)),JSON.parse(JSON.stringify(copy)))
  }
})

test('Quarterly deficits draw down individual reserves and only surplus reaches storage',async()=>{
  const {rationQuarter}=await import('../web/seasonalAccess.mjs')
  const adult={born:-30*8760,tribe:0,reserveDays:15}
  const child={born:-6*8760,tribe:0,reserveDays:8}
  const c={store:0,dried:0}
  const w={time:0,riverAccess:{}}
  rationQuarter(w,c,[adult,child],90,9,7,1)
  assert.equal(c.dried,0)
  assert.equal(adult.reserveDays,5)
  assert.equal(adult.hungerRisk,0)
  assert.ok(child.hungerRisk>0)
  rationQuarter(w,c,[adult,child],90,9,10,2)
  assert.ok(c.dried>0 && c.dried<2)
  assert.equal(c.store,1)
  assert.equal(child.hungerRisk,0)
  assert.equal(child.reserveDays,8)
})

test('Closing the river stops harvest and allows both stocks to develop',async()=>{
  const w=simplify(watchWorld(731))
  w.river.noTake=true
  const start=w.fish.map(r=>r.available)
  for(let i=0;i<4;i++)await project(w,w.setup)
  assert.equal(w.river.grams,0)
  assert.notDeepEqual(w.fish.map(r=>r.available),start)
  assert.ok(w.riverAccess.moved>0)
})
