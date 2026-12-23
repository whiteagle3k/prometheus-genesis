// Follow a recorded island to its census to locate deaths attributed to thirst.
// Usage: node experiments/water-losses.mjs 9437 resilient 3
import assert from 'node:assert/strict'
import { annualIsland, studySeeds } from '../src/annualPersistence.js'
import { tick } from '../src/world.js'
import { clearPath, dist, returnSteps, water } from '../src/island.js'
import { drinkingPlace } from '../src/drinking.js'

const seed=Number(process.argv[2]),variant=process.argv[3],years=Number(process.argv[4])
assert.ok(studySeeds.includes(seed) && ['resilient','resilientCold'].includes(variant))
assert.ok(Number.isInteger(years) && years>0 && years<=200)
const w=annualIsland(seed,variant,{deepRest:true,riverCare:true})
const round=n=>Number.isFinite(n)?Number(n.toFixed(3)):null
const km=w.region.km
const recent=new Map()
w.onLoss=(p,c)=>{
  if(p.reason==='Thirst') {
    const next=drinkingPlace(w,p,c)
    const banks=water.map(b=>({dist:dist(p,b),steps:returnSteps(p,b),clear:clearPath(p,b)}))
    console.log(JSON.stringify({seed,variant,hour:w.time-8,id:p.id,name:p.name,age:round((w.time-p.born)/8760),
      camp:c.name,kmToCamp:round(km*dist(p,c)),campStock:c.water,flask:p.flask??0,load:p.load,
      kmToBank:round(km*Math.min(...banks.map(b=>b.dist))),
      kmToClearBank:round(km*Math.min(...banks.filter(b=>b.clear).map(b=>b.dist))),
      shortestBankSteps:Math.min(...banks.map(b=>b.steps)),target:next?.kind??null,
      previousHours:recent.get(p.id)??[]}))
  }
  recent.delete(p.id)
}
for(let n=0;n<years*8760;n++) {
  for(const p of w.people) {
    if(p.died)continue
    if(p.thirst<65){recent.delete(p.id);continue}
    const history=recent.get(p.id)??[]
    history.push([n,p.action,p.reason,round(p.hp),round(p.hunger),round(p.thirst),round(p.x),round(p.z)])
    if(history.length>18)history.shift()
    recent.set(p.id,history)
  }
  tick(w)
}
