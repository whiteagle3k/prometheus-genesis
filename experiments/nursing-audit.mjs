// One preselected exception in Y. The reunion sensitivity adds one
// opportunity after movement for milk-dependent orphans who had no helper.
import {nurse} from '../src/households.js'
import {rangeTrial} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {dist,clearPath} from '../src/island.js'
import {checksum} from './living-census.mjs'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const reunion=process.argv[3]==='reunion'
const priority=reunion || process.argv[3]==='priority'
const adaptive=priority || process.argv[3]==='adaptive'
const retry=adaptive || process.argv[3]==='retry'
const w=rangeTrial(13883,'Y'),rows=[],hashes=[checksum(w)]
let released=0,received=0
const vitals=[]
const offers=[],searches=[]
const waiting=new Set()
let secondPass=false
if(reunion)w.onResidents=alive=>{
  if(!waiting.size)return
  secondPass=true
  for(const p of waiting){
    if(!p.died && p.hp>0)nurse(w,p,alive)
  }
  for(const retry of w.nursingQueue.splice(0))retry()
  secondPass=false
  waiting.clear()
}
if(priority)w.onNursingSearch=(p,count,need)=>{
  if(w.time<=48480 || secondPass)return
  if(reunion && !count && w.time-p.born<4380 && w.people[p.parents[0]]?.died)
    waiting.add(p)
  if(p.id!==88)return
  const guardian=w.people[p.guardian]
  searches.push({hour:w.time,need,count,guardian:p.guardian??null,
    distance:guardian?dist(p,guardian):null,path:guardian?Number(clearPath(p,guardian)):null,
    hunger:guardian?.hunger??null,alive:guardian?Number(!guardian.died && guardian.hp>0):null,
    lactating:guardian?Number(guardian.lactatingUntil>w.time):null})
}
if(priority)w.onMilkOffer=(p,m,need,amount,outcome)=>{
  if(p.id===88 && w.time>48480)
    offers.push({hour:w.time,donor:m.id,need,amount,outcome,used:m.milkUsed,own:m.youngest??null})
}
function observe(p,fatal){
  const q=w.people[p.guardian]
  vitals.push({hour:w.time,fatal:Number(fatal),cost:p.lastKcal,hp:p.hp,hunger:p.hunger,
    reserve:p.reserve??0,ill:p.ill??0,thirst:p.thirst,milk:received,retry:released,
    guardian:q?.id??null,distance:q?dist(p,q):null,supply:q?.supply?.capacity??null})
}
if(adaptive)w.onFatalHour=p=>{if(p.id===88)observe(p,true)}
w.onRelief=(p,q,n)=>{if(p.id===88)released+=n}
w.onIntake=(p,n,type)=>{if(p.id===88 && type==='milk')received+=n}
for(let h=1;h<=6*8760;h++){
  if(retry && w.time===48480){
    w.nursingQueue=[]
    if(adaptive)w.lactation={extra:0}
    if(priority)w.reliefFirst={retries:0,retryMilk:0,multiHours:0}
  }
  released=received=0
  tick(w)
  if(h%8760===0)hashes.push(checksum(w))
  const p=w.people[88]
  if(!p||p.died||w.time<p.born)continue
  if(adaptive && w.time>48480)observe(p,false)
  const m=w.people[p.parents[0]],guardian=w.people[p.guardian]
  const donors=w.people.filter(a=>a.sex && !a.died && a.hp>0 && a.lactatingUntil>w.time)
  const local=donors.filter(a=>a.tribe===p.tribe)
  const near=local.filter(a=>dist(a,p)<=3 && clearPath(a,p))
  const own=w.people[guardian?.youngest]
  rows.push({hour:w.time,camp:p.tribe,received,released,
    own:own?.id??null,ownAgeHours:own?w.time-own.born:null,
    milkUsed:guardian?.milkAt===w.time?guardian.milkUsed:0,motherAlive:Number(!!m && !m.died),guardian:p.guardian??null,
    guardianLactating:Number(!!guardian && donors.includes(guardian)),island:donors.length,
    local:local.length,near:near.length,relief:p.relief??null,
    eligible:near.filter(a=>!a.ill && !a.raiding && !a.errand && !a.expedition && a.hunger<70).length})
}
const p=w.people[88]
if(!retry){
  assert.equal(p.died,48781)
  assert.equal(p.reason,'Hunger')
}
writeFileSync(join(process.argv[2],reunion?'reunion.json':priority?'priority.json':adaptive?'adaptive.json':retry?'retry.json':'review.json'),JSON.stringify({hashes,rows,vitals,...(priority?{offers,searches}:{}),died:p.died??null,reason:p.reason??null,extra:w.lactation?.extra}),{flag:'wx'})
