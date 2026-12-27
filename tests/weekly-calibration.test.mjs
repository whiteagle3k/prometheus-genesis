import test from 'node:test'
import assert from 'node:assert/strict'
import {watchWorld} from '../src/annualPersistence.js'
import {simplify,project} from '../web/seasonal.mjs'
import {restoreRiver} from '../web/seasonalRiver.mjs'
import {configurePanel} from '../web/frontier.mjs'
import {enableWeekly} from '../web/weekly.mjs'
import {calendar,calibrate,familyBudget,milkAccounts,shapeWeek,disperseGrayling,demographicCensus} from '../web/weeklyCalibration.mjs'

const year=8760
const records=()=>Array.from({length:366},(_,day)=>({day,people:1,
  camps:[[1,2400,4800,Math.max(0,day-7)*2000]]}))
const stats=()=>({milkKcal:0,otherMilkKcal:0,lactationKcal:0,uncoveredKcal:0})
const child=(id,m,age)=>({id,born:-age*year,parents:[m],tribe:0})
const mother=id=>({id,sex:1,born:-26*year,lastDelivery:-300,tribe:0})

test('Only observed days determine storage and the normalized within-season profile',()=>{
  const days=records(),c=calendar(days)
  assert.equal(c.carryDays,3)
  assert.deepEqual(c.shape.map(a=>a.length),[13,13,13,13])
  assert.equal(c.shape[0][0],0)
  assert.ok(c.shape[0][2]>1)
  assert.throws(()=>calendar(days.slice(0,365)))
  const w={weekly:{calibration:{...c,land:true}}}
  const a=Array(13).fill(1)
  shapeWeek(w,{c:{outside:true}},0,a,a)
  assert.equal(a[0],1)
  shapeWeek(w,{c:{}},0,a,a)
  assert.equal(a[0],.5)
})

test('Milk is debited exactly once from eligible donors and reaches younger infants first',()=>{
  const w={time:0,weekly:{stats:stats()}}
  const people=[mother(1),mother(2),child(3,1,.1),child(4,1,.2),child(5,2,.8)]
  const family=familyBudget(w,people)
  for(const x of family)assert.ok(x.production<=720 && x.milk<=x.base)
  assert.equal(family[2].other,0)
  assert.ok(family.some(x=>x.other>0))
  const sum=k=>family.reduce((s,x)=>s+x[k],0)
  assert.equal(sum('production'),sum('milk'))
  assert.ok(Math.abs(sum('food')-sum('base')-.25*sum('milk'))<1e-8)
  const r={family,c:{},need:sum('food')/2400,span:7}
  r.balance=-r.need*3.5
  const rows=milkAccounts(w,r)
  assert.ok(rows.every(x=>Math.abs(x.gap-3.5)<1e-8))
  assert.equal(w.weekly.stats.milkKcal,3.5*sum('milk'))
  assert.equal(w.weekly.stats.lactationKcal,w.weekly.stats.milkKcal/.8)
})

test('An absent donor and excess plant food do not manufacture milk',()=>{
  const w={time:0,weekly:{stats:stats()}}
  const family=familyBudget(w,[child(3,1,.2),child(4,1,.9),child(5,1,1.2)])
  assert.equal(family[0].food,0)
  assert.equal(family[1].food,686)
  const [infant,older]=milkAccounts(w,{family,c:{},need:1,balance:50,span:7})
  assert.equal(infant.gap,7)
  assert.equal(older.gap,0)
  assert.equal(w.weekly.stats.milkKcal,0)
  assert.equal(infant.start,infant.limit)
})

test('Fry can move once within a basin without reseeding a lost population',()=>{
  const site=(x,n,river=0,grayling=true)=>({x,z:0,river,grayling,young:[n,9],eggs:37,amount:2})
  const w={region:{km:1},fish:[site(0,100),site(4,0),site(8,0),site(1,0,1),site(2,0,0,false)]}
  assert.equal(disperseGrayling(w),25)
  assert.deepEqual(w.fish.map(r=>r.young[0]),[75,25,0,0,0])
  assert.ok(w.fish.every(r=>r.eggs===37 && r.amount===2 && r.young[1]===9))
})

test('Demographic warning separates age, kinship and co-residence',()=>{
  const w={time:0,weekly:{},lineage:[]}
  const a={...mother(0),parents:[]},b={...mother(1),sex:0,parents:[],tribe:1}
  assert.deepEqual(demographicCensus(w,[a,b]),{men:1,women:1,possible:1,together:0})
  b.parents=[0]
  assert.equal(demographicCensus(w,[a,b]).possible,0)
})

test('Selective weekly continuation survives JSON restart with separate route memories',async()=>{
  const w=simplify(watchWorld(6648,false,true,true,true,true,true),true,true)
  enableWeekly(w,w.people)
  configurePanel(w)
  w.people[0].routes=[{at:8,net:250}]
  calibrate(w,'B',records())
  assert.equal(w.people[0].routes,undefined)
  await project(w,w.setup)
  const saved=JSON.parse(JSON.stringify(w))
  restoreRiver(saved)
  for(let i=0;i<4;i++){
    await project(w,w.setup)
    await project(saved,saved.setup)
  }
  assert.deepEqual(JSON.parse(JSON.stringify(w)),JSON.parse(JSON.stringify(saved)))
  assert.equal(w.social.stats.sent,w.social.stats.received)
  assert.equal(w.people.length,72+w.counts.births-w.counts.deaths)
  assert.ok(w.weekly.stats.juvenileMoves>0)
})
