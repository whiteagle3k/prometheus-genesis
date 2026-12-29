import {test} from 'node:test'
import assert from 'node:assert/strict'
import {activate} from '../src/island.js'
import {Grounds} from '../tools/territory.mjs'
import {changePlot,fitPlots,camps,referrals,startTrial} from '../tools/field-trials.mjs'
import {renewHabitat,habitatCensus} from '../web/settlement.mjs'
import {moveFamily,year} from '../web/weeklyFamilies.mjs'

const fill=n=>Array(15).fill(n)
const yearTrace=()=>Array.from({length:366},(_,day)=>({
  standing:fill(day<7?5:3),limit:fill(10),grown:fill(day<7?0:1),shed:fill(day<7?0:3),crops:fill(0)
}))

test('Natural loss and simultaneous growth are observable even when net production is negative',()=>{
  const hist=yearTrace()
  const [[ [c] ]]=fitPlots([hist,hist])
  assert.ok(Math.abs(c.net-c.growth+c.shed)<1e-8)
  assert.ok(Math.abs(c.loss-.5)<1e-8)
  assert.ok(Math.abs(c.rate-.2)<1e-8)
  assert.throws(()=>fitPlots([hist]))
})

test('Local refill respects empty space and the observed production bound',()=>{
  const row={stock:1,capacity:10}
  assert.equal(changePlot(row,.8,.2),2)
  assert.equal(changePlot(row,-.5,0),-1.5)
  row.stock=10
  assert.equal(changePlot(row,1,1),0)
})

test('Outer growth and end-of-season losses balance with or without residents',()=>{
  const c={outside:true,capacity:[100,0,0],potential:12,wild:[40,0,0]}
  const w={quarter:0,camps:[c],people:[],weekly:{catchment:{area:100},rounds:{},
    landscape:{policy:'area',opening:[40,0,0],grown:[0,0,0],unmet:[0,0,0],netPlant:40},
    corridor:{fit:[{days:10,mix:[1,0,0],peak:1}],harvest:[0,0,0]}}}
  startTrial(w,[yearTrace(),yearTrace()],'X')
  renewHabitat(w,1,1)
  const before=c.wild[0]
  w.weekly.trial.closeCells(w)
  assert.ok(before>40 && c.wild[0]<before)
  assert.equal(habitatCensus(w).standing[0],c.wild[0])
})

test('A field camp takes a finite load from remote plots and leaves the home catchment alone',()=>{
  activate('rivers')
  const s={x:-11,z:-13,at:8},c={x:-44,z:8,stock:42,preserved:0,roundSites:{s}}
  const plots=[{reach:[2,2],stock:8},{reach:[0,2],stock:19}]
  const grounds=new Grounds([c,s],[plots])
  const stats={landed:0,emptyTrips:0,trips:0,walkKm:0}
  const w={region:{km:.25},quarter:8,weekly:{catchment:{grounds,effort:[{rate:2}]},trial:{stats},relief:{trips:[]}}}
  const r={c,need:5,request:26,fieldWork:20,weatherFactor:1,weights:fill(1),adults:[1,2,3].map(id=>({id,energy:50,agent:{}}))}
  const taken=[[1]]
  camps(w,[r],taken,[1],2)
  assert.ok(stats.landed>0 && stats.landed<=11.28)
  assert.equal(stats.landed,r.fieldParty.load)
  assert.equal(plots[1].stock+stats.landed,19)
  assert.equal(plots[0].stock,8)
  w.weekly.relief.trips=[{crew:[1]}]
  camps(w,[r],taken,[1],2)
  assert.equal(stats.trips,1)
})

test('A paid referral needs two fresh peaceful paths and leaves matchmaking to the family model',()=>{
  const make=i=>({i,c:{outside:true,column:i+1,lateral:0,x:1+i,z:0,routes:{}},adults:[{born:0,unpairedSince:0}],balance:15,need:2,span:7})
  const a=make(0),b=make(1),c=make(2)
  const w={time:24*year,quarter:96,social:{ties:{}},weekly:{landscape:{},relief:{trips:[]},trial:{stats:{referrals:0,referralCost:0}}}}
  const links=new Map()
  a.c.routes[1]={...b.c,at:96}
  b.c.routes[2]={...c.c,at:90}
  referrals(w,[a,b,c],links,8)
  assert.equal(links.size,0)
  b.c.routes[2].at=96
  w.social.ties['0/2']={hostile:97}
  referrals(w,[a,b,c],links,8)
  assert.equal(links.size,0)
  delete w.social.ties['0/2']
  referrals(w,[a,b,c],links,8)
  assert.equal(links.get('0/2'),24)
  assert.ok(links.referrals.has('2/0') && a.balance<15 && c.balance===14)
  assert.equal(a.adults[0].partner,undefined)
})

test('A moving carer takes a dependent teenager, leaving unrelated residents in place',()=>{
  const p={id:1,tribe:0,born:0,parents:[]},teen={id:2,tribe:0,born:14*year,parents:[1]},other={id:3,tribe:0,born:14*year,parents:[4]}
  const w={time:28*year,people:[p,teen,other],camps:[{},{x:2,z:5,cost:0}],weekly:{trial:{referrals,stats:{relativesMoved:0}}},counts:{relocations:0}}
  moveFamily(w,p,1,12)
  assert.deepEqual(w.people.map(x=>x.tribe),[1,1,0])
  assert.equal(w.weekly.trial.stats.relativesMoved,1)
})
