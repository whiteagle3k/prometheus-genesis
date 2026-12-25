import test from 'node:test'
import assert from 'node:assert/strict'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {yearHours,DAY} from '../src/species.js'
import {guestMeals,nurse} from '../src/households.js'
import {hospitality} from '../src/alliances.js'
import {changeHome} from '../src/settlements.js'
import {decayStorage} from '../src/seasonalStorage.js'
import {deliver,energyBalance,totalKcal,withdraw} from '../src/nutrition.js'
import {cutPortion,nextCut,winterChoices,frost} from '../src/winterAccess.js'
import {fieldMeatKcal} from '../src/calibration.js'
import {takeMeat,balance} from '../src/wolves.js'
import {Carcass} from '../src/resources.js'
import {checksum} from '../experiments/living-census.mjs'
import {attachAudit} from '../experiments/winter-audit.mjs'

const world=()=>rangeTrial(6648,'W')
const point=p=>({x:p.x,z:p.z})
test('Winter rules are opt-in and do not change opening stocks or residents',()=>{
  for(const id of studySeeds){
    const t=rangeTrial(id,'T'),w=rangeTrial(id,'W')
    assert.ok(!t.winter && w.winter && !t.range.needFirst && w.range.needFirst)
    assert.equal(yearHours(w),8760)
    for(const k of ['people','groves','animals','fish','tribes','nutrition','region'])
      assert.deepEqual(t[k],w[k],k)
  }
})
test('Partial cuts survive interruption and protected marrow is part of the load',()=>{
  const w=world(),p=w.people[0],c=w.tribes[0]
  Object.assign(p,{energy:80,hunger:30,thirst:30,stamina:80,wound:0})
  const k=new Carcass(w,{...point(p),kind:0,uid:77,adult:()=>true},35)
  w.carcasses.push(k)
  const n=cutPortion(w,p,k,10,takeMeat)
  Object.assign(p,{cargo:'meat',load:n})
  assert.equal(nextCut(w,p,false),k)
  assert.equal(nextCut(w,p,true),undefined)
  p.load=cutPortion(w,p,k,n+1,takeMeat)
  assert.equal(p.load,n+1)
  assert.equal(k.available+p.load,35)
  assert.equal(balance(w,'human'),0)
  deliver(c,p)
  assert.equal(c.diet.stock[1],(n+1)*fieldMeatKcal)
  assert.equal(c.diet.stock[6],Math.floor(c.diet.stock[1]*.05))
  assert.equal(energyBalance(w),0)
  withdraw(c,totalKcal(c.diet.stock))
  assert.ok(c.diet.stock.every(x=>x===0))
})
test('Cold only changes spoilage of fresh animal food on proxy frost days',()=>{
  const w=world()
  w.time=310*DAY
  w.weather=0
  assert.ok(frost(w))
  w.weather=1
  assert.ok(!frost(w))
  w.weather=0
  w.time=160*DAY
  assert.ok(!frost(w))
  const a=[8000,8000,8000,4000,0,0,1500,0,500],b=a.slice()
  const cold=decayStorage(a,.25,false,true),normal=decayStorage(b,.25,false)
  assert.equal(cold[0],normal[0])
  for(const i of [1,2])assert.ok(cold[i]<normal[i] && cold[i]>0)
  assert.deepEqual(a.slice(3),b.slice(3))
  assert.equal(totalKcal(a)+totalKcal(cold),24000)
})
test('Only feasible food options get a winter preference, no food is generated',()=>{
  const w=world(),p=w.people[1],c=w.tribes[0]
  w.time=310*DAY
  c.food=1
  Object.assign(p,{energy:60,stamina:60,thirst:15})
  const options=[['fish',1,'',{available:0,capacity:10}],['fish',1,'',{available:6,capacity:10}],
    ['forage',1,'',{kind:3}],['forage',1,'',{kind:1}]]
  winterChoices(w,p,c,options)
  assert.equal(options.length,4)
  assert.equal(options[0][1],1)
  assert.ok(options[1][1]>1 && options[2][1]>1)
  assert.equal(options[3][1],1)
})
test('A nursing caregiver can bridge the hunger cutoff only by spending real reserves',()=>{
  const w=world(),[m,p,q]=w.people
  Object.assign(m,{reserve:40000,fatLimit:40000,hunger:85,x:200,z:210,youngest:p.id})
  for(const child of [p,q])Object.assign(child,{...point(m),born:w.time-50,parents:[m.id],hunger:80})
  const before=m.reserve
  nurse(w,p,[m,p,q])
  assert.ok(p.hunger<80 && m.reserve<before)
  assert.equal(before-m.reserve,w.winter.stats.lactationReserve)
  assert.ok(Math.abs((80-p.hunger)*48-(before-m.reserve)*.8)<1e-8)
  nurse(w,q,[m,p,q])
  assert.ok(before-m.reserve<=170/24)
  m.reserve=0
  w.time++
  const hunger=p.hunger
  nurse(w,p,[m,p,q])
  assert.equal(p.hunger,hunger)
})
test('Aid at another fire requires contact and an alliance and keeps the donor floor',()=>{
  const w=world(),p=w.people[0],q=w.people[12],c=w.tribes[1]
  Object.assign(q,point(c))
  Object.assign(p,{hunger:95,...point(c)})
  const before=totalKcal(c.diet.stock)
  guestMeals(w,[p,q])
  assert.equal(p.hunger,95)
  w.alliances.ties['0/1']={until:w.time+DAY}
  guestMeals(w,[p,q])
  assert.equal(before-totalKcal(c.diet.stock),800)
  assert.equal(energyBalance(w),0)
  p.x+=10
  guestMeals(w,[p,q])
  assert.equal(w.winter.stats.guestMeals,1)
  Object.assign(p,point(c))
  withdraw(c,totalKcal(c.diet.stock)-c.size*3600)
  guestMeals(w,[p,q])
  assert.equal(w.winter.stats.guestMeals,1)
})
test('A seasonal invitation moves a family by foot and closes after a return',()=>{
  const w=world(),[home,host]=w.tribes
  w.time=310*DAY
  Object.assign(host,{x:home.x+6,z:home.z})
  const adults=[...w.people.slice(0,6)]
  for(const p of adults)Object.assign(p,{...point(home),settling:false})
  home.size=6
  home.outlook={perPerson:2400,gap:5}
  w.alliances.ties['0/1']={until:w.time+60*DAY}
  const r={...point(host),donor:1,invited:true,surplus:true,seats:3,at:w.time-8*DAY}
  home.provisionNews={1:r}
  const transfer=(group,_,to)=>group.forEach(p=>changeHome(w,p,to))
  hospitality(w,adults,transfer)
  assert.equal(w.winter.stats.winterGuests,0)
  r.at=w.time
  hospitality(w,adults,transfer)
  const guest=adults.find(p=>p.stay)
  assert.ok(guest?.settling && guest.stay.seasonal)
  assert.deepEqual(point(guest),point(home))
  Object.assign(guest,{...point(host),settling:false})
  w.time+=DAY
  hospitality(w,adults,transfer)
  assert.equal(w.winter.stats.guestArrivals,1)
  w.time+=21*DAY
  hospitality(w,adults,transfer)
  assert.equal(guest.tribe,0)
  assert.equal(w.winter.stats.guestReturns,1)
})
test('A journal is read-only and records the last 720 charged hours, including death',()=>{
  const w=world(),copy=world(),events=[]
  attachAudit(w,'W',6648,r=>events.push(r))
  for(let i=0;i<36;i++){tick(w);tick(copy)}
  assert.equal(checksum(w),checksum(copy))
  const p=w.people[0],c=w.tribes[0]
  for(let i=0;i<722;i++){
    w.time++
    w.onRoster([p])
    w.onCost(p,100)
    w.onIntake(p,50,'pantry')
    w.onResidents([p])
  }
  w.onFatalHour(p,c)
  p.reason='Hunger'
  p.died=w.time
  w.onLoss(p,c)
  assert.equal(events.length,1)
  const days=events[0].days
  assert.equal(days.length,30)
  assert.equal(days[0].from,w.time-719)
  assert.equal(days.at(-1).state.at,w.time)
  for(const d of days){
    assert.equal(d.cost,2400)
    assert.equal(d.pantry,1200)
    assert.equal(Object.values(d.actions).reduce((a,b)=>a+b),24)
  }
})
