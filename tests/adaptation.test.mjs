import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { yearHours } from '../src/species.js'
import { performanceOf, refit, teach } from '../src/innovation.js'
import { exchangeSignal } from '../src/signals.js'
import { project, bill, supply, design } from '../src/craft.js'
import { expert, retain, beginReview, review, returned, payoff, proficiency } from '../src/adaptation.js'
import { decisionsFor, deliberate } from '../src/living.js'

const world=()=>create(731,12,{living:true,openCulture:true,adaptiveCulture:true,
  yearDays:365,innovation:true,climate:true,audit:true})

test('Outcomes are delayed, personal, seasonal and reduced by time',()=>{
  const w=world(), [p,q]=w.people, c=w.tribes[0]
  beginReview(w,p,{pick:'forage',source:'teacher'})
  beginReview(w,p,{pick:'wood',source:'local'})
  p.load=1
  p.cargo='fruit'
  returned(w,c,p)
  w.time+=23
  review(w,p)
  assert.equal(payoff(w,p,'forage'),0)
  w.time++
  review(w,p)
  const v=payoff(w,p,'forage')
  assert.ok(v>0)
  assert.equal(payoff(w,q,'forage'),0)
  assert.equal(w.adaptiveCulture.advised,1)
  w.time+=100*24
  assert.equal(payoff(w,p,'forage'),0)
  w.time+=265*24
  assert.equal(payoff(w,p,'forage'),v/2)
  beginReview(w,p,{pick:'forage',source:'local'})
  p.hp-=40
  w.time+=24
  review(w,p)
  assert.ok(payoff(w,p,'forage')<0)
  assert.equal(w.adaptiveCulture.reversals,1)
})

test('Old imitation becomes ineligible even when a pair of options recurs',()=>{
  const w=world(),p=w.people[0]
  Object.assign(p,{action:'play',hp:100,energy:100,hunger:20,thirst:10,load:0,stamina:100,ill:0})
  const choose=()=>deliberate(w,p,['fish','explore'].map((goal,i)=>({goal,score:1-.01*i,option:[goal,1,'',{}]})))
  let observed
  decisionsFor(w,{collect:row=>observed=row})
  choose()
  assert.ok(observed)
  for(let i=0;i<5;i++){
    delete p.purpose
    w.time++
    decisionsFor(w,{answers:{[observed.id]:{signature:observed.signature,pick:'explore',confidence:.9}}})
    choose()
  }
  decisionsFor(w,{})
  delete p.purpose
  assert.equal(choose().entry.source,'student')
  w.time+=yearHours(w)+1
  assert.equal(choose().entry.source,'local')
  assert.equal(w.adaptiveCulture.expired,1)
})

test('Stone deposits are finite and recipes cannot spend half the required inputs',()=>{
  const w=world(),p=w.people[0],c=w.tribes[p.tribe]
  Object.assign(p,{load:-2,cargo:'water'})
  for(let i=0;i<60;i++){
    p.gravel=21
    returned(w,c,p)
    if(c.materials.stone)supply(w,c,['stone'])
  }
  assert.equal(w.gravel[21],0)
  assert.equal(w.adaptiveCulture.spent,48)
  c.materials.resin=1
  assert.equal(supply(w,c,['resin','stone']),false)
  assert.equal(c.materials.resin,1)
  p.practice={fish:50}
  p.trials={fish:{attempts:1,spent:3}}
  c.materials.bone=1
  const draft=project(p,w,c)
  assert.deepEqual(bill(draft.steps),['resin','bone'])
  assert.ok(Number.isFinite(design('fish',draft.steps)))
})

test('Learning a design does not supply a copy. Repair consumes materials and knowledge can fade',()=>{
  const w=world(),[p,mentor]=w.people,c=w.tribes[p.tribe]
  Object.assign(p,{x:c.x,z:c.z,energy:80,born:-13*yearHours(w)})
  Object.assign(c,{wood:5,materials:{bone:1,fibre:1}})
  const id='fish-taper-fibre-bone'
  w.innovation.designs[id]={id,task:'fish',steps:['taper','fibre','bone'],name:'test',merit:.4}
  mentor.practice={fish:50}
  assert.ok(expert(mentor,'fish'))
  for(let i=0;i<6 && !p.know;i++){
    mentor.demonstration={id,at:++w.time}
    teach(w,p,mentor,()=>{})
  }
  assert.ok(p.know[id])
  assert.equal(performanceOf(w,p,'fish'),0)
  refit(w,c,p)
  assert.equal(c.wood,4)
  assert.equal(c.materials.bone,0)
  for(let i=0;i<96;i++)assert.equal(performanceOf(w,p,'fish'),.4)
  assert.equal(performanceOf(w,p,'fish'),0)
  refit(w,c,p)
  assert.equal(c.wood,4)
  w.time+=3*yearHours(w)
  retain(w,p)
  assert.equal(p.know[id],undefined)
  assert.ok(w.innovation.designs[id])
  assert.equal(w.adaptiveCulture.forgotten,1)
})

test('Novel combinations require grounded forms and order evidence, including cross-camp contact',()=>{
  const w=world(),[p,q]=w.people
  Object.assign(p,{action:'home',load:1,cargo:'wood',order:-1,tribe:1})
  q.action='play'
  q.tribe=0
  for(const person of [p,q]) person.words={home:{form:'ka',count:3},wood:{form:'li',count:2}}
  p.words['home + wood']={form:'li ka',count:3}
  assert.equal(exchangeSignal(w,p,q).understood,false)
  assert.equal(q.order,-1)
  assert.equal(exchangeSignal(w,p,q).understood,true)
  assert.equal(w.adaptiveCulture.inferred,1)
  delete q.words.wood
  delete q.words['home + wood']
  assert.equal(exchangeSignal(w,p,q).understood,false)
  assert.equal(w.adaptiveCulture.crossTalk,3)
})

test('Hunting adjustment peaks around 33 and keeps individual skill separate',()=>{
  assert.equal(proficiency(33),1)
  assert.ok(proficiency(18)<proficiency(29))
  assert.ok(proficiency(33)>proficiency(55))
  assert.equal(proficiency(1000),.55)
})

test('Annual rules survive snapshots, older worlds remain unchanged',()=>{
  const t=Timeline.fresh(world())
  const w=world()
  for(let i=0;i<340;i++){
    t.advance()
    if(i<300)tick(w)
  }
  const r=Timeline.restore(t.snapshot())
  r.seek(w.time)
  while(r.pending)r.rebuild()
  assert.deepEqual(r.current.adaptiveCulture,w.adaptiveCulture)
  assert.deepEqual(r.current.people.map(p=>p.words),w.people.map(p=>p.words))
  assert.equal(create(731,12,{openCulture:true}).adaptiveCulture,undefined)
})
