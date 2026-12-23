import test from 'node:test'
import assert from 'node:assert/strict'
import {bedtime,continueRest,sleepTarget,startRest} from '../src/nightRest.js'
import {annualIsland} from '../src/annualPersistence.js'
import {Timeline} from '../src/timeline.js'
import {sleeping} from '../src/staging.js'
import {age,create,tick} from '../src/world.js'
import {energyBalance} from '../src/nutrition.js'

function sleeper(years=23,hour=23) {
  const w={nightRest:true,time:hour,yearDays:365,predators:[]}
  const c={x:0,z:0,water:10,food:20}
  const p={id:1,x:0,z:0,action:'sleep',bed:{x:0,z:0},born:hour-years*8760,hunger:36,thirst:24,energy:100}
  startRest(w,p,c)
  return [w,p,c]
}
test('An adult at full energy stays asleep through midnight and a child arriving late sleeps past dawn',()=>{
  for(const [years,start,duration] of [[18,23,6],[3,23,8],[17,25,8],[50,21,8],[20,27,6]]){
    const [w,p,c]=sleeper(years,start)
    assert.equal(sleepTarget(w,p),years<18?8:6)
    assert.equal(p.restUntil,start+duration)
    for(let i=1;i<duration;i++){
      w.time+=1
      assert.equal(continueRest(w,p,c),true)
      assert.equal(p.energy,100)
      assert.ok(sleeping(p))
      assert.equal(p.restStart,start)
    }
    w.time++
    assert.equal(continueRest(w,p,c),false)
    assert.equal(p.restUntil,undefined)
    assert.equal(p.lastRest,start+duration)
    assert.equal(w.restStats.completed,1)
  }
})
test('Starting a walk to bed, being carried or resting on the trail cannot open a full shelter bout',()=>{
  for(const changes of [{x:2},{reason:'Resting on the trail'},{action:'walk'},{born:0}]) {
    const [w,p,c]=sleeper()
    delete p.restUntil
    delete p.restStart
    Object.assign(p,changes)
    startRest(w,p,c)
    assert.equal(p.restUntil,undefined)
  }
})
test('Mild thirst, food deficit and ordinary chores wait. Acute danger, severe thirst or hunger can interrupt',()=>{
  for(const [change,reason] of [[{thirst:90},'water'],[{hunger:96},'food'],[{retreat:40},'danger']]){
    const [w,p,c]=sleeper()
    w.time++
    Object.assign(p,{hunger:63,thirst:59})
    c.wood=0
    assert.ok(continueRest(w,p,c))
    Object.assign(p,change)
    assert.ok(!continueRest(w,p,c))
    assert.equal(p.restBreak,reason)
    assert.equal(p.restBreakAt,w.time)
    assert.equal(w.restStats[reason],1)
    assert.equal(p.restUntil,undefined)
  }
})
test('A nearby attack on the sleeper breaks a real shelter bout',()=>{
  const w=annualIsland(6648,'resilient',{nightRest:true})
  const p=w.people[0],c=w.tribes[p.tribe]
  w.time=23
  Object.assign(p,{x:c.x,z:c.z,bed:{x:c.x,z:c.z},action:'sleep',thirst:0,hunger:10})
  startRest(w,p,c)
  w.time++
  w.predators=[{x:p.x,z:p.z,pursuit:{id:p.id+1}}]
  assert.equal(continueRest(w,p,c),true)
  w.predators[0].pursuit.id=p.id
  assert.equal(continueRest(w,p,c),false)
  assert.equal(p.restBreak,'danger')
})
test('Late chores cannot trigger a new full night immediately after normal waking',()=>{
  const [w,p,c]=sleeper()
  w.time=p.restUntil
  continueRest(w,p,c)
  assert.equal(bedtime(w,p,c,23),false)
  w.time=46
  assert.equal(bedtime(w,p,c,23),true)
})
test('Fresh Watch holds actual sleeping positions, preserves the calendar and leaves old worlds unchanged',()=>{
  const opts={avoidCamps:true,fieldcraft:true,audit:true,magic:true,crystalCulture:true,
    cooperation:true,exchange:true,trace:true,demography:true,specialize:true,innovation:true,climate:true}
  const w=create(6648,12,{...opts,nightRest:true})
  const old=create(6648,12,opts)
  assert.deepEqual(old.people,w.people)
  assert.equal(old.nightRest,undefined)
  assert.equal(Timeline.fresh(old).origin.rules.nightRest,undefined)
  const running=new Map(),seen=new Set()
  for(let i=0;i<48;i++){
    tick(w)
    tick(old)
    for(const p of w.people){
      const prior=running.get(p.id)
      if(prior && prior.until>w.time && !p.died && p.restBreakAt!==w.time){
        assert.deepEqual([p.x,p.z],[prior.x,prior.z])
        assert.ok(sleeping(p))
      }
      if(p.restStart===w.time) {
        const child=age(w,p)<18
        seen.add(child?'child':'adult')
        assert.ok(p.restUntil-p.restStart>=(child?8:6))
        assert.ok(sleeping(p))
        running.set(p.id,{x:p.x,z:p.z,until:p.restUntil})
      }
    }
  }
  assert.equal(seen.size,2)
  assert.equal(old.restStats,undefined)
  assert.ok(w.restStats.completed>0)
})
test('Saved games, time travel and branches keep ongoing sleep and deterministic end times',()=>{
  const t=Timeline.fresh(annualIsland(731,'resilientCold',{nightRest:true}))
  const measure=w=>JSON.stringify([w.seed,w.time,w.restStats,w.people.map(p=>[p.action,p.restStart,p.restUntil,p.stamina,p.sleepDebt,p.hp])])
  assert.equal(t.origin.rules.nightRest,true)
  while(t.current.time<25)t.advance()
  assert.ok(t.current.people.some(p=>p.restUntil>t.current.time))
  const earlier=measure(t.current)
  while(t.current.time<45)t.advance()
  const snapshot=JSON.parse(JSON.stringify(t.snapshot()))
  const restored=Timeline.restore(snapshot)
  restored.seek(25)
  assert.ok(restored.rebuild(Infinity))
  assert.ok(earlier===measure(restored.current))
  assert.equal(energyBalance(restored.current),0)
  assert.equal(Timeline.restore(snapshot,456).current.nightRest,true)
  restored.seek(45)
  restored.advance()
  t.advance()
  assert.ok(measure(t.current)===measure(restored.current))
})
