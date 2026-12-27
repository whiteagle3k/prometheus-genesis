import test from 'node:test'
import assert from 'node:assert/strict'
import {fitSeasons,startScale,plantBudget,storageLoss,refillAccounts,energyAccount} from '../web/weeklyScale.mjs'
import {milkAccounts} from '../web/weeklyCalibration.mjs'
import {recordActivity,weighOuting} from '../src/routeStudy.js'
import {walkingPace} from '../src/walking.js'

const days=()=>Array.from({length:366},(_,day)=>({
  day,work:2,camps:[[4,2400,0,(day+Math.max(0,day-92))*2400,0,0,0,0,0,day*24,0,0]]
}))
const fixture=arm=>{
  const w={quarter:8,camps:[{x:1,z:2}],weekly:{logistics:{sharing:true},stats:{}}}
  startScale(w,days(),arm)
  return w
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' differs from '+b)

test('Only past deliveries and labour enter the seasonal fit, once per day',()=>{
  const series=days()
  const profile=fitSeasons(series)
  assert.deepEqual(profile.map(p=>p.rate),[.5,1,1,1])
  assert.deepEqual(profile.map(p=>p.peaks[0]),[1,2,2,2])
  assert.deepEqual(profile.map(p=>p.decay),[.01,.01,.01,.01])
  assert.throws(()=>fitSeasons(series.slice(1)))
  series[52].day++
  assert.throws(()=>fitSeasons(series))
  assert.throws(()=>startScale(fixture('L'),days(),'B'))
})

test('Local yields require work, stop at finite supply and do not move with the camp',()=>{
  const w=fixture('B')
  const r={i:0,c:w.camps[0],weatherFactor:1,yieldFactor:1,supply:1,potential:.1,game:0}
  assert.equal(plantBudget(w,r,0,1),0)
  assert.equal(plantBudget(w,r,1,1),.5)
  assert.equal(plantBudget(w,r,12,1),1)
  r.weatherFactor=.6
  assert.equal(plantBudget(w,r,12,1),.6)
  r.c.x++
  assert.equal(plantBudget(w,r,12,1),.1)
  r.c.outside=true
  assert.equal(plantBudget(w,r,12,1),1)
})

test('Spending an existing reserve and changing age do not create or delete kcal',()=>{
  const p={reserve:65000,fatLimit:75000}
  const a=energyAccount(p,2808,24)
  close(a.start*2808,p.reserve)
  close(a.cap*2808,p.fatLimit)
  p.netKcal=(a.start-2)*2808
  const b=energyAccount(JSON.parse(JSON.stringify(p)),1900,8)
  close(b.start*1900,p.netKcal)
  assert.ok(b.cap>=b.start)
  p.netKcal=-2400
  close(energyAccount(p,2400,24).start,-1)
})

test('Debt clears before tissue storage and milk-only infants cannot store solid food',()=>{
  const a={start:-2,limit:8,unit:1}
  close(refillAccounts([a],1),1)
  close(a.gain,1)
  close(refillAccounts([a],3),3)
  close(a.gain,2.8)
  const w=fixture('R')
  const baby=milkAccounts(w,{family:[{a:.2,p:{reserve:0},base:520,milk:0,other:0}],c:{},need:1,balance:10,span:7})[0]
  assert.equal(baby.gap,7)
  assert.equal(refillAccounts([baby],10),0)
  assert.equal(baby.gain,0)
})

test('Food eaten on arrival has no extra night of storage loss',()=>{
  const w=fixture('S')
  const r={span:7,c:{stock:5,preserved:0},production:7,need:1,fish:0}
  close(storageLoss(w,r),5*(1-.99**7))
  r.production+=2
  close(storageLoss(w,r),5*(1-.99**7)+2*(1-.99**3))
  r.c.stock=0
  r.span=1
  assert.equal(storageLoss(w,r),0)
})

test('Long days discourage optional trips without capping walking speed or blocking emergencies',()=>{
  const w={time:16,logisticsStudy:{mobility:true},region:{km:.2,caches:[]}}
  const p={x:0,z:0,genes:{endurance:.5},stamina:80,hunger:38,thirst:0}
  const c={x:0,z:0,size:10,diet:{stock:[120000,0,0]}}
  const choices=()=>[['forage',1,'Gather',{x:10,z:0}],['drink',1,'Water',c]]
  const speed=walkingPace(w)
  recordActivity(w,p,60)
  const options=choices()
  weighOuting(w,p,c,options)
  assert.ok(options[0][1]<1)
  assert.equal(options[1][1],1)
  assert.equal(options[2][0],'return')
  assert.equal(walkingPace(w),speed)
  for(const field of ['load','expedition','trek','drive','pursuit','passage']){
    const list=choices()
    weighOuting(w,{...p,[field]:{until:99}},c,list)
    assert.deepEqual(list,choices())
  }
  c.diet.stock[0]=1000
  const list=choices()
  weighOuting(w,p,c,list)
  assert.deepEqual(list,choices())
  w.time=24
  recordActivity(w,p,1)
  close(p.walkedKm,12.2)
  w.time++
  recordActivity(w,p,1)
  close(p.walkedKm,.2)
})
