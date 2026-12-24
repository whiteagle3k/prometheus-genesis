// First-year diagnostic replay. No provider access. End-of-year hashes must
// agree with the census before reporting the extra measurements.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { make, checksum } from './living-census.mjs'
import { tick } from '../src/world.js'
import { decisionsFor } from '../src/living.js'
import { totalKcal, energyBalance } from '../src/nutrition.js'

const [dir,id]=process.argv.slice(2)
const seed=Number(id)
const rows=file=>readFileSync(join(dir,file),'utf8').trim().split('\n').map(line=>JSON.parse(line))
const tape=rows('accepted.ndjson').find(row=>row.seed===seed)
const checks=rows('checkpoints.ndjson')
for(const arm of ['A','B']){
  const w=make(seed)
  if(arm==='B')decisionsFor(w,{history:tape.record})
  let personHours=0
  const actions={explore:0,hunt:0,fish:0,forage:0,wood:0,care:0,invent:0}
  const sample=[]
  for(let i=1;i<=8760;i++){
    tick(w)
    for(const p of w.people){
      if(p.died)continue
      personHours++
      if(Object.hasOwn(actions,p.action))actions[p.action]++
    }
    if(i%24===0 && [90,180,270,365].includes(i/24)){
      const sum=f=>w.tribes.reduce((s,c)=>s+f(c.diet),0)
      sample.push({seed,arm,day:i/24,personHours,...actions,
        plantKcal:sum(d=>d.delivered[0]),meatKcal:sum(d=>d.delivered[1]),fishKcal:sum(d=>d.delivered[2]),
        eatenKcal:sum(d=>totalKcal(d.eaten)),spentKcal:sum(d=>d.expense),wasteKcal:sum(d=>totalKcal(d.waste)),
        storedKcal:sum(d=>totalKcal(d.stock)),balance:energyBalance(w)})
    }
  }
  assert.equal(checksum(w),checks.find(r=>r.seed===seed&&r.arm===arm).hashes[1])
  for(const entry of sample) console.log(JSON.stringify(entry))
}
