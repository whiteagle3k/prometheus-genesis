import test from 'node:test'
import assert from 'node:assert/strict'
import { observation, subject, sketches, readSketches, wolfEncounter } from '../src/fieldNotes.js'
import { create, tick } from '../src/world.js'
import { defaultSetup, validateSetup } from '../src/scenarios.js'
import { huntingKey } from '../src/dynamics.js'
import { chased } from '../src/wolves.js'

test('Field sketches require the activity itself and do not advance the model', () => {
  const w = create(6648, 12, { audit:true, trace:true, demography:true, climate:true })
  const before = JSON.stringify(w)
  const fisher = subject(w,'fish')
  assert.ok(fisher)
  assert.equal(observation(w,{...fisher, work:null}),undefined)
  assert.equal(observation(w,{...fisher, died:w.time}),undefined)
  assert.equal(observation(w,{...fisher, load:3}),'carry')
  assert.equal(observation(w,{...fisher, action:'sleep', bed:null}),undefined)
  assert.equal(observation(w,{...fisher, action:'sleep', bed:{x:fisher.x,z:fisher.z}}),'sleep')
  assert.equal(JSON.stringify(w),before)
  tick(w)
  assert.equal(observation(w,JSON.parse(before).people[fisher.id]),undefined)
})

test('Only valid sketches on the current timeline survive a historical save', () => {
  const t = { start:8,latest:{time:17} }
  const fish = {key:'fish',id:1,at:8}
  const hunt = {key:'hunt',id:3,at:16}
  readSketches(t,[fish,hunt,{...fish,at:7},{...hunt,at:18},{...hunt,id:-2},{...fish,key:'__proto__'}])
  assert.deepEqual(sketches(t,13),[fish])
  assert.deepEqual(sketches(t,17),[fish,hunt])
  assert.deepEqual(sketches({...t},17),[])
})

test('A wolf can be observed when the actual quarry breaks away in the same hour', () => {
  const w = create(6648,12,{
    audit:true, connections:'wildlands', households:'generations', magic:true,
    cooperation:true, exchange:true, alliances:true, crystalCulture:true,
    setup:validateSetup(defaultSetup()), trace:true, cycle:'full', adaptation:'regional',
    calibration:'combined', nutrition:true, foodWeb:'seasonal', demography:true,
    specialize:true, innovation:true, climate:true,
  })
  tick(w)
  const wolf = subject(w,'wolf')
  assert.ok(wolf)
  const prey = wolfEncounter(w,wolf)
  assert.equal(prey.uid,w.packs.targets[huntingKey(wolf)])
  assert.ok(prey.evade > w.time && prey.flee > w.time)
  assert.equal(chased(w,wolf),undefined)
  const unrelated = {...w, packs:{...w.packs, targets:{}}}
  assert.equal(wolfEncounter(unrelated,wolf),undefined)
  assert.equal(wolfEncounter(w,{...wolf, adult:()=>true, x:wolf.x+100}),undefined)
  assert.equal(wolfEncounter({...w, animals:[{...prey,flee:0}]},wolf),undefined)
})
