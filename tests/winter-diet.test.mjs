import test from 'node:test'
import assert from 'node:assert/strict'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {countMeal,newDietMemory,updateDiet,variedDiet,winterPlan} from '../src/winterDiet.js'
import {deliver,divideFood,eat,energyBalance} from '../src/nutrition.js'
import {attempts,takeSession} from '../src/riverFood.js'
import {herdOpportunity} from '../src/islandHerds.js'
import {graze} from '../src/foodWeb.js'
import {metabolicHour,canEat,residual} from '../src/reserves.js'
import {feedPack,balance} from '../src/wolves.js'
import {markCarcass} from '../src/wolfResilience.js'
import {Carcass} from '../src/resources.js'
import {fieldMeatKcal} from '../src/calibration.js'
import {storeTarget} from '../src/stewardship.js'
import {dietObserver} from '../experiments/diet-observer.mjs'
import {checksum} from '../experiments/living-census.mjs'

test('K and J differ initially only in intervention flags and empty diet memories',()=>{
  for(const seed of studySeeds){
    const j=rangeTrial(seed,'J'),k=rangeTrial(seed,'K')
    assert.ok(k.winterDiet && !j.winterDiet)
    delete k.winterDiet
    k.range.mode='J'
    for(const c of k.tribes){
      assert.deepEqual(c.diet.mix,newDietMemory())
      delete c.diet.mix
    }
    assert.equal(checksum(k),checksum(j))
  }
})

test('Recording meals, work and catches leaves the control stream unchanged',()=>{
  const a=rangeTrial(731,'J'),b=rangeTrial(731,'J')
  const observer=dietObserver(b)
  for(let i=0;i<48;i++){
    tick(a)
    tick(b)
    if(b.time%24===0)observer.day()
  }
  assert.equal(checksum(a),checksum(b))
  assert.equal(energyBalance(b),0)
})

test('A wolf can eat only available kg and the bounded surplus is paid from its kill',()=>{
  for(const arm of ['J','K']){
    const w=rangeTrial(731,arm)
    const wolf=w.animals.find(a=>a.kind===7 && w.time-a.born>=8760)
    metabolicHour(w,wolf,null,[wolf])
    const meat=new Carcass(w,w.animals.find(a=>a.kind===0),15,'wolf')
    w.carcasses.push(meat)
    const before=wolf.kcal
    markCarcass(w,wolf,meat)
    assert.equal(Boolean(w.ranges.packs[wolf.pack].mealSite),arm==='K')
    feedPack(w,[wolf],meat)
    const kg=15-meat.available
    assert.ok(kg>0)
    assert.equal(kg,Math.min(Math.round(7*wolf.body),Math.floor((wolf.normal-before+
      (arm==='K'?Math.round(7*wolf.body)*fieldMeatKcal:2*wolf.daily))/fieldMeatKcal)))
    assert.equal(canEat(wolf),false)
    assert.equal(balance(w,'wolf'),0)
    assert.ok(Math.abs(residual(w))<1e-6)
  }
})

test('Only winter deer reduce browse intake and no hidden ration appears',()=>{
  const base=rangeTrial(731,'K')
  const site=base.groves[0]
  for(const [kind,day,demand] of [[0,0,1],[0,276,59/89],[1,276,1]]){
    const w={winterDiet:true,time:day*24,yearDays:365,fieldwork:{winter:true,winterGrazed:0},foodWeb:{grazed:0}}
    const a={kind,x:site.x,z:site.z},g={...a,browse:0,dormant:0}
    assert.equal(graze(w,a,[g]),0)
    if(day)g.dormant=1
    else g.browse=1
    assert.equal(graze(w,a,[g]),1)
    assert.equal(w.foodWeb.grazed,demand)
    assert.equal(g.browse+g.dormant,1-demand)
  }
})

test('A hungry season affects later breeding but cannot bypass capacity or current readiness',()=>{
  const w={winterDiet:true,time:190*24,yearDays:365,riverFood:{}}
  for(const kind of [0,1]){
    const dam={kind,born:-4*8760,condition:1,yearDays:365,canMate:()=>true}
    const full=herdOpportunity(w,dam,.25)
    dam.seasonCondition=.6
    assert.ok(herdOpportunity(w,dam,.25)<full)
    assert.equal(herdOpportunity(w,dam,1),0)
    dam.canMate=()=>false
    assert.equal(herdOpportunity(w,dam,0),0)
  }
})

test('A paid drive reflects density and season, retaining the solo and stock bounds',()=>{
  const w=rangeTrial(731,'K'),r=w.fish[0]
  r.amount=r.capacity
  assert.equal(attempts(w,r,'drive'),7)
  assert.equal(attempts(w,r,'solo'),2)
  w.time=225*24
  assert.equal(attempts(w,r,'both'),14)
  r.amount=3
  const n=takeSession(w,r,'both',1)
  assert.equal(r.available+n,3)
  r.amount=0
  assert.equal(takeSession(w,r,'drive',1),0)
})

test('A meal counts food subsets once, and severe hunger overrides dietary preference',()=>{
  const mix=newDietMemory()
  countMeal(mix,[1000,0,0,1000,0,0,0,0,0])
  assert.deepEqual([mix.kcal,mix.protein,mix.fat],[1000,40,20])
  updateDiet(mix)
  const c={size:12,food:24,diet:{mix}},p={stamina:60,hunger:20}
  const options=[['hunt',1,'',{}],['forage',1,'',{kind:8}],['forage',1,'',{kind:3}],['fish',0,'',{}]]
  variedDiet(p,c,options)
  assert.ok(options[0][1]>1 && options[1][1]>1)
  assert.equal(options[2][1],1)
  assert.equal(options[3][1],0)
  const old=structuredClone(options)
  variedDiet({...p,hunger:75},c,options)
  assert.deepEqual(options,old)
})

test('Unheated roots are adjusted once at delivery and retain the correct stock subset on transfer',()=>{
  for(const [arm,fire,kcal] of [['J',0,2300],['K',0,1840],['K',1,2300]]){
    const w=rangeTrial(731,arm),c=w.tribes[0]
    c.fire=fire
    c.diet.stock.fill(0)
    deliver(c,{load:1,cargo:'fruit',plant:3})
    assert.equal(c.diet.stock[0],kcal)
    assert.equal(c.diet.stock[3],kcal)
    const dest={}
    divideFood(c,dest,1)
    assert.equal(dest.diet.stock[3],kcal)
    eat(dest,{hunger:60})
    assert.equal(dest.diet.eaten[0],kcal)
    if(arm==='K'){
      assert.equal(dest.diet.mix.kcal,kcal)
      assert.equal(c.diet.mix.kcal,0)
    }
  }
})

test('A forecast uses only known winter months, keeps the full 90 days as a ceiling and expires',()=>{
  const w={time:190*24,winterDiet:true,yearDays:365}
  const f={gap:0,observations:[]}
  assert.equal(winterPlan(w,f),30)
  f.observations[12]=1.2
  f.observations[1]=0
  f.observations[2]=.5
  assert.equal(winterPlan(w,f),45)
  f.observations[12]=0
  f.observations[2]=0
  f.gap=7
  assert.equal(winterPlan(w,f),90)
  f.winterTarget=0
  assert.equal(storeTarget(w,{outlook:f}),0)
  w.time=275*24
  assert.equal(winterPlan(w,f),0)
})

test('K retains diet and condition memory across a JSON snapshot',async()=>{
  const {Timeline}=await import('../src/timeline.js')
  const history=Timeline.fresh(rangeTrial(6648,'K'))
  for(let i=0;i<60;i++)history.advance()
  const restored=Timeline.restore(JSON.parse(JSON.stringify(history.snapshot())))
  assert.equal(restored.origin.rules.range,'K')
  assert.ok(restored.current.tribes.some(c=>c.diet.mix.kcal>0))
  assert.ok(restored.current.animals.some(a=>a.seasonCondition>0))
  for(let i=0;i<24;i++){
    history.advance()
    restored.advance()
  }
  assert.equal(checksum(restored.current),checksum(history.current))
})

test('The diagnostic control keeps J autumn effort, with all other K features active',async()=>{
  const {gatherNeed}=await import('../src/seasons.js')
  const w=rangeTrial(731,'K'),c=w.tribes[0]
  w.time=200*24
  c.food=2*c.size
  c.outlook={gap:0,winterTarget:0}
  assert.equal(gatherNeed(w,c,.3),.3)
  w.fixedAutumn=true
  assert.equal(storeTarget(w,c),30)
  assert.equal(gatherNeed(w,c,.3),1.12)
  assert.ok(c.diet.mix && w.winterDiet)
})
