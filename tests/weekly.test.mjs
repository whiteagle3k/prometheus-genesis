import test from 'node:test'
import assert from 'node:assert/strict'
import {watchWorld,mainlandWatch} from '../src/annualPersistence.js'
import {simplify,project,newborn} from '../web/seasonal.mjs'
import {enableWeekly} from '../web/weekly.mjs'
import {restoreRiver} from '../web/seasonalRiver.mjs'
import {age,inside,excluded,moveFamily,arrangeCare,familyWeek} from '../web/weeklyFamilies.mjs'

test('Weekly family rules distinguish cousins from siblings, ancestors and aunts',()=>{
  const people=[[],[],[0,1],[0,1],[2,8],[3,9],[3,9]].map((parents,id)=>({id,parents}))
  const w={weekly:{},lineage:people.map(p=>[p.id,0,p.parents])}
  assert.ok(excluded(w,people[4],people[5]))
  w.weekly.allowCousins=true
  assert.ok(!excluded(w,people[4],people[5]))
  for(const [a,b] of [[5,6],[1,4],[4,2],[4,3],[3,4]])assert.ok(excluded(w,people[a],people[b]))
})

test('Weekly migration transfers carers with dependants and preserves identities',()=>{
  const source=watchWorld(3701)
  const w=simplify(mainlandWatch(6648),true,true)
  enableWeekly(w,w.people,source)
  assert.equal(w.people.length,96)
  assert.equal(new Set(w.people.map(p=>p.id)).size,96)
  for(const p of w.people)assert.equal(w.lineage[p.id][0],p.id)
  const band=w.people.filter(p=>p.tribe===6)
  arrangeCare(w,band)
  const child=band.find(p=>age(w,p)<12)
  const parent=band.find(p=>p.id===child.carer)
  moveFamily(w,parent,0,9)
  assert.ok(inside(w,child))
  moveFamily(w,parent,6,9)
  assert.equal(child.tribe,6)
  assert.equal(w.weekly.stats.arrivals,w.weekly.stats.departures)
  assert.equal(w.people.filter(p=>inside(w,p)).length,72)
})

test('Weekly gestation retains the father across a death and only delivers once',()=>{
  const w=simplify(watchWorld(731,false,true,true,true,true,true),true,true)
  const m=w.people.find(p=>p.sex && age(w,p)>=18), f=w.people.find(p=>!p.sex && age(w,p)>=18)
  m.due=w.time+24
  m.mate=f.id
  const roster=w.people
  w.people=[m]
  enableWeekly(w,roster)
  familyWeek(w,new Map(),7,newborn)
  assert.equal(w.people.length,1)
  w.time+=168
  familyWeek(w,new Map(),7,newborn)
  familyWeek(w,new Map(),7,newborn)
  assert.equal(w.people.length,2)
  assert.deepEqual(w.people[1].parents,[m.id,f.id])
  assert.equal(w.counts.births,1)
})

test('Weekly restart retains routes, depletion, new agents and 365 daily fish updates',async()=>{
  const w=simplify(watchWorld(2089,false,true,true,true,true,true),true,true)
  enableWeekly(w,w.people)
  let days=0
  w.onRiverDay=()=>days++
  await project(w,w.setup)
  const saved=JSON.parse(JSON.stringify(w))
  restoreRiver(saved)
  for(let i=1;i<4;i++){
    await project(w,w.setup)
    await project(saved,saved.setup)
  }
  assert.equal(days,365)
  assert.equal(w.time,8768)
  assert.equal(w.weekly.weeks,52)
  assert.ok(w.weekly.stats.visits>0)
  assert.equal(w.social.stats.sent,w.social.stats.received)
  assert.equal(w.people.length,72+w.counts.births-w.counts.deaths)
  assert.deepEqual(JSON.parse(JSON.stringify(w)),JSON.parse(JSON.stringify(saved)))
})
