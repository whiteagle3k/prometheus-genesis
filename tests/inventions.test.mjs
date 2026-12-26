import test from 'node:test'
import assert from 'node:assert/strict'
import rows from '../src/inventions.json' with {type:'json'}
import sources from '../docs/sources.json' with {type:'json'}
import {trials,interventions,eligible,workshop,applyDevice} from '../src/inventionTrial.js'
import {watchWorld} from '../src/annualPersistence.js'
import {Timeline} from '../src/timeline.js'
import {study} from '../src/study.js'
import {yearHours} from '../src/species.js'

test('Each invention links to recorded evidence and has a story in all four languages',()=>{
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length)
  assert.equal(Object.keys(interventions).length,4*trials.length)
  for(const r of rows){
    assert.ok(r.observation && r.question && r.hypothesis && r.site && r.sources.length)
    for(const key of ['ru','zh','ko'])assert.ok(r[key].title && r[key].question && r[key].story)
    for(const href of r.sources){
      assert.equal(new URL(href).protocol,'https:')
      assert.ok(sources.some(s=>s.url===href),href)
    }
  }
})

test('A 30,000 year shift still blocks the wheel on the starting island',()=>{
  const wheel=trials.find(r=>r.id==='wheel')
  const w={time:8,yearDays:365}
  assert.equal(eligible(w,wheel,'dated'),false)
  assert.equal(eligible(w,wheel,'earlier'),false)
  assert.equal(eligible(w,wheel,'skills'),true)
  w.time+=40000*yearHours(w)
  assert.equal(eligible(w,wheel,'earlier'),true)
  assert.equal(eligible(w,wheel,'dated'),false)
})

test('An undated workshop needs local skills and materials, possession differs from use',()=>{
  const camp={size:1,x:0,z:0,wood:0}
  const w={time:10,seed:1,tribes:[camp],conditions:{id:'wheel-skills',until:500, ...interventions['wheel-skills']}}
  const people=[{id:1,tribe:0,x:0,z:0,born:-20*yearHours(w),energy:90,hunger:10,genes:{learn:1,dexterity:1}}]
  const attempt=()=>workshop(w,people,()=>{})
  attempt()
  assert.equal(w.workshop.attempts,0)
  camp.wood=3
  attempt()
  assert.equal(w.workshop.attempts,0)
  people[0].tools={test:{steps:['split','taper','weave']}}
  camp.wood=0
  attempt()
  assert.equal(w.workshop.attempts,0)
  camp.wood=3
  attempt()
  assert.equal(w.workshop.attempts,1)
  assert.equal(camp.wood,2)
  w.conditions={id:'wheel-supplied',until:501,...interventions['wheel-supplied']}
  attempt()
  assert.equal(w.workshop.uses,0)
  assert.equal(applyDevice(w,0,'axe'),false)
  assert.equal(applyDevice(w,0,'wheel'),true)
  assert.equal(applyDevice(w,0,'wheel'),false)
})

test('One-day wheel comparison records actual uses, repeats and leaves the source untouched',()=>{
  const origin=Timeline.fresh(watchWorld(78))
  function run(){
    const pair=study(origin,'wheel-supplied',24)
    while(!pair.done)pair.step(Infinity)
    return pair.pairs[0].samples.at(-1).values
  }
  const [a,b]=run()
  assert.equal(a.prototypes,0)
  assert.equal(b.prototypes,6)
  assert.ok(b.applications>0)
  assert.deepEqual(run(),[a,b])
  assert.equal(origin.current.workshop,undefined)
})
