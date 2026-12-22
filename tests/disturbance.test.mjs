import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { occupiedCamps, disturbed, leaveCamp, packStep } from '../src/disturbance.js'
import { clearPath, dist, land } from '../src/island.js'
import { Timeline } from '../src/timeline.js'
import { caption } from '../src/filmCopy.js'
import { wolfEncounter } from '../src/fieldNotes.js'
import { huntingKey } from '../src/dynamics.js'

const annual = {
  avoidCamps:true, audit:true, trace:true, cooperation:true, exchange:true,
  alliances:true, cycle:'full', demography:true, specialize:true, innovation:true, climate:true,
}
const regional = {...annual, adaptation:'regional', connections:'wildlands', households:'generations'}

test('A living hearth, light and animal size change disturbance without reserving abandoned land', () => {
  const camp = {x:0,z:0,size:12,fire:1}
  const w = {avoidCamps:true,time:10,tribes:[camp]}
  const edge = {x:11,z:0}
  assert.ok(disturbed(occupiedCamps(w),edge,0))
  assert.ok(!disturbed(occupiedCamps(w),edge,2))
  w.time = 23
  assert.ok(!disturbed(occupiedCamps(w),edge,0))
  assert.ok(disturbed(occupiedCamps(w),{x:10,z:0},0))
  camp.fire = 0
  assert.ok(!disturbed(occupiedCamps(w),{x:10,z:0},0))
  camp.size = 0
  assert.equal(occupiedCamps(w),null)
  camp.size = 12
  camp.closed = 23
  assert.equal(occupiedCamps(w),null)
})

test('All founding herds start away from active camps without changing the census or genes', () => {
  const a = create(731,12,regional)
  const b = create(731,12,{...regional,avoidCamps:false})
  const traits = w => w.animals.map(x=>[x.kind,x.uid,x.born,x.sex,x.genes])
  assert.deepEqual(traits(a),traits(b))
  const camps = occupiedCamps(a)
  assert.ok(b.animals.some(x=>disturbed(camps,x,x.kind)))
  for (const animal of a.animals) {
    assert.ok(!disturbed(camps,animal,animal.kind))
    assert.ok(!disturbed(camps,animal.home,animal.kind))
    assert.ok(land(animal.x,animal.z))
  }
})

test('A deer at a newly occupied water source walks out, without teleporting or refilling the source', () => {
  const w = create(731,12,annual)
  const a = w.animals.find(b=>b.kind===0)
  const spring = w.springs[0]
  Object.assign(a,{x:spring.x,z:spring.z,waterhole:spring.uid})
  const camp = {x:a.x,z:a.z,size:12,fire:15}
  w.tribes = [camp]
  const camps = occupiedCamps(w)
  const initial = spring.amount
  for (let i=0;i<12 && disturbed(camps,a,a.kind);i++) {
    const from = {x:a.x,z:a.z}
    assert.ok(leaveCamp(w,camps,a))
    assert.equal(caption(w,{subject:a,kind:'wild'}).detail,'Moving away from camp')
    assert.ok(dist(from,a) <= a.pace*1.55+1e-8)
    assert.ok(clearPath(from,a))
    w.time++
  }
  assert.equal(a.waterhole,null)
  assert.equal(spring.amount,initial)
  assert.ok(!disturbed(camps,a,a.kind))
})

test('Fast pack travel checks the entire segment, even when both ends are outside the huts', () => {
  const w = create(731,12,regional)
  const a = w.animals.find(b=>b.kind===7)
  const camp = {x:-32,z:-10,size:10,fire:5}
  w.tribes = [camp]
  Object.assign(a,{x:camp.x,z:camp.z-12})
  const from = {x:a.x,z:a.z}, goal = {x:a.x,z:camp.z+12}
  assert.ok(clearPath(from,goal))
  assert.equal(packStep(w,a,goal,24),false)
  for (let i=0;i<=24;i++) {
    const point = {x:from.x+(a.x-from.x)*i/24,z:from.z+(a.z-from.z)*i/24}
    assert.ok(dist(point,camp)>7)
  }
  assert.ok(dist(from,a)>0 && dist(from,a)<=24+1e-8)
})

test('Watch and annual play keep the hearth clear while hunting remains possible', () => {
  for (const rules of [annual,{...annual,cycle:false,alliances:false,magic:true,crystalCulture:true}]) {
    const w = create(6648,12,rules)
    let inside = 0
    for (let i=0;i<72;i++) {
      for (const a of w.animals) {
        if (a.dead) continue
        if (w.tribes.some(c=>dist(c,a)<6)) inside++
        if (a.waterhole) {
          const s = w.springs.find(s=>s.uid===a.waterhole)
          assert.ok(!w.tribes.some(c=>dist(c,s)<7))
        }
      }
      tick(w)
    }
    assert.equal(inside,0)
    if (!rules.cycle) assert.ok(w.counts.hunts>0)
  }
})

test('Guide chase plays out away from camp and has the same outcome after a save and rewind', () => {
  const t = Timeline.fresh(create(10,12,annual))
  t.advance()
  const w = t.current
  const wolf = w.animals.find(a=>a.uid===1515)
  const prey = wolfEncounter(w,wolf)
  assert.equal(prey.kind,4)
  assert.ok(w.tribes.every(c=>dist(c,wolf)>20 && dist(c,prey)>20))
  const start = JSON.stringify(w)
  t.advance()
  t.advance()
  assert.equal(w.packs.targets[huntingKey(wolf)],prey.uid)
  assert.equal(w.foodWeb.outcomes[huntingKey(wolf)].caught,false)
  assert.ok(prey.flee>w.time)
  t.advance()
  t.advance()
  const copy = Timeline.restore(t.snapshot())
  assert.ok(copy.origin.rules.avoidCamps)
  copy.seek(9)
  while (copy.pending) copy.rebuild()
  assert.equal(JSON.stringify(copy.current)===start,true)
})

test('A pre-change timeline rewinds under its original wildlife rules', () => {
  const t = Timeline.fresh(create(731,12,{...regional,avoidCamps:false}))
  t.origin.version = 11
  for (let i=0;i<8;i++) t.advance()
  const before = JSON.stringify(t.current)
  for (let i=0;i<16;i++) t.advance()
  const restored = Timeline.restore(t.snapshot())
  assert.equal(restored.current.avoidCamps,undefined)
  restored.seek(16)
  while (restored.pending) restored.rebuild()
  assert.equal(JSON.stringify(restored.current)===before,true)
})
