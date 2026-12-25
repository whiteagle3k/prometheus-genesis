import test from 'node:test'
import assert from 'node:assert/strict'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {checksum} from '../experiments/living-census.mjs'
import {troutPortion,takeSession,attempts,viableSplit} from '../src/riverFood.js'
import {fishingMethod} from '../src/leanSeason.js'
import {fosterCarer,nurse} from '../src/households.js'
import {expenditure,spend,energyBalance,hungerKcal} from '../src/nutrition.js'
import {watchSearch} from '../experiments/search-windows.mjs'
import {seekHelp} from '../src/exchange.js'
import {hospitality} from '../src/alliances.js'
import {planBasket} from '../src/gathering.js'

test('X uses exactly the V people, animals, map, camps and opening supplies',()=>{
  for(const seed of studySeeds){
    const x=rangeTrial(seed,'X')
    assert.ok(Object.values(x.foodAccess).every(v=>v===0))
    delete x.foodAccess
    x.range.mode='V'
    assert.equal(checksum(x),checksum(rangeTrial(seed,'V')))
  }
})

test('Fishing mass and energy change together only in the autumn run',()=>{
  const w={time:214*24,yearDays:365,foodAccess:{}}
  assert.deepEqual(troutPortion(w),{grams:270,kcal:172})
  assert.deepEqual(troutPortion({...w,foodAccess:null}),{grams:187.5,kcal:119})
  w.time=275*24
  assert.deepEqual(troutPortion(w),{grams:187.5,kcal:119})
})

test('A brush fence costs wood, needs a check, shares its clock and depletes actual adults',()=>{
  const w=rangeTrial(731,'X'),p=w.people[0],r=w.fish[0]
  r.amount=r.capacity
  w.weather=0
  w.time=214*24
  p.practice={fish:12}
  const brush={x:r.x,z:r.z,available:1,take(n){this.available-=n;return n}}
  w.wood=[brush]
  assert.equal(fishingMethod(w,p,r),'build')
  assert.equal(brush.available,0)
  const base=attempts(w,r,'trap'),stock=r.available
  w.time+=12
  assert.equal(attempts(w,r,'trap'),base+3)
  assert.equal(r.available,stock)
  const catchCount=takeSession(w,r,'trap',1)
  assert.ok(catchCount>0)
  assert.equal(r.available,stock-catchCount)
  assert.equal(attempts(w,r,'trap'),base)
  w.time+=72
  assert.equal(fishingMethod(w,p,r),'solo')
})

test('Camp knowledge permits earlier journeys without accessing a remote stock',()=>{
  for(const arm of ['V','X']){
    const w=rangeTrial(731,arm),c=w.tribes[0]
    w.time=200*24
    c.outlook={recent:.6}
    c.water=20
    c.contacts={1:{at:w.time,x:c.x,z:c.z}}
    c.provisionNews={1:{at:w.time,surplus:true}}
    const adults=w.people.filter(p=>p.tribe===0 && w.time-p.born>=18*8760)
    for(const a of adults)Object.assign(a,{x:c.x,z:c.z,hp:100,hunger:20,energy:100,thirst:0})
    const donor=()=>{throw Error('remote lookup')}
    Object.defineProperty(w.tribes[1],'food',{get:donor})
    seekHelp(w,c,adults,()=>{},3.2)
    assert.equal(adults.filter(a=>a.errand).length,arm==='X'?1:0)
  }
})

test('A milk-dependent child can visit only with a capable carer and a host invitation',()=>{
  const w=rangeTrial(731,'X'),[home,host]=w.tribes
  const adults=w.people.filter(p=>p.tribe===0 && w.time-p.born>=18*8760)
  const child=w.people.find(p=>p.tribe===0 && !adults.includes(p))
  const a=adults[0]
  w.time=200*24
  Object.assign(child,{born:w.time-4,guardian:a.id,parents:[a.id],x:home.x,z:home.z})
  Object.assign(a,{hunger:10,lactatingUntil:0,x:home.x,z:home.z})
  for(const p of adults.slice(1))p.load=1
  Object.assign(home,{size:adults.length+1,food:0,outlook:{recent:.6,gap:5}})
  home.diet.stock.fill(0)
  Object.assign(host,{x:home.x,z:home.z,size:8})
  w.alliances.ties['0/1']={until:w.time+24}
  home.provisionNews={1:{donor:1,invited:true,at:w.time,seats:3,surplus:true,x:host.x,z:host.z}}
  const people=[...adults,child],calls=[]
  const visit=()=>hospitality(w,people,group=>calls.push(group))
  visit()
  assert.equal(calls.length,0)
  a.lactatingUntil=w.time+24
  visit()
  assert.deepEqual(calls,[[a,child]])
  assert.equal(w.foodAccess.milkVisits,1)
  assert.equal(viableSplit(w,home,people,[child]),false)
})

test('A foster infant receives the remainder from a second helper, with a real energy debit',()=>{
  const w=rangeTrial(731,'X'),c=w.tribes[0]
  const [a,b]=w.people.filter(p=>p.sex && p.tribe===0 && w.time-p.born>=18*8760)
  const p=w.people.find(q=>q.tribe===0 && q!==a && q!==b)
  Object.assign(p,{born:w.time-3,hunger:70,x:c.x,z:c.z,parents:[],guardian:null})
  for(const q of [a,b])Object.assign(q,{x:c.x,z:c.z,hunger:10,lactatingUntil:w.time+50,
    youngest:null,milkAt:w.time,milkUsed:0,ill:false})
  a.milkUsed=20
  const group=[a,b,p]
  assert.equal(fosterCarer(w,p,group),a)
  nurse(w,p,group)
  assert.equal(a.milkUsed,30)
  assert.equal(b.milkUsed,20)
  assert.equal(w.households.stats.milk,30)
  assert.equal(w.households.stats.cost,37.5)
  assert.equal((a.hunger+b.hunger-20)*hungerKcal,37.5)
})

test('Finite root work includes preparation and gross cost replaces the stationary rate once',()=>{
  const w=rangeTrial(731,'X'),c=w.tribes[0]
  const p=w.people.find(p=>p.tribe===0 && w.time-p.born>=18*8760)
  Object.assign(p,{action:'forage',x:c.x,z:c.z})
  const site={x:c.x,z:c.z,kind:12,available:100}
  const a=planBasket({...w,foodAccess:null},p,c,site)
  const b=planBasket(w,p,c,site)
  assert.equal(b.rate,Math.round(a.rate*.85))
  const prior=c.diet.expense
  p.dugAt=w.time-1
  spend(w,c,p,0,1)
  const full=Math.max(expenditure(w,p,0,1),Math.round(4.54*p.body.mass))
  assert.equal(c.diet.expense-prior,full)
  w.time++
  spend(w,c,p,0,1)
  assert.equal(c.diet.expense-prior,full+expenditure(w,p,0,1))
})

test('Wolf window sampling has no effect on a world or its energy balance',()=>{
  const a=rangeTrial(731,'X'),b=rangeTrial(731,'X'),observer=watchSearch(b)
  for(let i=0;i<72;i++){
    tick(a)
    observer.before()
    tick(b)
    observer.after(false)
  }
  assert.equal(energyBalance(b),0)
  assert.equal(checksum(a),checksum(b))
})
