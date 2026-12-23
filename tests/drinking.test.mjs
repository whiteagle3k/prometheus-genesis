import test from 'node:test'
import assert from 'node:assert/strict'
import { drinkingPlace, seekWater } from '../src/drinking.js'
import { create, tick } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { water, dist, clearPath } from '../src/island.js'
import { YEAR } from '../src/species.js'

function thirsty(riverCare=true) {
  const w=create(6648,12,{deepRest:true,riverCare})
  const p=w.people[6],c=w.tribes[p.tribe],bank=w.springs[2]
  w.animals=[]
  w.people=[p]
  Object.assign(p,{born:-32*YEAR,x:bank.x,z:bank.z,thirst:88,hp:3,energy:90,hunger:0,
    load:0,flask:0,action:'sleep',reason:'Resting on the trail',restStart:w.time-1,
    restUntil:w.time+11,recoveryLeft:12,recoveryDelay:3,fieldRecovery:true})
  return {w,p,c,bank}
}
test('An exhausted sleeper at the bank can wake for water and finish the other eleven hours',()=>{
  const {w,p,bank}=thirsty()
  const stock=bank.amount
  tick(w)
  assert.equal(p.action,'drink')
  assert.equal(p.thirst,0)
  assert.equal(bank.amount,stock-1)
  assert.equal(p.restBreak,'water')
  assert.equal(p.recoveryLeft,11)
  assert.equal(w.restStats.water,1)
  assert.equal(w.waterRescues.bank,1)
  tick(w)
  assert.equal(p.action,'sleep')
  assert.equal(p.recoveryLeft,11)
  for(let i=0;i<11;i++)tick(w)
  assert.equal(p.recoveryLeft,0)
  assert.ok(!p.died)
  const old=thirsty(false)
  for(let i=0;i<4;i++)tick(old.w)
  assert.ok(old.p.died)
  assert.equal(old.p.reason,'Thirst')
})
test('Fresh shoreline between discrete intakes shares a real stock and excludes dry reaches',()=>{
  const {w,p,c}=thirsty()
  const pos=water.find(a=>w.springs.every(b=>dist(a,b)>2))
  assert.ok(pos)
  Object.assign(p,pos,{thirst:96})
  c.water=0
  const {bank,source}=drinkingPlace(w,p,c)
  assert.equal(dist(p,bank),0)
  assert.ok(dist(p,source)>2)
  const total=()=>w.springs.reduce((n,r)=>n+r.amount,0)
  const initial=total()
  assert.ok(seekWater(w,p,c,2))
  assert.equal(total(),initial-1)
  assert.equal(p.thirst,0)
  for(const s of w.springs)s.amount=0
  p.thirst=96
  assert.ok(!seekWater(w,p,c,2))
  assert.equal(p.thirst,96)
  assert.equal(total(),0)
})
test('The resident must walk to water and cannot drink through a blocked shore or from the sea',()=>{
  const {w,p,c}=thirsty()
  c.water=0
  Object.assign(p,{x:c.x,z:c.z,thirst:91,body:{pace:1,day:12},restUntil:undefined})
  const source=drinkingPlace(w,p,c)
  assert.ok(source && dist(p,source.bank)>2 && clearPath(p,source.bank))
  const initial=source.source.amount
  assert.ok(seekWater(w,p,c,2))
  assert.equal(p.thirst,91)
  assert.equal(source.source.amount,initial)
  for(let i=0;p.thirst && i<20;i++)seekWater(w,p,c,2)
  assert.equal(p.thirst,0)
  assert.ok(water.some(point=>dist(point,p)<0.65))
  const sea=w.coast?.sites?.find(site=>water.every(b=>dist(b,site)>16)) || {x:100,z:35}
  Object.assign(p,sea,{thirst:98})
  assert.ok(water.every(b=>dist(b,p)>12))
  assert.equal(seekWater(w,p,c,2),false)
  assert.equal(p.thirst,98)
})
test('Flasks and carried water are debited before local stores. No double delivery',()=>{
  const {w,p,c}=thirsty()
  Object.assign(p,{flask:1,load:-1,cargo:'water',thirst:96})
  const total=c.water
  assert.ok(seekWater(w,p,c,2))
  assert.equal(p.flask,0)
  assert.equal(p.load,-1)
  p.thirst=96
  assert.ok(seekWater(w,p,c,2))
  assert.equal(p.load,0)
  assert.equal(p.cargo,null)
  assert.equal(c.water,total)
})
test('Drink before an unsafe recovery, leave normal sleepers alone and keep active escape first',()=>{
  const {w,p,c}=thirsty()
  p.thirst=70
  assert.ok(!seekWater(w,p,c,2))
  delete p.restUntil
  p.retreat=w.time+2
  assert.ok(!seekWater(w,p,c,2))
  delete p.retreat
  assert.ok(seekWater(w,p,c,2))
  assert.equal(p.thirst,0)
  assert.equal(p.recoveryLeft,12)
})
test('New water rules survive replay and remain absent in earlier worlds',()=>{
  for(const riverCare of [true,false]){
    const w=create(6648,12,{deepRest:true,riverCare})
    const t=Timeline.fresh(w)
    assert.equal(!!t.origin.rules.riverCare,riverCare)
    for(let i=0;i<36;i++)t.advance()
    const restored=Timeline.restore(JSON.parse(JSON.stringify(t.snapshot())))
    assert.equal(!!restored.current.riverCare,riverCare)
    t.advance()
    restored.advance()
    assert.equal(JSON.stringify(t.current),JSON.stringify(restored.current))
  }
})
