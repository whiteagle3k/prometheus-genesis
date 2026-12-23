import test from 'node:test'
import assert from 'node:assert/strict'
import { startWake, recordWake, recover, continueRest } from '../src/nightRest.js'
import { annualIsland } from '../src/annualPersistence.js'
import { create, tick } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { sleeping } from '../src/staging.js'

function setup() {
  const w={time:8,yearDays:365,deepRest:true,nightRest:true,predators:[],recoveryStats:{due:0,finished:0,interrupted:0}}
  const c={x:0,z:0}
  const p={id:1,x:0,z:0,born:-20*8760,bed:{...c},energy:100,action:'walk',hunger:20,thirst:0}
  startWake(p)
  return [w,p,c]
}
function advance(w,p,hours=1) {
  while(hours-->0) {
    w.time++
    recordWake(w,p)
  }
}
test('Sleep pressure rises before the limit and twelve actual hours repay it',()=>{
  const [w,p,c]=setup()
  advance(w,p,16)
  assert.equal(p.stamina,100)
  advance(w,p,8)
  const day=p.stamina
  assert.ok(day<100)
  advance(w,p,23)
  assert.ok(p.stamina<day)
  assert.equal(recover(w,p,c),false)
  advance(w,p)
  assert.equal(p.awakeHours,48)
  assert.equal(p.stamina,35)
  assert.equal(p.recoveryLeft,12)
  assert.ok(recover(w,p,c))
  assert.equal(p.restUntil-w.time,12)
  for(let n=1;n<12;n++){
    advance(w,p)
    assert.equal(p.awakeHours,0)
    assert.ok(continueRest(w,p,c))
    assert.equal(p.recoveryLeft,12-n)
    assert.ok(sleeping(p))
  }
  advance(w,p)
  assert.ok(!continueRest(w,p,c))
  assert.equal(p.recoveryLeft,0)
  assert.equal(w.recoveryStats.finished,1)
  assert.equal(w.restStats.completed,1)
})
test('Emergency interruption retains unpaid hours across a save and the next day',()=>{
  const [w,p,c]=setup()
  advance(w,p,48)
  assert.ok(recover(w,p,c))
  advance(w,p,3)
  p.thirst=96
  assert.ok(!continueRest(w,p,c))
  assert.ok(!recover(w,p,c))
  assert.equal(p.recoveryLeft,9)
  p.action='drink'
  advance(w,p,24)
  const q=JSON.parse(JSON.stringify(p))
  q.thirst=0
  assert.ok(recover(w,q,c))
  assert.equal(q.restUntil-w.time,9)
  advance(w,q,9)
  assert.ok(!continueRest(w,q,c))
  assert.equal(q.recoveryLeft,0)
  assert.deepEqual(w.recoveryStats,{due:1,finished:1,interrupted:1})
})
test('Walking to shelter is not sleep. A trail nap resets continuous waking without erasing unpaid time',()=>{
  const [w,p,c]=setup()
  p.x=15
  p.action='sleep'
  p.reason='Recovering energy'
  advance(w,p,47)
  assert.equal(p.awakeHours,47)
  p.reason='Resting on the trail'
  advance(w,p)
  assert.equal(p.awakeHours,0)
  p.action='hunt'
  advance(w,p,55)
  assert.equal(w.recoveryStats.due,1)
  assert.ok(recover(w,p,c))
  assert.ok(sleeping(p))
  assert.equal(p.x,15)
  advance(w,p,1)
  assert.equal(p.recoveryLeft,11)
  assert.equal(p.awakeHours,0)
})
test('Unrelieved hunger cannot indefinitely postpone recovery, even after an interrupted hour',()=>{
  const [w,p,c]=setup()
  advance(w,p,48)
  assert.ok(recover(w,p,c))
  advance(w,p)
  p.hunger=106
  assert.ok(!continueRest(w,p,c))
  for(let i=0;i<3;i++){
    assert.ok(!recover(w,p,c))
    p.action='forage'
    advance(w,p)
  }
  assert.equal(p.recoveryLeft,11)
  p.retreat=w.time+1
  assert.ok(!recover(w,p,c))
  advance(w,p)
  assert.ok(recover(w,p,c))
  advance(w,p)
  assert.ok(continueRest(w,p,c))
  assert.equal(p.recoveryLeft,10)
  advance(w,p,10)
  assert.equal(p.recoveryLeft,0)
  assert.equal(p.recoveryDelay,undefined)
  assert.equal(p.hunger,106)
})
test('A 48-hour event in the full island engine survives rewind and branching',()=>{
  const w=annualIsland(731,'resilient',{deepRest:true})
  const p=w.people[0],c=w.tribes[p.tribe]
  Object.assign(p,{x:c.x,z:c.z,bed:{x:c.x,z:c.z},awakeHours:47,hunger:0,thirst:0,action:'walk'})
  tick(w)
  assert.equal(p.restUntil,w.time+12)
  assert.equal(w.recoveryStats.due,1)
  const t=new Timeline(w)
  for(let i=0;i<5;i++)t.advance()
  const restored=Timeline.restore(JSON.parse(JSON.stringify(t.snapshot())))
  assert.equal(restored.current.people[0].recoveryLeft,7)
  const branch=Timeline.restore(t.snapshot(),1234)
  assert.equal(branch.current.people[0].recoveryLeft,7)
  restored.seek(w.time-3)
  assert.ok(restored.rebuild(Infinity))
  assert.equal(restored.current.people[0].recoveryLeft,10)
  restored.seek(w.time)
  for(let i=0;i<7;i++)restored.advance()
  assert.equal(restored.current.recoveryStats.finished,1)
  assert.equal(restored.current.people[0].recoveryLeft,0)
})
test('Watch gets a stamina meter without requiring the research calorie treatment',()=>{
  const w=create(6648,12,{climate:true,audit:true,magic:true,cooperation:true,deepRest:true})
  assert.equal(Timeline.fresh(w).origin.rules.deepRest,true)
  for(let h=0;h<48;h++)tick(w)
  assert.ok(w.people.some(p=>p.stamina<100))
  assert.ok(w.people.every(p=>Number.isFinite(p.stamina)&&Number.isFinite(p.awakeHours)))
  assert.ok(w.restStats.completed>0)
})
test('Packing up a shelter at dawn preserves the sleep visible in the preceding hour',()=>{
  const w=annualIsland(6648,'resilient',{deepRest:true})
  let displaced=0
  for(let i=0;i<24*30;i++) {
    const observations=w.people.filter(p=>!p.died && w.time+1-p.born>=3*8760)
      .map(p=>({p,awake:sleeping(p)?0:p.awakeHours+1,bed:p.bed}))
    const total=w.resilience.stats.restHours??0
    tick(w)
    let rested=0
    for (const {p,awake,bed} of observations) {
      assert.equal(p.awakeHours,awake,'hour '+w.time+' resident '+p.id)
      if(!awake) {
        rested++
        if(bed && !p.bed)displaced++
      }
    }
    assert.equal((w.resilience.stats.restHours??0)-total,rested)
  }
  assert.ok(displaced>0)
})
