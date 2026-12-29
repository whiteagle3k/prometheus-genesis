import {familyCalendar} from '../src/demography.js'
import {provisionFromStart} from '../src/routeStudy.js'
import {observeStores} from './food-classes.mjs'
import {studySite} from './validation-islands.mjs'
// One complete hourly year. Save only synthetic statistics for publication.
import {mainlandWatch} from '../src/annualPersistence.js'
import {dist,returnSteps} from '../src/island.js'
import {tick} from '../src/world.js'
import {prepareAgents} from '../src/entities.js'
import {participants} from '../web/participants.mjs'
import {totalKcal,energyBalance} from '../src/nutrition.js'
import {Grove,hydrate} from '../src/resources.js'
import {writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const mainland=process.argv.at(-1)==='--mainland'
const network=mainland || process.argv.at(-1)==='--camps'
const [index,arm,file,previous]=process.argv.slice(2,network?-1:undefined)
const {seed,island}=studySite(index,mainland)
assert.ok(arm==='A'||arm==='B')
const w=previous?hydrate(JSON.parse(readFileSync(previous))):mainland?mainlandWatch(seed):island(network||arm==='B',network && arm==='B')
assert.equal(!!w.riverAccess,network||arm==='B')
assert.equal(!!w.campNetwork,network && arm==='B')
assert.equal(w.setup.geo==='earth',mainland)
assert.equal(w.origin,seed)
const stress=process.env.EVOSIM_BASIN_REMOVALS
let remove
if(stress){
  assert.ok(mainland && previous && process.env.EVOSIM_SCALE_CHECK==='1' && stress!==file+'.days')
  const reference=JSON.parse(readFileSync(stress))
  assert.equal(reference[0].seed,w.origin)
  remove=(await import('./basin-pressure.mjs')).pressure(reference)
}
const extra=process.env.EVOSIM_SCALE_CHECK==='1'
if(process.env.EVOSIM_RANGE_HOURLY==='1'){
  assert.ok(extra && previous && w.time===17528 && w.demography)
  familyCalendar(w)
}
if(extra)assert.ok(previous && w.logisticsStudy?.sharing && !process.env.EVOSIM_LOGISTICS)
assert.equal(w.time,extra?17528:previous?8768:8)
if(process.env.EVOSIM_FRONTIER==='B' && !previous)w.reliefStudy={calls:0,reviews:0,gatherHours:0}
if(process.env.EVOSIM_FRONTIER)assert.equal(!!w.reliefStudy,process.env.EVOSIM_FRONTIER==='B')
if(process.env.EVOSIM_ROUTES==='B' && !previous)w.routeStudy={}
// The matched provisioning study keeps the same travelling and nursing
// rules from the first hour through both calibration and validation.
const dayOne=process.env.EVOSIM_DAY_ONE==='1'
if(dayOne){
  assert.ok(w.routeStudy && w.metricWalking && w.range.needFirst && !process.env.EVOSIM_LOGISTICS)
  if(!previous)provisionFromStart(w)
  // Separate post-study replay. The matched panels retain the original trip rules.
  if(process.env.EVOSIM_TRIP_BIRTH==='1')w.logisticsStudy.birthsInTransit=true
  assert.ok(w.logisticsStudy?.dayOne && w.logisticsStudy.carry && w.logisticsStudy.sharing)
}
if(process.env.EVOSIM_LOGISTICS){
  assert.ok(previous && w.routeStudy && w.metricWalking && w.range.needFirst)
  assert.ok(['travel','combined','carry','mobility'].includes(process.env.EVOSIM_LOGISTICS))
  w.logisticsStudy={sharing:process.env.EVOSIM_LOGISTICS!=='travel'}
  if(process.env.EVOSIM_LOGISTICS==='mobility')w.logisticsStudy.mobility=true
  if(process.env.EVOSIM_LOGISTICS==='carry')Object.assign(w.logisticsStudy,{carry:true,separated:0,carriedHours:0})
}
const trace=process.env.EVOSIM_ROUTES?(await import('./routeAudit.mjs')).routeAudit(w,file,previous):process.env.EVOSIM_TRACE==='1'?(await import('./hungerTrace.mjs')).hungerTrace(w,file,previous):null
const backend=participants({...process.env,EVOSIM_ENTITIES:'native'})
const losses=[],days=[],n=x=>Math.round(x*100)/100
const km=(r,c)=>Math.max(dist(r,c),returnSteps(r,c))*w.region.km
const sum=(list,f)=>list.reduce((s,r)=>s+f(r),0)
const local=(c)=>sum(w.region.caches,a=>a.owner===c.id && a.x===c.x && a.z===c.z?totalKcal(a.stock):0)
w.onLoss=(p,c)=>{
  if(p.reason!=='Hunger')return
  trace?.capture(p,c)
  const stocks=w.fish.filter(r=>r.available)
  const d=stocks.map(r=>km(r,c))
  const nearest=Math.min(...d)
  losses.push({seed,arm,hour:w.time-8,camp:c.id,person:p.id,age:Math.floor((w.time-p.born)/8760),
    action:p.action,homeKm:n(dist(p,c)*w.region.km),pantry:totalKcal(c.diet.stock),cache:local(c),
    carried:sum(w.people,q=>!q.died&&q.tribe===c.id&&q.cargo==='fish'&&q.load>0?q.catchKcal||0:0),
    nearbyAdults:sum(stocks,(r)=>km(r,c)<=1?r.available:0),
    dayTripAdults:sum(stocks,r=>km(r,c)<=7?r.available:0),
    nearestKm:Number.isFinite(nearest)?n(nearest):null,
    plants:w.groves.filter(r=>r.available && km(r,c)<=3).length,
    game:w.animals.filter(a=>!a.dead&&a.kind<6&&dist(a,c)*w.region.km<=3).length,
    people:c.size})
}
const inventory=(dayOne || previous) && w.logisticsStudy?.sharing ? observeStores(w) : null
const feeding={mother:0,other:0,misses:0,absent:0}
if(dayOne){
  const offer=w.onMilkOffer,search=w.onNursingSearch
  w.onMilkOffer=(p,m,need,amount,why)=>{
    offer?.(p,m,need,amount,why)
    if(w.time-p.born<4380)feeding[p.parents[0]===m.id?'mother':'other']+=amount
  }
  w.onNursingSearch=(p,n,need)=>{
    search?.(p,n,need)
    if(w.time-p.born>=4380)return
    if(!n)feeding.misses++
    const m=w.people[p.parents[0]]
    if(m && !m.died && dist(m,p)>5)feeding.absent++
  }
}
// A private process per hourly trial. Observe the actual crop update
// independently of human deliveries and herbivore removals.
const turnover=process.env.EVOSIM_CROP_AUDIT==='1'?
  {grown:Array(15).fill(0),shed:Array(15).fill(0)}:null
if(turnover){
  const daily=Grove.prototype.daily
  Grove.prototype.daily=function(world){
    const before=this.amount
    daily.call(this,world)
    const delta=this.amount-before
    turnover[delta<0?'shed':'grown'][this.kind]+=Math.abs(delta)
  }
}
let bank=0
w.onBankHour=()=>bank++
try{
  for(let day=0;day<=365;day++){
    const pressure=remove?.(w,day)
    const camps=w.tribes.map(c=>[c.size,totalKcal(c.diet.stock),local(c),...c.diet.delivered,...c.diet.eaten,...c.diet.waste])
    days.push({seed,arm,day,people:w.people.length-w.counts.deaths,hunger:losses.length,
      grams:w.foodAccess.fishGrams,bank,camps,trout:sum(w.fish,r=>r.grayling?0:r.available),grayling:sum(w.fish,r=>r.grayling?r.available:0)})
    if(pressure)days.at(-1).pressure=pressure
    if(trace?.crops){
      const standing=Array(15).fill(0),limit=Array(15).fill(0)
      for(const g of w.groves){standing[g.kind]+=g.amount;limit[g.kind]+=g.capacity}
      if(turnover)Object.assign(days.at(-1),{grown:[...turnover.grown],shed:[...turnover.shed]})
      Object.assign(days.at(-1),{standing,limit,crops:[...trace.crops]})
    }
    if(dayOne)days.at(-1).care={...feeding,linked:w.logisticsStudy.carriedHours,corrected:w.logisticsStudy.separated}
    if(inventory){
      let reserve=0,work=0,adults=0
      for(const p of w.people)if(!p.died){
        reserve+=p.reserve??0
        const years=(w.time-p.born)/8760
        if(years>=18)adults++
        if(years>=10)work+=years<16||years>=55?.58:1
      }
      Object.assign(days.at(-1),{inventory:inventory(),reserve,work,adults,
        expense:sum(w.tribes,c=>c.diet.expense),draw:w.provisioning.used,refill:w.provisioning.stored})
    }
    if([3,30,60,90,120,180,270,365].includes(day))console.log(seed,arm,day,days.at(-1).people,losses.length,n(w.foodAccess.fishGrams/1000))
    if(day===365)break
    for(let i=0;i<24;i++){trace?.before();await prepareAgents(w,backend);tick(w);trace?.after()}
    if(losses.length)writeFileSync(file+'.loss',JSON.stringify(losses))
    if(day%10===9)writeFileSync(file+'.days',JSON.stringify(days))
  }
  writeFileSync(file+'.loss',JSON.stringify(losses))
  writeFileSync(file+'.days',JSON.stringify(days))
  trace?.finish()
  console.log('balance',energyBalance(w))
  writeFileSync(file,JSON.stringify(w))
}finally{await backend.close()}
