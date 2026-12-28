import test from 'node:test'
import assert from 'node:assert/strict'
import {activate} from '../src/island.js'
import {participants,available} from '../web/participants.mjs'
import {campHabitat} from '../web/seasonalAccess.mjs'
import {allocate,fitEffort,occupiedExposure} from '../web/catchment.mjs'
import {reliefDay,reliefState} from '../web/relief.mjs'
import {seasonalCouncil,viableParty} from '../web/seasonalCamps.mjs'
import {assemble} from '../web/frontier.mjs'

function setup(){
  activate()
  const camps=[-51,-48,-46].map(x=>({x,z:11,cost:0,routes:{},review:7,store:2,
    dried:0,potential:18,lastGap:0,composition:[.16,.22]}))
  const people=[]
  const rows=camps.map((c,i)=>{
    const adults=[]
    for(let n=0;n<5;n++){
      const id=people.length
      const p={id,tribe:i,parents:[],born:-25*8760,sex:0,ancestry:0,energy:100,hunger:0,
        thirst:0,genes:{empathy:1},agent:{id:'p'+id,goal:'provision',experience:0}}
      people.push(p)
      adults.push(p)
    }
    if(i!==1)c.routes[1]={x:-48,z:11,at:8}
    return {i,c,band:adults,adults,need:5,balance:i===1?44:0,span:7}
  })
  const w={time:8,agency:1,quarter:8,origin:42,animals:[],fish:[],people,camps,
    social:{ties:{},sites:[],stats:{mergers:0,abandoned:0}},region:{km:1},
    weekly:{weeks:0,reunion:{early:0,spring:0},panel:{gatherings:true},
      stats:{gatherings:0,knowledge:0,guests:0,meetingCost:0},relief:reliefState(0x411d73)}}
  return {w,rows}
}

test('Two requests share one finite donor through native Prometheus and replay after a save',
  {skip:!available()},async()=>{
    const backend=participants({EVOSIM_ENTITIES:'native'})
    try{
      const {w,rows}=setup()
      await reliefDay(w,rows,backend,0)
      assert.equal(w.weekly.relief.stats.requests,2)
      assert.equal(rows[1].balance,44)
      assert.ok(rows[0].c.cost>0)
      const replay=structuredClone({w,rows})
      await reliefDay(w,rows,backend,1)
      await reliefDay(replay.w,replay.rows,null,1)
      assert.deepEqual(replay,{w,rows})
      const {stats}=w.weekly.relief
      assert.equal(stats.heard,2)
      assert.equal(stats.refused,1)
      assert.equal(stats.sent,9)
      assert.equal(stats.delivered,0)
      assert.equal(rows[1].balance,35)
      assert.equal(rows[0].balance,0)
      const saved=JSON.parse(JSON.stringify(w.weekly.relief))
      w.weekly.relief=saved
      await reliefDay(w,rows,backend,2)
      assert.equal(saved.stats.delivered,9)
      assert.equal(saved.stats.wait,2)
      assert.equal(rows[0].balance,9)
      await reliefDay(w,rows,backend,3)
      assert.equal(saved.stats.delivered,9)
    }finally{await backend.close()}
  })

test('A missed return loses the cargo. A stale report and hostility prevent dispatch',async()=>{
  const {w,rows}=setup()
  w.social.ties['1/2']={hostile:9}
  rows[0].c.routes[1].at=0
  await reliefDay(w,rows,null,0)
  assert.equal(w.weekly.relief.stats.requests,0)
  rows[0].c.routes[1].at=8
  await reliefDay(w,rows,null,1)
  await reliefDay(w,rows,null,2)
  rows[0].c.x--
  await reliefDay(w,rows,null,3)
  assert.equal(w.weekly.relief.stats.lost,9)
  assert.equal(rows[0].balance,0)
})

test('Two reviews and a viable host are required for an early household move',()=>{
  const {w,rows}=setup()
  rows[2].c.routes={}
  rows[1].c.store=0
  seasonalCouncil(w)
  assert.equal(w.camps[0].isolated,1)
  w.quarter++
  seasonalCouncil(w)
  assert.equal(w.weekly.reunion.early,0)
  rows[1].c.store=2
  w.quarter++
  seasonalCouncil(w)
  assert.equal(w.weekly.reunion.early,1)
  assert.ok(rows[0].band.every(p=>p.tribe===1))
  assert.equal(rows[0].c.store,0)
  assert.equal(w.social.stats.abandoned,2*92-20)
})

test('Spring visitors pay travel, teach a recent reach and make reciprocal contact',()=>{
  const {w,rows}=setup()
  rows[0].balance=28
  rows[1].c.isolated=2
  rows[0].adults[0].banks={12:{at:5}}
  const links=new Map()
  assemble(w,rows,links,8)
  assert.equal(links.size,0)
  assemble(w,rows,links,9)
  assert.equal(links.size,2)
  assert.equal(w.weekly.reunion.spring,1)
  assert.ok(rows[1].adults[0].banks[12].taught)
  assert.equal(rows[1].c.routes[0].x,-51)
  assert.ok(rows[0].balance<27)
})

test('Shared patches, substitution and relocation stay within weekly effort and local biomass',()=>{
  const model={plots:[2,1],patches:[[0,0,0],[40,0,0],[1,0,1]]}
  const targets=[0,1].map((x,i)=>({i,request:6,c:{x,z:0}}))
  const pick=()=>allocate({stock:[8,4]},targets,[.9,.1],model,1).map(a=>a.slice(0,2))
  assert.deepEqual(pick(),[[2,2],[2,2]])
  targets[1].c.x=40
  const [a,b]=pick()
  assert.equal(a[0]+a[1],6)
  assert.deepEqual(b,[4,0])
  targets[1].c.x=100
  assert.deepEqual(pick()[1],[0,0])
})

test('Subtract fishing hours and care once when fitting net work',()=>{
  const h=Array.from({length:366},(_,i)=>({work:10,bank:8*i,crops:[2400*i]}))
  const seasons=Array(4).fill({rate:.1})
  const [q]=fitEffort({people:[{born:0}]},[h,h],seasons)
  assert.equal(q.bank,184)
  assert.ok(Math.abs(q.rate-1/8.84)<1e-10)
})

test('A hungry listener may decline. An invalid native receipt cannot release supplies',async()=>{
  const {w,rows}=setup()
  rows[2].c.routes={}
  await reliefDay(w,rows,null,0)
  const donor=rows[1].adults[0]
  Object.assign(donor,{hunger:100,thirst:100,energy:21,stamina:5,genes:{empathy:0}})
  const copy=structuredClone({w,rows})
  await reliefDay(w,rows,null,1)
  assert.equal(w.weekly.relief.stats.heard,1)
  assert.equal(w.weekly.relief.stats.refused,1)
  assert.equal(rows[1].balance,44)
  const invalid={decide:async()=>[['p5','care',100,'p99','help']]}
  await assert.rejects(reliefDay(copy.w,copy.rows,invalid,1),/receipt/)
  assert.equal(copy.rows[1].balance,44)
})

test('Redistribution never creates calories under overlapping catchments',()=>{
  let seed=5
  const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let trial=0;trial<250;trial++){
    const model={plots:Array(15).fill(0),patches:[]}
    for(let i=0;i<80;i++){
      const kind=Math.floor(next()*15)
      model.plots[kind]++
      model.patches.push([next()*30,next()*30,kind])
    }
    const targets=Array.from({length:6},(_,i)=>({i,request:next()*150,c:{x:next()*30,z:next()*30}}))
    const field={stock:model.plots.map(()=>next()*50)}
    const share=model.plots.map((_,i)=>i<10?.1:0)
    const got=allocate(field,targets,share,model,1)
    for(const [j,amounts] of got.entries()){
      assert.ok(amounts.every(v=>Number.isFinite(v) && v>=0))
      assert.ok(amounts.reduce((a,b)=>a+b,0)<=targets[j].request+1e-8)
    }
    for(const [i,n] of field.stock.entries()){
      const reachable=model.patches.filter(([x,z,k])=>i===k &&
        targets.some(({c})=>Math.hypot(x-c.x,z-c.z)<=7)).length
      const cap=share[i]?n*reachable/(model.plots[i]||1):0
      assert.ok(got.reduce((a,b)=>a+b[i],0)<=cap+1e-8)
    }
  }
})

test('A later hearth is rated only on the season and days with residents',()=>{
  const days=(n)=>Array.from({length:366},(_,i)=>({camps:[[12],...(i>365-n?[[10]]:[])]}))
  const history=[days(0),days(52)]
  const seen=occupiedExposure(history,1)
  assert.equal(seen.days,52)
  assert.ok(Math.abs(seen.weighted-52*.87)<1e-8)
  const w={origin:35,groves:[],time:17528,region:{caches:[]}}
  const c={id:1,diet:{delivered:[52*2400*.87*10,0],stock:[0,0,0]}}
  const prior=campHabitat({...w,time:0},c).potential
  assert.ok(Math.abs(campHabitat(w,c,seen).potential-(.25*prior+.75*10))<1e-8)
  assert.equal(campHabitat(w,c).potential,campHabitat(w,c,occupiedExposure(history,0)).potential)
  assert.equal(campHabitat(w,c,occupiedExposure(history,2)).potential,prior)
})

test('A proposed split needs both labour and sufficient surveyed returns',()=>{
  const {w,rows}=setup()
  w.weekly.catchment={effort:[{rate:2}]}
  const group=rows[0].adults
  assert.equal(viableParty(w,group,20),true)
  assert.equal(viableParty(w,group,2),false)
  for(const p of group.slice(1))p.born=-4*8760
  assert.equal(viableParty(w,group,20),false)
})
