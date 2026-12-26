import test from 'node:test'
import assert from 'node:assert/strict'
import { rangeTrial, watchWorld } from '../src/annualPersistence.js'
import { Timeline } from '../src/timeline.js'
import { occupiedCamps, disturbed, avoidPeople } from '../src/disturbance.js'
import { clearPath, dist, land } from '../src/island.js'
import { caption } from '../src/filmCopy.js'

test('Watch creates the annual AJ ecology for arbitrary seeds, independently of the archived trials', () => {
  for (const seed of [0,731,4294967295]) {
    const w=watchWorld(seed)
    assert.equal(w.origin,seed)
    assert.equal(w.yearDays,365)
    assert.equal(w.limits.adaptation,'AJ')
    assert.ok(w.herds && w.packs && w.nutrition && w.adaptation.memory && w.adaptation.view)
    assert.equal(w.households.profile,'generations')
    assert.ok(w.magic.society && w.living && w.avoidCamps && w.wildlifeResponse)
    assert.equal(w.living.teacher,0)
    assert.equal(w.people.length,72)
    assert.equal(w.animals.length,790)
    const camps=occupiedCamps(w)
    assert.ok(w.animals.every(a=>!disturbed(camps,a,a.kind)))
  }
  assert.throws(()=>rangeTrial(0,'AJ'))
  assert.throws(()=>watchWorld(-1))
  const trial=rangeTrial(731,'AJ')
  assert.ok(!trial.magic && !trial.wildlifeResponse)
})

test('A visible bystander sends a deer away without a teleport, a new draw or a free hunting escape', () => {
  const w=watchWorld(731)
  const camps=occupiedCamps(w)
  const deer=w.animals.find(a=>a.kind===0 && land(a.x-1,a.z) && clearPath(a,{x:a.x-1,z:a.z}))
  const person={x:deer.x-1,z:deer.z,action:'forage'}
  const from={x:deer.x,z:deer.z}
  const before=w.seed
  assert.ok(!avoidPeople(w,camps,deer,[{...person,action:'hunt',hunting:deer.uid}]))
  assert.ok(!avoidPeople(w,camps,deer,[{...person,action:'sleep'}]))
  assert.ok(avoidPeople(w,camps,deer,[person]))
  assert.ok(dist(deer,person)>dist(from,person))
  assert.ok(clearPath(from,deer) && dist(deer,from)<=deer.pace*1.55+1e-8)
  assert.ok(!disturbed(camps,deer.dest,deer.kind))
  assert.equal(w.seed,before)
  assert.ok(!(deer.evade>w.time))
  assert.equal(caption(w,{subject:deer,kind:'wild'}).detail,'Moving away from people')
  assert.ok(!avoidPeople(w,camps,deer,[person]))
  const wolf=w.animals.find(a=>a.kind===7)
  wolf.pursuit={id:1,until:w.time+2}
  assert.ok(!avoidPeople(w,camps,wolf,[{...person,x:wolf.x,z:wolf.z}]))
})

test('Saved Watch, rewind, restart and a fresh seed preserve the profile and decisions', () => {
  const t=Timeline.fresh(watchWorld(6648))
  for(let i=0;i<24;i++)t.advance()
  const at=t.current.time
  const expected=JSON.parse(JSON.stringify(t.current))
  assert.ok(t.current.animals.some(a=>a.humanFlight>0))
  for(let i=0;i<10;i++)t.advance()
  const b=Timeline.restore(JSON.parse(JSON.stringify(t.snapshot())))
  assert.equal(b.origin.limits,'AJ')
  assert.ok(b.origin.rules.wildlifeResponse)
  b.seek(at)
  while(b.pending)b.rebuild()
  assert.deepEqual(JSON.parse(JSON.stringify(b.current)),expected)
  const first=b.restart(6648)
  assert.equal(first.first,t.first)
  assert.equal(b.restart(12345).first,Timeline.fresh(watchWorld(12345)).first)
})
