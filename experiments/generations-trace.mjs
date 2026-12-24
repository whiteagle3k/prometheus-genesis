// Daily audit of the first five years, offline. The research operator can
// rebuild the tape from completed requests while the other islands continue.
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { annualIsland, studySeeds } from '../src/annualPersistence.js'
import { livingState, decisionsFor } from '../src/living.js'
import { tick } from '../src/world.js'
import { month } from '../src/species.js'
import { totalKcal, energyBalance } from '../src/nutrition.js'
import { cached } from '../src/seasons.js'
import { checksum } from './living-census.mjs'
import { preview, question } from './living-round.mjs'

const [root,arm,id]=process.argv.slice(2)
const seed=Number(id)
assert.ok(studySeeds.includes(seed) && ['A','B','C'].includes(arm))
const w=annualIsland(seed,'resilient',{nightRest:true,deepRest:true,riverCare:true,openCulture:true,adaptiveCulture:arm!=='A'})
w.living=livingState(seed)
const read=file=>readFileSync(join(root,file),'utf8').trim()
const lines=file=>read(file).split('\n').map(l=>JSON.parse(l))
const privateRun=existsSync(join(root,arm+'-'+seed+'.ndjson'))
const reference=privateRun?lines(arm+'-'+seed+'.ndjson'):null
const receive=arm==='C' && privateRun ? studySeeds.map(s=>lines('advice-'+s+'.ndjson')):null
if(arm==='C'&&!privateRun)decisionsFor(w,{history:JSON.parse(read('C-'+seed+'.json')).record})
function setup(day){
  if(!receive)return
  const prefix='queries/day'+day
  if(!existsSync(join(root,prefix+'.json'))){decisionsFor(w,{});return}
  const index=studySeeds.indexOf(seed)
  const offset=receive.slice(0,index).reduce((sum,t)=>sum+(t.find(row=>row.day===day)?.queries??0),0)
  const rows=preview(w,24)
  const batch=JSON.parse(read(prefix+'.json'))
  assert.deepEqual(rows.map(question),batch.slice(offset,offset+rows.length))
  const answers=[]
  for(let i=0;i<batch.length;i+=1000){
    const [,result]=lines(prefix+'-'+i+'.receipt')
    answers.push(...(result.answers??Array(result.count).fill(null)))
  }
  const history={}
  rows.forEach((row,i)=>{
    const a=answers[offset+i]
    if(a?.confidence>=.65 && a.confidence<=1 && row.options.includes(a.pick))
      (history[row.at]??={})[row.id]={...a,signature:row.signature}
  })
  decisionsFor(w,{history})
}
const start=w.time
let depleted=0, hungry=0, exposed=0
for(let d=0;d<1825;d++){
  setup(d)
  const m=month(w.time,w)
  for(let h=0;h<24;h++){
    tick(w)
    for(const p of w.people) if(!p.died){
      exposed++
      if(!totalKcal(w.tribes[p.tribe].diet.stock))depleted++
      if(p.hunger>=85)hungry++
    }
  }
  const sum=f=>w.tribes.reduce((n,c)=>n+f(c.diet),0)
  const people=w.people.filter(p=>!p.died)
  assert.equal(energyBalance(w),0)
  const atHome=new Map(),distant=new Map()
  let unused=0
  for(const a of w.region.caches){
    const c=w.tribes[a.owner],kcal=totalKcal(a.stock)
    if(!people.some(p=>p.tribe===a.owner)) unused+=kcal
    else {
      const inventory=a.x===c.x && a.z===c.z ? atHome : distant
      inventory.set(a.owner,(inventory.get(a.owner)??0)+kcal)
    }
  }
  const total=m=>[...m.values()].reduce((a,b)=>a+b,0)
  assert.equal(total(atHome)+total(distant)+unused,cached(w))
  const hash=(d+1)%365===0?checksum(w):null
  if(reference && hash){
    const row=reference[(d+1)/365]
    if(row.hash)assert.equal(hash,row.hash)
    assert.equal(people.length,row.people)
    assert.equal(exposed,row.hours)
    assert.equal(w.living.teacher,row.teach)
    assert.equal(w.living.learned,row.learned)
    assert.equal(w.counts.deaths,row.deaths)
    assert.equal(w.people.filter(p=>p.died && p.reason==='Hunger').length,row.hunger)
  }
  console.log(JSON.stringify({arm,seed,day:d+1,month:m,year:1+Math.floor(d/365),people:people.length,
    children:people.filter(p=>w.time-p.born<15*8760).length,camps:new Set(people.map(p=>p.tribe)).size,
    deaths:w.counts.deaths,hunger:w.people.filter(p=>p.died&&p.reason==='Hunger').length,
    unused,homeCache:total(atHome),distant:total(distant),
    emptyCamp:people.filter(p=>!totalKcal(w.tribes[p.tribe].diet.stock)).length,
    emptyCampOwnCache:people.filter(p=>!totalKcal(w.tribes[p.tribe].diet.stock) && atHome.has(p.tribe)).length,
    trips:w.resilience.stats.cacheTrips??0,returned:w.resilience.stats.cacheDeliveredKcal??0,
    stock:sum(d=>totalKcal(d.stock)),cache:cached(w),eaten:sum(d=>totalKcal(d.eaten)),spent:sum(d=>d.expense),
    plant:sum(d=>d.delivered[0]),meat:sum(d=>d.delivered[1]),fish:sum(d=>d.delivered[2]),
    waste:sum(d=>totalKcal(d.waste)),depleted,hungry,exposed,teacher:w.living.teacher,student:w.living.learned,hash}))
}
assert.equal(w.time-start,5*8760)
