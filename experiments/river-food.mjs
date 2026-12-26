// Run each arm and island in a separate process. No policy service or immigration.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {rangeTrial} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {balance} from '../src/wolves.js'
import {energyBalance} from '../src/nutrition.js'
import {season} from '../src/species.js'
import {residual} from '../src/reserves.js'
import {storeObserver} from './store-observer.mjs'
import {shortfallObserver} from './shortfall-observer.mjs'
import {dietObserver} from './diet-observer.mjs'
import {checksum} from './living-census.mjs'

const [out,arm,id,mode='settled',duration='10',study]=process.argv.slice(2)
const seed=Number(id),years=Number(duration)
import {watchSearch} from './search-windows.mjs'
import {observeLimits} from './bottlenecks.mjs'
import {allLimitArms} from '../src/bottlenecks.js'
import {observeChain} from './provision-chain.mjs'
const limits=study==='limits'||study==='chain'
const access=study==='access'||limits
const experiment=limits && allLimitArms.includes(arm)
if(limits)assert.ok((arm==='AD'||experiment) && mode==='settled')
const diagnostics=['ZhuntOff','ZbufferOff','Zprivate']
const pressure=experiment||access && (arm==='Z'||arm==='AA'||arm==='AB'||arm==='AC'||arm==='AD'||arm==='ACrest'||arm==='ACmilk'||arm==='AAcare'||diagnostics.includes(arm))
const audit=study==='shortfall'||access
assert.ok((experiment|| (access?['V','X','Y','Z','AA','AB','AC','AD','ACrest','ACmilk','AAcare',...diagnostics,'Xroots','Xtime','Xbudget']:audit?['K','V']:study==='diet'?['J','K','Kfixed']:['P','J']).includes(arm)) && ['wild','settled','noWolves'].includes(mode))
assert.ok(Number.isInteger(years) && years>0)
const w=rangeTrial(seed,arm==='ACrest'?'AC':arm==='ACmilk'?'AB':arm==='AAcare'?'AA':diagnostics.includes(arm)?'Z':arm==='Kfixed'?'K':['Xroots','Xtime','Xbudget'].includes(arm)?'X':arm), start=w.time
if(diagnostics.includes(arm)||arm==='AAcare')assert.equal(mode,'settled')
if(arm==='ACrest')w.deerRest=true
if(arm==='ACmilk')w.milkStress={hours:0}
if(arm==='AAcare')w.reunion={waiting:[],after:false,milk:0,searches:0}
if(arm==='ZhuntOff')w.resilience.noHunting=true
if(arm==='ZbufferOff')w.noWolfBuffer=true
if(arm==='Zprivate')w.privateKills=true
// The shortfall observer counts all visible selections. Record completed
// strikes here, separately from proposed targets and successful kills.
const hunting={deerAttempts:0,boarAttempts:0}
if(pressure){
  w.onStrike=a=>{
    if(a.kind===0)hunting.deerAttempts++
    if(a.kind===1)hunting.boarAttempts++
  }
}
if(arm==='Xbudget')w.overlapTest={included:0}
if(arm==='Xtime'||arm==='Xbudget'){
  assert.equal(mode,'settled')
  w.timedDig={digTicks:0,adultTicks:0}
}
if(arm==='Xroots'){
  assert.equal(mode,'settled')
  w.legacyDig=true
  w.onDig=()=>w.foodAccess.dugHours++
}
// Headless ablation. Keep observing the forecast, restore J gathering and storage rules.
if(arm==='Kfixed'){
  assert.equal(mode,'settled')
  w.fixedAutumn=true
}
const wild=mode!=='settled'
if(mode==='noWolves'){
  assert.equal(arm,'P')
  w.animals=w.animals.filter(a=>a.kind!==7)
  w.wildlife[7].initial=0
}
if(wild){
  w.people=[]
  for(const c of w.tribes){
    c.fire=c.size=c.water=c.food=c.wood=0
    c.closed=start
    c.diet.stock.fill(0)
  }
  w.nutrition.initial=0
}
const chain=study==='chain'?observeChain(w):null
const diagnosticsView=limits?observeLimits(w,start):null
const stores=storeObserver(w)
const diet=study==='diet'||audit?dietObserver(w):null
const history=audit?shortfallObserver(w,arm,seed,mode,out):null
let hours=0,winterHours=0,winterLoss=0,lastLoss=0,endHour=0
const sum=f=>w.tribes.reduce((n,c)=>n+f(c),0)
const file=join(out,[arm,mode,seed].join('-')+'.ndjson')
const census=pressure || (access && ['Y','Xbudget'].includes(arm))
const causes=['human','wolf','food','age','orphan']
const herd=['deer','boar']
const events=[]
const losses={}
const femaleTake={humanHinds:0,wolfHinds:0,humanSows:0,wolfSows:0}
if(census){
  for(const name of herd)for(const cause of causes)losses[name+'_'+cause]=0
  w.onUngulateLoss=(a,cause)=>{
    if(a.kind>1)return
    if(chain && a.sex && w.time-a.born>=2*8760 && (cause==='human'||cause==='wolf'))
      femaleTake[cause+(a.kind?'Sows':'Hinds')]++
    losses[herd[a.kind]+'_'+cause]++
    events.push([w.time-start,a.uid,herd[a.kind],w.time-a.born,season(w),cause].join(','))
  }
}
const windows=access?watchSearch(w,file+'.wolves'):null
for(let year=0;year<=years;year++){
  while(w.time<start+year*8760){
    if(!endHour)windows?.before()
    tick(w)
    if(w.time%24===0){diet?.day();diagnosticsView?.day();chain?.day()}
    const n=w.people.length-w.counts.deaths
    hours+=n
    if(season(w)===3){
      winterHours+=n
      if(lastLoss!==w.counts.deaths)winterLoss+=w.people.filter(p=>p.died===w.time && p.reason==='Hunger').length
    }
    lastLoss=w.counts.deaths
    if(!endHour){
      if(!w.animals.some(a=>a.kind===7 && !a.dead))endHour=w.time-start
      windows?.after(endHour || w.time-start===years*8760)
    }
  }
  const dead=w.people.filter(p=>p.died && p.reason==='Hunger')
  const count=i=>w.animals.filter(a=>a.kind===i && !a.dead).length
  const b=w.links.wolves
  const row={arm,mode,seed,year,hours,winterHours,winter:winterLoss,people:sum(c=>c.size),
    children:w.people.filter(p=>!p.died && w.time-p.born<15*8760).length,
    births:w.counts.births,deaths:w.counts.deaths,hunger:dead.length,
    youngHunger:dead.filter(p=>p.died-p.born<15*8760).length,
    camps:w.tribes.filter(c=>c.size).length,moves:w.seasonalMoves.moves,
    shortCamps:w.tribes.slice(6).filter(c=>c.closed!=null && c.closed-c.founded<90*24).length,
    fish:sum(c=>c.diet.delivered[2]),meat:sum(c=>c.diet.delivered[1]),plant:sum(c=>c.diet.delivered[0]),
    casts:sum(c=>c.ledger.casts),caught:sum(c=>c.ledger.caught),kills:sum(c=>c.ledger.kills),
    cached:w.region.saved,retrieved:w.region.retrieved,rot:w.region.rot,
    trout:w.fish.reduce((n,r)=>n+r.available,0),deer:count(0),boar:count(1),hare:count(2),
    wolfEndHour:endHour,pups:w.wildlife[7].born,starved:b.starved,early:b.early,aged:b.age,orphaned:b.orphaned,
    attacks:w.packs.attempts,wolfKills:w.packs.kills.reduce((a,b)=>a+b,0),
    wolfIntake:b.eaten,wolfCost:b.spent,barriers:w.lean.stats.barriers,
    ...stores(),...w.riverFood?.stats,hash:year<=1||year===years?checksum(w):''}
  if(limits){
    const {packedKcal:bufferKcal=0,...stats}=w.limits?.stats??{}
    Object.assign(row,diagnosticsView.census(),stats,w.trophic?.stats,{bufferKcal})
  }
  if(chain){
    const reasons={}
    for(const p of w.people)if(p.died)reasons[p.reason]=(reasons[p.reason]??0)+1
    Object.assign(row,chain.census(),femaleTake,{reasons},w.adaptation?.stats)
    assert.equal(Object.values(reasons).reduce((a,b)=>a+b,0),row.deaths)
  }
  if(diet)Object.assign(row,diet.census(row))
  if(history)Object.assign(row,history.census(row,year===years))
  assert.equal(row.people,(wild?0:72)+row.births-row.deaths)
  assert.equal(energyBalance(w),0)
  assert.ok(Math.abs(residual(w))<.01)
  assert.equal(row.cached,row.rot+row.retrieved+row.cacheRemaining)
  if(!w.foodAccess)assert.equal(row.troutKcal,119*row.caught)
  else {
    const x=w.foodAccess,s=w.exchange.stats
    assert.equal(x.runFish,row.runCatch)
    const gray=w.balance?.grayling??0, run=x.runFish-(w.balance?.graylingRun??0)
    const resident=row.caught-gray-run
    assert.ok(resident>=0 && run>=0)
    assert.equal(row.troutKcal,119*resident+172*run+223*gray)
    assert.equal(x.fishGrams,187.5*resident+270*run+350*gray)
    if(w.balance){
      Object.assign(row,w.balance,{milkExtra:w.lactation.extra,
        fishArea:w.fish.reduce((n,r)=>n+r.ha,0),
        adultFishKg:w.fish.reduce((n,r)=>n+r.available*(r.grayling?.350:.1875),0)})
      assert.equal(w.households.stats.cost,w.households.stats.milk/.8)
    }
    assert.ok(x.largeKills<=x.largeStrikes && x.largeKills<=row.kills)
    Object.assign(row,x)
    if(w.returns || w.timedDig)Object.assign(row,w.returns??w.timedDig)
    if(w.overlapTest)Object.assign(row,w.overlapTest)
    if(!wild)Object.assign(row,{aidTrips:s.trips,aidCount:s.deliveries,aidKcal:s.delivered,
      stays:w.alliances.stats.stays,guests:w.alliances.stats.guests,arrived:w.winter.stats.guestArrivals,
      otherMilk:w.households.care.otherMilk,allMilk:w.households.stats.milk})
  }
  if(census){
    Object.assign(row,losses)
    for(const [k,name] of herd.entries()){
      const {initial,born,lost,hunted}=w.wildlife[k]
      row[name+'Born']=born
      assert.equal(initial+born-row[name],causes.reduce((n,c)=>n+losses[name+'_'+c],0))
      assert.equal(hunted+lost,initial+born-row[name])
    }
    for(const [k,sex] of ['male','female'].entries()){
      row[sex+'Hours']=w.calibration.adultHours[k]
      row[sex+'Cost']=w.calibration.adultEnergy[k]
    }
    for(const origin of ['natural','human','wolf','fox']){
      row[origin+'ToWolf']=w.packs.meat[origin].wolf
      assert.equal(balance(w,origin),0)
    }
    if(w.balance){
      assert.equal(row.leanKg,row.naturalToWolf)
      assert.equal(row.pupKg+row.adultKg,row.leanKg+row.wolfToWolf+row.humanToWolf+row.foxToWolf)
    }
    if(events.length){
      writeFileSync(file+'.herd',events.join('\n')+'\n',{flag:'a'})
      events.length=0
    }
  }
  if(arm==='ACrest')assert.equal(row.deer_human+hunting.deerAttempts,0)
  if(pressure){
    Object.assign(row,hunting,w.competition,w.reliefFirst,{wolfToHuman:w.packs.meat.wolf.human})
    if(w.crossing || process.env.EVOSIM_COHORT==='1'){
      const deer=w.animals.filter(a=>a.kind===0 && !a.dead)
      const hinds=deer.filter(a=>a.sex && w.time-a.born>=2*8760)
      Object.assign(row,{hinds:hinds.length,gravid:hinds.filter(a=>a.pregnancy).length,
        fawns:deer.filter(a=>w.time-a.born<8760).length})
    }
    if(w.crossing)Object.assign(row,w.crossing)
    if(w.milkStress)Object.assign(row,{strainHours:w.milkStress.hours})
    if(w.recovery){
      const {recalls,...counts}=w.recovery
      Object.assign(row,counts,{wolfRecalls:recalls,brushHeld:w.people.filter(p=>p.brush).length})
      assert.equal(row.packedBrush,row.brushUsed+row.brushReturned+row.brushLost+row.brushHeld)
      assert.ok(row.youngerChecks<=row.sharedChecks && row.sharedChecks<=row.checks)
    }
    if(w.reunion){
      assert.ok(!w.reunion.after && !w.reunion.waiting.length && !w.nursingQueue.length)
      Object.assign(row,{reunionSearches:w.reunion.searches,reunionMilk:w.reunion.milk})
    }
    if(w.privateKills)assert.equal(row.wolfToHuman+row.humanToWolf,0)
    if(arm==='ZhuntOff')assert.equal(row.kills+row.deerAttempts+row.boarAttempts,0)
  }
  assert.ok(row.fish<=row.troutKcal)
  if(wild)assert.equal(row.kills+row.caught+row.people+row.births,0)
  writeFileSync(file,JSON.stringify(row)+'\n',{flag:year?'a':'wx'})
}
