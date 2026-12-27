// Diagnostic replay of two contrasts selected by the supply audit.
// Read only synthetic hourly checkpoints. Export only relative, aggregate windows.
import {studySite} from './validation-islands.mjs'
import {participants} from '../web/participants.mjs'
import {prepareAgents} from '../src/entities.js'
import {hydrate} from '../src/resources.js'
import {tick} from '../src/world.js'
import {totalKcal,energyBalance} from '../src/nutrition.js'
import {dist} from '../src/island.js'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {join} from 'node:path'

const steady=process.argv[3]==='--steady'
const root=process.argv[2],file=join(root,'scale',steady?'i0.2':'v7.1')
const load=suffix=>JSON.parse(readFileSync(file+suffix))
const cases=load('.observations').losses
const records=load('.loss').filter(r=>r.pantry>0 && r.age===0 &&
  (!steady || cases.some(o=>o.hour===r.hour && o.near===720 && !o.empty)))
assert.equal(records.length,1)
const [event]=records
const w=steady?hydrate(JSON.parse(readFileSync(join(root,'scale','i0.1')))):studySite(7,false,true).island(true,true)
assert.equal(w.origin,event.seed)
if(steady)w.logisticsStudy={sharing:true}
else{
  w.reliefStudy={calls:0,reviews:0,gatherHours:0}
  w.routeStudy={}
}
const backend=participants({...process.env,EVOSIM_ENTITIES:'native'})
let record,pantry
w.onLoss=(p,c)=>{if(p.id===event.person)pantry=totalKcal(c.diet.stock)}
const history=[]
w.onCost=(p,kcal)=>{if(record && p.id===event.person)record.spent+=kcal}
w.onIntake=(p,n,k)=>{if(record && k==='milk' && p.id===event.person)record.milk+=n}
w.onNursingSearch=(p,n)=>{
  if(record && p.id===event.person && !n)record.noHelper++
}
w.onMilkOffer=(p,m,need,amount)=>{
  if(!record || p.id!==event.person || m.id!==p.parents[0])return
  record.offered++
  if(amount<need)record.partial++
  if(m.hunger>=70)record.hungry++
}
try{
  while(w.time<event.hour+8){
    if(w.time>=event.hour+8-720)
      record={milk:0,spent:0,noHelper:0,offered:0,partial:0,hungry:0}
    await prepareAgents(w,backend)
    tick(w)
    if(record){
      const p=w.people[event.person],m=w.people[p.parents[0]],c=w.tribes[p.tribe]
      history.push({...record,empty:+!totalKcal(c.diet.stock),near:+(dist(p,m)<=5),severe:+(p.hunger>95)})
    }
  }
  const p=w.people[event.person]
  assert.equal(p.died,w.time)
  assert.equal(p.reason,'Hunger')
  assert.equal(pantry,event.pantry)
  assert.equal(energyBalance(w),0)
  const sum=rows=>Object.fromEntries(Object.keys(rows[0]).map(k=>[k,rows.reduce((s,x)=>s+x[k],0)]))
  const old=cases.find(x=>x.hour===event.hour)
  for(const k of ['spent','milk','noHelper','severe','near'])assert.equal(sum(history)[k],old[k]??0)
  const windows=[0,240,480,648,696,720]
  const result=windows.slice(1).map((b,i)=>({hoursBefore:720-windows[i],hoursTo:720-b,...sum(history.slice(windows[i],b))}))
  writeFileSync(join(root,steady?'steady.json':'nursing.json'),JSON.stringify(result))
  console.log(result)
}finally{await backend.close()}
