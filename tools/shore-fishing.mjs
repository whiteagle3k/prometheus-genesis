// Run with EVOSIM_ENTITIES=native node tools/shore-fishing.mjs
// Short throughput comparison. No provider, external teacher or recorded advice.
import {studySeeds,watchWorld} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {prepareAgents} from '../src/entities.js'
import {participants} from '../web/participants.mjs'
import {fish} from '../src/harvest.js'
import {troutPortion} from '../src/riverFood.js'
import assert from 'node:assert/strict'

const backend=participants({ ...process.env, EVOSIM_ENTITIES:'native' })
const stock=w=>w.fish.reduce((s,r)=>s+r.available,0)
const delivered=w=>w.tribes.reduce((s,c)=>s+(c.diet.delivered[2]||0),0)
const hours=72
async function trial(seed,shore){
  const w=watchWorld(seed,false,true,shore,shore,false)
  const initial=stock(w),kcal=delivered(w),grams=w.foodAccess.fishGrams
  let bank=0,travelAndWork=0,strikes=0,speared=0,carry=0
  w.onBankHour=()=>bank++
  w.onSpearBout=(p,r,passes)=>{
    strikes+=passes.length
    speared+=passes.filter(s=>s.hit).length
  }
  for(let h=0;h<hours;h++){
    const loaded=w.people.filter(p=>!p.died && p.load && p.cargo==='fish')
    await prepareAgents(w,backend)
    tick(w)
    travelAndWork+=w.people.filter(p=>!p.died && p.action==='fish').length
    carry+=loaded.filter(p=>p.action==='home').length
  }
  const kg=(w.foodAccess.fishGrams-grams)/1000
  return {seed,shore,initial,left:stock(w),bank,travelAndWork,carry,strikes,speared,kg,kcal:delivered(w)-kcal}
}

// Same rested adult, weather and reach reset independently for each trial.
// Measure the whole old two-hour bout and a full new hour. No traps or travel.
function pool(share,shore){
  const w=watchWorld(78,false,true,shore,shore,false)
  const bank=w.fish.find(r=>!r.grayling), prototype=w.people[56]
  let caught=0,strikes=0,kg=0
  const samples=500,duration=shore?1:2
  for(let i=0;i<samples;i++){
    const r=Object.assign(Object.create(bank),{agent:null,amount:Math.round(share*bank.referenceCapacity)})
    const p=structuredClone(prototype)
    Object.assign(p,{x:r.x,z:r.z,work:null,load:0,action:'fish',skills:{...p.skills,spear:.75},
      genes:{...p.genes,aim:.525,dexterity:.5},practice:{fish:24}})
    w.seed=(i+1)*7919
    w.weather=0
    const initial=r.available
    w.onSpearBout=(_,__,shots)=>strikes+=shots.length
    for(let j=0;j<duration;j++){
      w.time=9+j
      fish(w,p,r,()=>{})
    }
    const n=initial-r.available
    assert.ok(Math.abs(n*troutPortion(w,r).grams/1000-p.load)<1e-8)
    caught+=n
    kg+=p.load
  }
  return {share,shore,samples,strikes:strikes/(duration*samples),fish:caught/(duration*samples),kg:kg/(duration*samples)}
}
try{
  for(const share of [.05,1])for(const shore of [false,true])console.log(JSON.stringify(pool(share,shore)))
  for(const seed of studySeeds)for(const shore of [false,true])console.log(JSON.stringify(await trial(seed,shore)))
}finally{await backend.close()}
