import test from 'node:test'
import assert from 'node:assert/strict'
import {fitTurnover,circuit,complementary,seasonalSupply} from '../tools/rounds.mjs'
import {Grounds} from '../tools/territory.mjs'
import {openField,trackFieldBalance} from '../web/fieldDiet.mjs'
import {assemble} from '../web/frontier.mjs'
import {activate} from '../src/island.js'

const fill=n=>Array(15).fill(n)

test('Weekly turnover follows observed species and season, independent of validation year',()=>{
  const h=Array.from({length:366},(_,day)=>({day,crops:fill(0),limit:fill(10),standing:fill(6)}))
  h[7].standing[3]=8
  h[7].standing[4]=3
  h[365].standing[5]=0
  const curve=fitTurnover([h,h])
  assert.ok(Math.abs(curve[0][0][3]-.5)<1e-8)
  assert.ok(Math.abs(curve[0][0][4]+.5)<1e-8)
  assert.equal(curve[3][12][5],-1)
  assert.equal(curve[0][0][1],0)
  assert.throws(()=>fitTurnover([h,h,h]))
})

test('Empty plots can regenerate without refilling a full neighbour or pooling a harvest',()=>{
  const site={x:0,z:0}
  const bins=[{stock:0,capacity:10,reach:[2]},{stock:10,capacity:10,reach:[0]}]
  const g=new Grounds([site],[bins,...Array.from({length:14},()=>[])])
  const field={seasons:[{weeks:[{share:fill(1),net:fill(99)}]}],stock:fill(0),capacity:fill(0),
    turnover:[[fill(.5)]],grown:0,loss:0,picked:0}
  field.stock[0]=10
  field.capacity[0]=20
  trackFieldBalance(field)
  const w={quarter:0,weekly:{field:{field,arm:'B'}}}
  const snapshot=structuredClone(bins)
  assert.equal(seasonalSupply(g,site,field,0),5)
  assert.deepEqual(bins,snapshot)
  const row=openField(w,0)
  const [[taken]]=g.harvest(field,[{request:12,c:site}],row.share)
  assert.equal(field.grown,5)
  assert.equal(taken,5)
  assert.deepEqual(bins.map(b=>b.stock),[0,10])
})

test('A seasonal survey charges travel and recognises a prior site without creating food',()=>{
  activate('rivers')
  const c={x:-44,z:8,cost:0,potential:1,roundSites:{old:{x:-11,z:-13,at:8,potential:15}}}
  const s={x:-11,z:-13,potential:15}
  const grounds=new Grounds([c,s],[[{stock:700,capacity:700,reach:[0,2]}]])
  const field={turnover:[[ [0] ]],seasons:[{weeks:[{share:[1]}]}]}
  const v={rounds:{scouts:0},relief:{trips:[]},catchment:{grounds},field:{field}}
  const w={time:30*8760,region:{km:.2},weekly:v,camps:[c],quarter:12,social:{sites:[s]}}
  const band=[{energy:80,born:0},{energy:70,born:0}]
  assert.equal(circuit(w,c,band,[c,s]),undefined)
  assert.equal(c.cost,0)
  const route=circuit(w,c,band,[c])
  assert.equal(route.returning,true)
  assert.ok(c.cost>0)
  assert.equal(grounds.groups[0][0].stock,700)
  v.relief.trips=[{from:0}]
  assert.equal(circuit(w,c,band,[c]),undefined)
})

test('Pair searches retain incest, pregnancy and availability checks',()=>{
  const w={time:30*8760,weekly:{recentKin:true},lineage:[[0,0,[2]],[1,1,[2]],[2,-25*8760,[]],[3,0,[]]]}
  const m={id:0,born:0,sex:1,parents:[2]},f={id:1,born:1,sex:0,parents:[2]}
  assert.equal(complementary(w,[m],[f]),false)
  const other={...f,id:3,parents:[]}
  assert.equal(complementary(w,[m],[other]),true)
  assert.equal(complementary(w,[{...m,delivery:w.time+24}],[other]),false)
  assert.equal(complementary(w,[m],[{...other,partner:6}]),false)
})

test('An extra gathering needs known safe routes, pays its own travel and creates no partners',()=>{
  activate('rivers')
  const make=i=>({i,c:{x:-44+i*9,z:8,routes:{}},adults:[{unpairedSince:1}],balance:10,need:1,span:7})
  const a=make(0),b=make(1),links=new Map(),rounds={meetings:0,contacts:0}
  const stats={guests:0,gatherings:0,meetingCost:0}
  const w={quarter:8,region:{km:.2},weekly:{rounds,panel:{gatherings:true},stats},social:{ties:{}}}
  assemble(w,[a,b],links,3)
  assert.equal(rounds.meetings,0)
  b.c.routes[0]={x:-44,z:8,at:7}
  assemble(w,[a,b],links,3)
  assert.equal(rounds.meetings,1)
  assert.ok(links.has('0/1') && links.has('1/0'))
  assert.ok(stats.meetingCost>2 && Math.abs(20-a.balance-b.balance-stats.meetingCost)<1e-8)
  assert.equal(a.adults[0].partner,undefined)
})
