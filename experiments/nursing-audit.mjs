// One preselected exception in Y. Sample after each hour without feeding,
// stepping, ranking or otherwise touching a decision in the world.
import {rangeTrial} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {dist,clearPath} from '../src/island.js'
import {checksum} from './living-census.mjs'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const adaptive=process.argv[3]==='adaptive'
const retry=adaptive || process.argv[3]==='retry'
const w=rangeTrial(13883,'Y'),rows=[],hashes=[checksum(w)]
let released=0,received=0
const vitals=[]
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
writeFileSync(join(process.argv[2],adaptive?'adaptive.json':retry?'retry.json':'review.json'),JSON.stringify({hashes,rows,vitals,died:p.died??null,reason:p.reason??null,extra:w.lactation?.extra}),{flag:'wx'})
