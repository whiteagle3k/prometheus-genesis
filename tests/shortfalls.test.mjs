import test from 'node:test'
import assert from 'node:assert/strict'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {countMeal,newDietMemory,winterPlan,observeWinter} from '../src/winterDiet.js'
import {deliver,divideFood,draw,learnDiet,plantKcal,totalKcal} from '../src/nutrition.js'
import {decayStorage,packStorage} from '../src/seasonalStorage.js'
import {herdOpportunity} from '../src/islandHerds.js'
import {preyReturn} from '../src/foodWeb.js'
import {checksum} from '../experiments/living-census.mjs'
import {attachAudit} from '../experiments/winter-audit.mjs'

test('V preserves the K founders, island, RNG and wildlife',()=>{
  for(const seed of studySeeds){
    const v=rangeTrial(seed,'V')
    assert.ok(v.shortfall)
    delete v.shortfall
    v.range.mode='K'
    for(const c of v.tribes){
      assert.deepEqual(c.diet.workCost,[0,0,0])
      assert.equal(c.diet.mix.detailed,true)
      delete c.diet.workCost
      delete c.diet.mix.detailed
    }
    assert.equal(checksum(v),checksum(rangeTrial(seed,'K')))
  }
})

test('Autumn uses only completed winters, with a five-winter lookback and a 90 day ceiling',()=>{
  const w={shortfall:{},time:184*24},f={observations:Array(13).fill(1),gap:2}
  assert.equal(winterPlan(w,f),32)
  for(let i=0;i<40;i++)observeWinter(f,1,0,2000)
  observeWinter(f,2,100000,2000)
  assert.equal(winterPlan(w,f),32)
  observeWinter(f,3,2000,2000)
  assert.equal(winterPlan(w,f),52)
  for(let i=0;i<5;i++){
    observeWinter(f,12,2000,2000)
    observeWinter(f,3,2000,2000)
  }
  assert.equal(winterPlan(w,f),32)
  f.winters.push(89)
  assert.equal(winterPlan(w,f),90)
  assert.equal(winterPlan({...w,time:275*24},f),0)
})

test('Acorn energy is a subset through splitting, preserving, decay and consumption',()=>{
  const c=rangeTrial(731,'V').tribes[0]
  c.diet.stock.fill(0)
  deliver(c,{load:1,cargo:'fruit',plant:8})
  const oak=Math.round(.9*plantKcal(8,c.diet))
  assert.equal(c.diet.stock[9],oak)
  assert.equal(totalKcal(c.diet.stock),oak)
  deliver(c,{load:1,cargo:'fruit',plant:5})
  const child={}
  divideFood(c,child,.5)
  assert.ok(child.diet.mix.detailed)
  const a=child.diet.stock,b=c.diet.stock
  assert.equal(a[9]+b[9],oak)
  const cache=[0,0,0],waste=[0,0,0],before=a[0]
  packStorage(a,cache,waste,{saved:0,processed:0})
  const loss=decayStorage(cache,20,true)
  const meal=draw(cache,100)
  assert.equal(cache[0]+meal[0]+waste[0]+loss[0],before)
  assert.ok(cache[9]>0 && cache[9]<cache[4])
  const m=newDietMemory()
  countMeal(m,meal,true)
  assert.equal(m.fat,.18*meal[9]+.86*(meal[4]-meal[9]))
  assert.equal(m.kcal,100)
})

test('A more costly haul lowers the learned preference even with identical deliveries',()=>{
  const c=rangeTrial(731,'V').tribes[0],d=c.diet
  d.hours=[40,40,40]
  d.returns=[605*40,577*40,180*40]
  d.workCost=[10000,5000,1000]
  const before=d.expense
  learnDiet(c)
  assert.ok(d.weights[0]<d.weights[1])
  assert.equal(d.expense,before)
  assert.equal(d.workCost[0],9300)
})

test('Local encounters change prey ranking, rut timing conserves seasonal hazard',()=>{
  assert.ok(preyReturn(.9,20,2)>preyReturn(.1,20,2))
  assert.ok(preyReturn(.9,20,2)>preyReturn(.9,45,2))
  assert.ok(preyReturn(.9,20,2)>preyReturn(.9,8,2))
  const dam={kind:0,born:-4*8760,condition:1,yearDays:365,canMate:()=>true}
  function miss(n,shortfall){
    let p=1
    for(let i=184;i<184+n;i++)
      p*=1-herdOpportunity({time:i*24,yearDays:365,riverFood:{},shortfall},dam,.3)
    return p
  }
  assert.ok(miss(19,true)<miss(19,false))
  assert.ok(Math.abs(miss(61,true)-miss(61,false))<1e-12)
})

test('A fatal-hour journal captures the last hour, with no change to the control stream',()=>{
  const a=rangeTrial(731,'K'),b=rangeTrial(731,'K'),events=[]
  attachAudit(b,'K',731,e=>events.push(e),true)
  for(const w of [a,b]){
    for(let i=0;i<48;i++)tick(w)
    Object.assign(w.people[0],{hp:-1,hunger:110,reserve:0,thirst:0,fatal:'Hunger'})
    tick(w)
  }
  assert.equal(checksum(a),checksum(b))
  const e=events[0]
  assert.equal(e.days.length,3)
  assert.equal(e.days[0].from,e.at-48)
  const s=e.days.at(-1).state
  assert.equal(s.at,e.at)
  assert.ok(s.work && 'plantKm' in s && 'fishKm' in s && 'gameKm' in s)
})
