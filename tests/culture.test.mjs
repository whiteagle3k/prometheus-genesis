import test from 'node:test'
import assert from 'node:assert/strict'
import { create } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { syllables } from '../src/soundScene.js'
import { speak } from '../src/mind.js'
import { moments, preview } from '../src/ideas.js'
import { design, project } from '../src/craft.js'
import { teach, tryIdea, performanceOf } from '../src/innovation.js'
import { changePanel } from '../src/changes.js'
import { yearHours } from '../src/species.js'

const world = () => create(731,12,{innovation:true,openCulture:true,audit:true})
const silent = () => {}

test('Trials cost wood and energy, need experience, and teach through separate uses',()=>{
  const w=world(), [p,q]=w.people, c=w.tribes[p.tribe]
  Object.assign(p,{x:c.x,z:c.z,energy:80,hunger:0,thirst:0,ill:0,load:0,wound:0,practice:{fish:0}})
  p.genes.dexterity=0.41
  c.wood=8
  c.fire=4
  assert.equal(project(p),undefined)
  p.practice.fish=30
  const idea=project(p)
  assert.deepEqual(idea.steps,['taper'])
  assert.ok(design('fish',['taper'])>design('fish',['split']))
  assert.notEqual(design('fish',['taper','heat']),design('fish',['heat','taper']))
  tryIdea(w,p,c,idea,silent)
  assert.equal(c.wood,7)
  assert.equal(p.energy,73)
  assert.equal(w.innovation.first[idea.id].id,p.id)
  assert.ok(!world().innovation.designs[idea.id])
  q.born=-10*yearHours(w)
  performanceOf(w,p,'fish')
  teach(w,q,p,silent)
  teach(w,q,p,silent)
  assert.equal(q.tools,undefined)
  w.time++
  performanceOf(w,p,'fish')
  teach(w,q,p,silent)
  assert.equal(q.tools.fish.id,idea.id)
  assert.equal(q.know[idea.id].teacher,p.id)
  assert.equal(w.innovation.lessons,1)
  w.time=p.nextTrial
  assert.equal(project(p).steps.at(-1),'heat')
  p.practice.fetch=200
  tryIdea(w,p,c,project(p),silent)
  assert.equal(w.innovation.failures,1)
  assert.equal(c.wood,6)
})

test('Signals need recurrent encounters and recognition depends on personal experience',()=>{
  const w=world(), [p,q,r]=w.people
  Object.assign(p,{action:'home',load:1,cargo:'wood'})
  q.action='play'
  const talk=()=>{w.time++;speak(w,p,q,null,silent)}
  talk()
  assert.deepEqual(p.words,{})
  talk()
  assert.ok(!q.words.home)
  for(let i=0;i<9;i++)talk()
  assert.equal(p.words['home + wood'].form,p.words.home.form+' '+p.words.wood.form)
  assert.equal(syllables(p.words['home + wood'].form).length,4)
  assert.ok(w.openCulture.compounds>0 && w.openCulture.understood>0)
  assert.deepEqual(r.words,{})
  assert.equal(q.words['home + wood'].form,p.words['home + wood'].form)
  const before=JSON.stringify(w.openCulture)
  q.action='sleep'
  talk()
  assert.equal(JSON.stringify(w.openCulture),before)
})

test('An open world restores its own designs, words and history without an eight-item limit',()=>{
  const timeline=Timeline.fresh(world())
  for(let i=0;i<1200;i++)timeline.advance()
  const w=timeline.current
  assert.ok(w.openCulture.understood && w.innovation.attempts)
  const events=moments(w)
  assert.ok(events.some(e=>e.tech))
  for(const event of events)assert.ok(preview(w,event).subject)
  assert.doesNotMatch(changePanel(timeline,String,String),/Inventions · \d+\/8/)
  const replay=Timeline.restore(timeline.snapshot())
  for(const at of [timeline.start,w.time-1]){
    replay.seek(at)
    while(replay.pending) replay.rebuild()
  }
  assert.ok(replay.current.openCulture)
  const control=Timeline.fresh(world())
  for(let i=0;i<1199;i++)control.advance()
  assert.deepEqual(replay.current.openCulture,control.current.openCulture)
  assert.deepEqual(replay.current.innovation,control.current.innovation)
  assert.deepEqual(replay.current.people.map(p=>p.words),control.current.people.map(p=>p.words))
})
