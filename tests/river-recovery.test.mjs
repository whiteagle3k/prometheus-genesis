import test from 'node:test'
import assert from 'node:assert/strict'
import {watchWorld} from '../src/annualPersistence.js'
import {growRiver,TroutReach} from '../src/resources.js'
import {Timeline} from '../src/timeline.js'
import {simplify,project} from '../web/seasonal.mjs'
import {restoreRiver} from '../web/seasonalRiver.mjs'
import {firstOfMonth} from '../src/species.js'

test('Spawning takes two adults, fry survive parental harvest and do not enter the creel early',()=>{
  for(const g of [false,true]){
    const w=watchWorld(6648),r=w.fish.find(r=>r.grayling===g)
    const spawn=g?31:245,hatch=g?92:337
    r.young=[0,0,0]
    r.amount=1
    w.time=24*spawn
    r.daily(w)
    assert.equal(r.eggs,0)
    r.amount=100
    r.daily(w)
    assert.equal(r.eggs,50*(g?1800:Math.round(6.26*187.5**.89)))
    r.take(100)
    for(let i=0;i<3;i++){
      w.time=24*(hatch+i*365)
      r.daily(w)
      assert.equal(r.eggs,0)
      if(!i)assert.ok(r.young[0]>0)
      if(i<2)assert.equal(r.available,0)
      else assert.ok(r.available>0)
    }
  }
})

test('Empty populations stay empty in isolation. Colonists are debited in the same river and species',()=>{
  const w=watchWorld(731,false,true,true,true,false),r=w.fish[0]
  r.amount=0
  r.young=[0,0,0]
  const donor=Object.assign(Object.create(TroutReach.prototype),r,{amount:r.capacity,uid:999})
  w.fish=[r]
  for(let d=1;d<=3650;d++){
    w.time=d*24
    if(firstOfMonth(w))growRiver(w)
  }
  assert.equal(r.available,0)
  w.fish.push(donor)
  for(const [river,g,n] of [[r.river+1,false,0],[r.river,true,0],[r.river,false,2]]){
    Object.assign(donor,{river,grayling:g})
    growRiver(w)
    assert.equal(r.available,n)
    assert.equal(r.available+donor.available,donor.capacity)
  }
})

test('The river clock and native Watch cohorts survive a restart and a mid-spawn seasonal checkpoint',async()=>{
  for(const modern of [false,true]){
    const w=watchWorld(731,false,true,true,modern)
    const t=Timeline.fresh(w)
    const restarted=Timeline.restore(JSON.parse(JSON.stringify(t.snapshot()))).restart(731)
    assert.equal(!!restarted.current.riverRecovery,modern)
    const projected=simplify(w,true)
    projected.river.noTake=true
    const direct=watchWorld(731,false,true,true,modern)
    const seed=direct.seed
    for(let d=1;d<=3*365;d++){
      direct.time=d*24
      growRiver(direct)
    }
    assert.equal(direct.seed,seed)
    for(let i=0;i<3;i++)await project(projected,projected.setup)
    assert.ok(projected.fish.some(r=>r.eggs))
    const saved=JSON.parse(JSON.stringify(projected))
    restoreRiver(saved)
    for(let i=3;i<12;i++)await project(saved,saved.setup)
    const stocks=w=>w.fish.map(r=>[r.available,r.young,r.eggs])
    assert.deepEqual(stocks(saved),stocks(direct))
    assert.equal(saved.river.grams,0)
  }
})

test('A seasonal trip removes its catch once and credits only landed fish',async()=>{
  const w=simplify(watchWorld(6648))
  for(const r of w.fish)r.agent.source="p999"
  const initial=w.fish.map(r=>r.available)
  let checked=false
  w.onRiverDay=day=>{
    if(day!==3)return
    const landed=w.fish.map((r,i)=>initial[i]-r.available)
    const totals=[false,true].map(g=>landed.reduce((n,k,i)=>n+(w.fish[i].grayling===g?k:0),0))
    assert.deepEqual(totals,w.river.catch)
    assert.ok(w.river.bank>0 && totals.every(n=>n>0))
    assert.equal(w.river.grams,totals[0]*187.5+totals[1]*350)
    assert.equal(w.river.kcal,totals[0]*119+totals[1]*223)
    checked=true
  }
  await project(w,w.setup)
  assert.ok(checked)
  const pressured=w.fish.filter(r=>r.agent.disturbed===w.time)
  assert.ok(pressured.length && pressured.every(r=>!r.agent.source))
})
