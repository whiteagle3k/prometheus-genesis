import test from 'node:test'
import assert from 'node:assert/strict'
import {activate,rand} from '../src/island.js'
import {familyCalendar,conceptionChance,recoveryDays,gestationDays} from '../src/demography.js'
import {observeSupply,assessSupply,quarterWeather,startRange,rangeSnapshot} from '../web/rangeStudy.mjs'
import {resettle} from '../web/frontier.mjs'
import {reliefDay,reliefState} from '../web/relief.mjs'
import {quarterEvents} from '../web/clock.mjs'
import {participants} from '../web/participants.mjs'

test('Hourly and weekly calendars retain pregnancy and the same conditional waiting time',()=>{
  const roster=[{id:0,sex:1,parents:[],born:-20*8760,due:2035},{id:1,parents:[0,2],born:-4000}]
  for(const grouped of [false,true]){
    const w={people:structuredClone(roster),yearDays:365}
    if(grouped)w.lineage=roster.map(p=>[p.id,p.born,p.parents])
    familyCalendar(w)
    assert.equal(w.people[0].due,2035)
    assert.equal(w.people[0].nextChild,-4000+24*recoveryDays)
    assert.throws(()=>familyCalendar(w))
  }
  const daily=conceptionChance(27,20,90,3)
  for(const n of [1,6,7,8,365])
    assert.ok(Math.abs(1-(1-daily)**n-conceptionChance(27,20,90,3,n))<1e-12)
  const months=(recoveryDays+gestationDays-1/Math.log1p(-daily))*12/365
  assert.ok(Math.abs(months-41.3)<1e-8)
  for(const args of [[17,0,100,2],[45,0,100,2],[25,56,90,2],[25,30,74,2],[25,30,100,.7]])
    assert.equal(conceptionChance(...args),0)
  assert.ok(conceptionChance(40,0,100,2)<conceptionChance(35,0,100,2))
})

function matched(arm,rep=1){
  const w={people:[],counts:{relocations:0},lineage:[],seed:729,time:8,yearDays:365,quarter:8,social:{stats:{mergers:0}},
    weekly:{weeks:0,reunion:{sites:[]},panel:{},relief:reliefState(2),daily:{},stats:{surveys:0}}}
  startRange(w,arm,rep)
  return w
}
test('World events are paired for 198 years, replicates differ, save and resume preserve draws',()=>{
  const a=matched('A'),b=matched('B'),c=matched('B',2)
  for(let i=0;i<792;i++){
    rand(a)
    rand(b.weekly)
    for(const w of [a,b,c]){
      quarterWeather(w)
      quarterEvents(w.weekly,true)
    }
    if(i===191)b.weekly=JSON.parse(JSON.stringify(b.weekly))
  }
  for(const path of [w=>w.weekly.clock.events,w=>w.weekly.rangeStudy.weather]){
    assert.equal(path(a).calendar.length,792)
    assert.deepEqual(path(a),path(b))
    assert.notDeepEqual(path(a),path(c))
  }
  const prior={seed:1055},copy={...prior}
  for(let i=0;i<100;i++){
    assert.deepEqual(quarterWeather(prior),[rand(copy)<.04?.45:1,rand(copy)])
    assert.equal(prior.seed,copy.seed)
  }
})

test('Observed capacity prices spoilage and seasonality, cannot create a single ration',()=>{
  const w=matched('B'),c={x:1,z:2,stock:0,preserved:0}
  const r={c,band:Array(10),production:14,fish:2,spoiled:2,need:10}
  observeSupply(w,r)
  assessSupply(w,r)
  assert.equal(c.support,14)
  assert.equal(c.pressure,false)
  w.quarter++
  r.production=5
  c.stock=1
  observeSupply(w,r)
  assessSupply(w,r)
  assert.equal(c.support,6)
  assert.equal(c.stock,1)
  assert.equal(c.pressure,true)
  c.x++
  observeSupply(w,r)
  assert.equal(c.capacityHistory.quarters.filter(Boolean).length,1)
})

test('Two early requests have distinct crews and destinations, with actual work charged',async()=>{
  activate()
  const w=matched('B')
  w.camps=[-51,-48,-46].map(x=>({x,z:11,cost:0,routes:{},pressure:true,composition:[.16,.22]}))
  w.social.ties={}
  w.region={km:1}
  w.animals=[]
  w.fish=[]
  w.agency=1
  for(const i of [1,2])w.camps[0].routes[i]={x:w.camps[i].x,z:11,at:8}
  const rows=w.camps.map((c,i)=>{
    const adults=Array.from({length:8},()=>{
      const id=w.people.length
      const p={id,parents:[],tribe:i,sex:0,energy:100,hunger:0,thirst:0,born:-25*8760,
        ancestry:0,genes:{empathy:1},agent:{id:'p'+id,goal:'provision',experience:0}}
      w.people.push(p)
      return p
    })
    return {i,c,band:adults,adults,need:8,balance:i?80:25,span:1}
  })
  const backend=participants({EVOSIM_ENTITIES:'native'})
  try{
    await reliefDay(w,rows,backend,0)
    const r=w.weekly.relief
    assert.equal(r.trips.length,2)
    assert.equal(new Set(r.trips.flatMap(t=>t.crew)).size,4)
    assert.equal(new Set(r.trips.map(t=>t.to)).size,2)
    assert.equal(w.weekly.rangeStudy.advanced,2)
    assert.ok(rows[0].c.cost>0)
    await reliefDay(w,rows,backend,1)
    assert.equal(r.stats.heard,2)
    assert.ok(r.stats.sent<=15)
    await reliefDay(w,rows,backend,2)
    assert.equal(r.stats.sent,r.stats.delivered+r.stats.lost)
    assert.ok(rows.slice(1).every(row=>row.balance>=56))
  }finally{await backend.close()}
})

test('Only a mobile family can extend a mainland corridor past the old boundary',()=>{
  for(const arm of ['A','B']){
    const w=matched(arm)
    w.time=8+3*8760
    w.region={km:1}
    w.camps=[{outside:true,depth:6,x:208,z:0,potential:9,support:7,pressure:true,cost:0,
              lastGap:.1,routes:{},store:10,stock:900,dried:0,preserved:0}]
    w.weekly.panel.expanded=w.weekly.panel.selective=true
    Object.assign(w.weekly.stats,{extensions:0,outerMoves:0,resettlements:0})
    w.people=Array.from({length:14},(_,id)=>({id,tribe:0,born:-25*8760,energy:70,parents:[]}))
    w.people[0].partner=1
    w.people[1].partner=0
    w.people[2].born=w.time-300
    w.people[2].parents=[0,1]
    resettle(w)
    assert.equal(w.people.length,14)
    if(arm==='A')assert.equal(w.camps.length,1)
    else{
      assert.equal(w.camps[1].depth,7)
      assert.equal(w.camps[1].stock,0)
      assert.ok(w.camps[1].cost>0)
      assert.deepEqual(w.people.filter(p=>p.tribe===1).map(p=>p.id),[0,1,2])
      assert.equal(rangeSnapshot(w).frontierKm,36)
    }
  }
})

test('Closed residence replay prices dependants, food and crowding before a union',async()=>{
  const {chooseResidence}=await import('../web/weeklyFamilies.mjs')
  const w=matched('B')
  const m={id:0,tribe:0,born:-20*8760},f={id:1,tribe:1,born:-22*8760}
  w.people=[m,f]
  w.camps=[0,1].map(()=>({potential:12,stock:20,preserved:0}))
  for(const coin of [true,false])assert.equal(chooseResidence(w,m,f,coin),coin)
  w.camps[0].stock=1
  assert.equal(chooseResidence(w,m,f,true),false)
  w.camps[0].stock=100
  w.camps[1].stock=100
  w.camps[0].support=2
  w.people.push({id:2,tribe:1,parents:[1],born:-100})
  assert.equal(chooseResidence(w,m,f,true),false)
  assert.deepEqual(w.people.map(p=>p.tribe),[0,1,1])
  assert.equal(w.camps[0].stock,100)
})
