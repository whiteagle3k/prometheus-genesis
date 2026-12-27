import test from 'node:test'
import assert from 'node:assert/strict'
import {watchWorld,mainlandWatch} from '../src/annualPersistence.js'
import {crisisRoster,crisisChoices} from '../src/campNetwork.js'
import {simplify,project} from '../web/seasonal.mjs'
import {restoreRiver} from '../web/seasonalRiver.mjs'
import {enableWeekly} from '../web/weekly.mjs'
import {assemble,configurePanel,linkDistance,resettle} from '../web/frontier.mjs'
import {kinship,kinBarrier} from '../web/pedigree.mjs'
import {inside} from '../web/weeklyFamilies.mjs'

test('Pedigree kinship handles founder pairs, shared ancestors and secondary inbreeding',()=>{
  const parents=[[],[],[],[],[0,1],[0,1],[4,2],[5,3],[6,7]]
  const w={time:8760,lineage:parents.map((p,i)=>[i,i,p,0])}
  const person=id=>({id,parents:parents[id],unpairedSince:0})
  assert.equal(kinship(w,0,1),0)
  assert.equal(kinship(w,4,0),.25)
  assert.equal(kinship(w,4,5),.25)
  assert.equal(kinship(w,6,7),1/16)
  assert.equal(kinship(w,8,8),17/32)
  assert.equal(kinship(w,8,6),9/32)
  assert.ok(kinBarrier(w,person(0),person(8)))
  assert.ok(kinBarrier(w,person(4),person(7)))
  assert.ok(!kinBarrier(w,person(6),person(7)))
  w.time--
  assert.ok(kinBarrier(w,person(6),person(7)))
  assert.equal(kinship(structuredClone(w),7,6),1/16)
})

test('Crisis work uses visible opportunities without creating food or overriding thirst',()=>{
  const w=watchWorld(6648,false,true,true,true,true,true)
  const c=w.tribes[0]
  w.reliefStudy={calls:0,reviews:0}
  w.time=9
  c.diet.stock.fill(0)
  c.size=12
  const p=w.people.find(p=>p.tribe===0 && w.time-p.born>=18*8760)
  Object.assign(p,{hp:100,energy:100,stamina:100,thirst:0,hunger:30,x:c.x,z:c.z})
  crisisRoster(w,[p])
  assert.ok(c.response?.roles[p.id])
  const patch={x:p.x,z:p.z,kind:3,uid:400,available:4}
  const options=[]
  const score=()=>crisisChoices(w,p,c,options,[patch],10,()=>({units:2,kcal:1500,hours:2}),()=>true,()=>true)
  p.thirst=96
  score()
  assert.equal(options.length,0)
  p.thirst=20
  score()
  assert.equal(options[0][0],'forage')
  assert.equal(patch.available,4)
  assert.ok(c.diet.stock.every(k=>k===0))
})

test('Assemblies require known routes, affordable travel and a finite deer stock',()=>{
  const w={time:12000,quarter:1,region:{km:.2},social:{ties:{}},stocks:[1],baseline:[1],
    weekly:{panel:{gatherings:true,seed:1},stats:{gatherings:0,guests:0,drives:0,deer:0,meetingCost:0}}}
  const rows=[0,1,2].map(i=>({i,adults:[{}],c:{routes:{},x:i*15,z:0},balance:80,need:1,span:7,days:92}))
  const links=new Map()
  assemble(w,rows,links,5)
  assert.equal(links.size,0)
  for(const r of rows.slice(1))r.c.routes[0]={x:0,z:0,at:1}
  assemble(w,rows,links,5)
  assert.equal(links.size,6)
  assert.equal(w.stocks[0]+w.weekly.stats.deer,1)
  const net=rows.reduce((s,r)=>s+r.balance,0)
  assert.ok(Math.abs(net-240+w.weekly.stats.meetingCost-w.weekly.stats.deer*.55*92)<1e-8)
})

test('Finite frontier keeps both sides balanced across a JSON restart and restricts long jumps',async()=>{
  const [source,...extra]=[311,312,313,314].map(x=>watchWorld(x))
  const w=simplify(mainlandWatch(6648),true,true)
  enableWeekly(w,w.people,source)
  configurePanel(w,{extra})
  assert.equal(w.weekly.externalFounders,96)
  assert.equal(w.people.length,168)
  assert.equal(linkDistance(w,w.camps[6],w.camps[8]),12)
  assert.equal(linkDistance(w,w.camps[0],w.camps[8]),Infinity)
  assert.equal(linkDistance(w,w.camps[6],w.camps[7]),Infinity)
  assert.equal(new Set(w.people.map(p=>p.id)).size,168)
  await project(w,w.setup)
  const saved=JSON.parse(JSON.stringify(w))
  restoreRiver(saved)
  for(let i=0;i<5;i++){
    await project(w,w.setup)
    await project(saved,saved.setup)
  }
  const s=w.weekly.stats
  assert.ok(s.gatherings>0)
  assert.equal(w.people.length,168+w.counts.births-w.counts.deaths)
  assert.equal(w.people.filter(p=>!inside(w,p)).length,96+s.externalBirths-s.externalDeaths+s.departures-s.arrivals)
  assert.deepEqual(JSON.parse(JSON.stringify(saved)),JSON.parse(JSON.stringify(w)))
})

test('An expanding frontier cannot add residents or issue new stores',()=>{
  const w={time:0,quarter:3,region:{km:.2},counts:{relocations:0},
    weekly:{weeks:40,panel:{expanded:true,seed:3},stats:{surveys:0,resettlements:0,extensions:0,outerMoves:0}},
    camps:[{x:350,z:0,outside:true,depth:4,routes:{},cost:0,lastGap:.1,store:3,dried:2}],
    people:Array.from({length:15},(_,id)=>({id,tribe:0,parents:[],born:-25*8760,energy:100}))}
  w.people[0].partner=1
  w.people[1].partner=0
  resettle(w)
  assert.equal(w.camps.length,2)
  assert.equal(w.camps[1].store+w.camps[1].dried,0)
  assert.equal(w.people.length,15)
  assert.equal(w.people.filter(p=>p.tribe===1).length,2)
  assert.ok(w.camps[0].cost>0 && w.camps[1].cost>0)
})
