// Isolate the body-energy and stamina equations from demographics.
// No clinical time limits or survival observations enter this check.
import assert from 'node:assert/strict'
import { annualIsland, studySeeds } from '../src/annualPersistence.js'
import { expenditure, hungerKcal } from '../src/nutrition.js'
import { useReserve } from '../src/provisioning.js'
import { hungerDamage, endurance } from '../src/stamina.js'
import { DAY, yearHours } from '../src/species.js'

const ageBands=['under 3','3–11','12–17','18+']
const records=ageBands.map(()=>[])
const conditions={standard:[],lowReserve:[],noReserve:[],walking:[]}
const fatigue={sleep7:[],sleep4:[],pursuit:[],hungry:[]}
function summary(values) {
  const sorted=values.toSorted((a,b)=>a-b)
  const q=f=>{
    const i=(sorted.length-1)*f,lo=Math.floor(i),hi=Math.ceil(i)
    return Number((sorted[lo]+(sorted[hi]-sorted[lo])*(i-lo)).toFixed(2))
  }
  return {n:values.length,p10:q(.1),median:q(.5),p90:q(.9)}
}
// Freeze age, weather, health and hourly expense. Isolate the nutrition
// rule from infection, travel decisions, nursing, thirst and exposure.
function foodGap(w,original,fill,km=0) {
  const p={...original,action:'rest',hp:100,hunger:0,due:null,reserve:Math.floor(original.fatLimit*fill)}
  const initial=p.reserve
  const account={provisioning:{used:0}}
  const demand=expenditure(w,p,km/DAY/w.region.km,1,null)
  let hour=0
  while(p.hp>0 && hour<DAY*365) {
    hour++
    p.hunger=Math.min(110,useReserve(account,p,p.hunger+demand/hungerKcal))
    if(p.hunger>95) p.hp-=hungerDamage(w,p)
  }
  assert.ok(p.hp<=0)
  assert.equal(account.provisioning.used,initial)
  assert.equal(p.reserve,0)
  return hour/DAY
}
// A controlled workload for five consecutive days. Compare stamina
// at the end of the fifth work period before allowing recovery.
function work(w,person,sleep,run=false,hungry=false) {
  const world={time:w.time,yearDays:365,region:w.region,resilience:{stats:{}}}
  const p={...person,hp:100,thirst:0,hunger:hungry?90:15,ill:false,reserve:hungry?0:person.reserve}
  for(let day=0;day<5;day++) {
    for(let i=0;i<DAY-sleep;i++){
      p.action=run?'hunt':'home'
      world.time++
      endurance(world,p,8/((DAY-sleep)*w.region.km),null)
    }
    if(day===4)return p.stamina
    p.action='sleep'
    for(let i=0;i<sleep;i++){
      world.time++
      endurance(world,p,0,null)
    }
  }
}
for(const seed of studySeeds) {
  const w=annualIsland(seed,'resilient')
  for(const p of w.people){
    const age=(w.time-p.born)/yearHours(w)
    const group=age<3?0:age<12?1:age<18?2:3
    const values=[foodGap(w,p,.8),foodGap(w,p,.2),foodGap(w,p,0)]
    assert.ok(values[0]>=values[1] && values[1]>=values[2])
    records[group].push(values)
    if(group<3) continue
    const walk=foodGap(w,p,.8,10)
    assert.ok(walk<=values[0])
    conditions.standard.push(values[0])
    conditions.lowReserve.push(values[1])
    conditions.noReserve.push(values[2])
    conditions.walking.push(walk)
    fatigue.sleep7.push(work(w,p,7))
    fatigue.sleep4.push(work(w,p,4))
    fatigue.pursuit.push(work(w,p,7,true))
    fatigue.hungry.push(work(w,p,7,false,true))
  }
}
assert.equal(records.flat().length,864)
const describe=groups=>Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,summary(v)]))
const result={
  population:864,
  modelDaysByAge:ageBands.map((band,i)=>({band,...describe(Object.fromEntries(
    ['standard','lowReserve','noReserve'].map((k,j)=>[k,records[i].map(r=>r[j])])))})),
  adultModelDays:describe(conditions),
  adultStamina:describe(fatigue),
}
for(const key of ['sleep4','pursuit','hungry'])assert.ok(result.adultStamina.sleep7.median>result.adultStamina[key].median)
console.log(JSON.stringify(result,null,2))
