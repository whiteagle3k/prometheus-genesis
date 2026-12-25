// Exploratory follow-up. Both versions see the same history through hour
// 8999. The sensitivity switch never changes fish stock or catch probability.
import assert from 'node:assert/strict'
import {writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {rangeTrial} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {checksum} from './living-census.mjs'
import {energyBalance,totalKcal} from '../src/nutrition.js'

const [out,id]=process.argv.slice(2)
const seed=Number(id)
let w=rangeTrial(seed,'W')
const start=w.time
const prior=readFileSync(join(out,'W-'+id+'.ndjson'),'utf8').trim().split('\n').slice(0,6).map(JSON.parse)
const sum=f=>w.tribes.reduce((s,c)=>s+f(c),0)
let hours=0
function advance(to){
  while(w.time<to){
    tick(w)
    hours+=w.people.length-w.counts.deaths
  }
  assert.equal(energyBalance(w),0)
}
const rows=[]
let split
for(const mode of ['original','neither']){
  if(mode==='neither')w=rangeTrial(seed,'W')
  hours=0
  advance(start+8760)
  assert.equal(checksum(w),prior[1].hash)
  advance(8999)
  split??=checksum(w)
  assert.equal(checksum(w),split)
  if(mode==='neither')w.winter.fishingRule=mode
  for(let year=2;year<=5;year++){
    advance(start+year*8760)
    const deaths=w.people.filter(p=>p.reason==='Hunger' && p.died)
    const row={seed,mode,year,hours,people:w.people.length-w.counts.deaths,
      hunger:deaths.length,youngHunger:deaths.filter(p=>p.died-p.born<15*8760).length,
      births:w.counts.births,deaths:w.counts.deaths,fish:sum(c=>c.diet.delivered[2]),
      meat:sum(c=>c.diet.delivered[1]),plant:sum(c=>c.diet.delivered[0]),
      expense:sum(c=>c.diet.expense),eaten:sum(c=>totalKcal(c.diet.eaten)),
      casts:sum(c=>c.ledger.casts),caught:sum(c=>c.ledger.caught),
      trout:w.fish.reduce((s,f)=>s+f.available,0),empty:w.fish.filter(f=>!f.available).length,
      reaches:w.fish.length,hash:checksum(w)}
    if(mode==='original')for(const [k,v] of Object.entries(row)){
      if(k in prior[year] && k!=='hash')assert.equal(v,prior[year][k],k)
    }
    rows.push(row)
  }
}
writeFileSync(join(out,'fish-'+seed+'.json'),JSON.stringify(rows),{flag:'wx'})
