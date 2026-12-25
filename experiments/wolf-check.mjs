// Independent replay of the first five years, including cause-specific wolf losses.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {rangeTrial} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {residual} from '../src/reserves.js'
import {checksum} from './living-census.mjs'

const [folder,arm,id]=process.argv.slice(2)
const seed=Number(id)
const base=readFileSync(join(folder,arm+'-'+seed+'.ndjson'),'utf8').split('\n').slice(0,6).map(JSON.parse)
const w=rangeTrial(seed,arm),start=w.time
const records=[]
let endHour=null
for(let year=0;year<=5;year++){
  while(w.time<start+year*8760){
    tick(w)
    if(endHour===null && !w.animals.some(a=>a.kind===7 && !a.dead))endHour=w.time-start
  }
  const b=w.links.wolves,k=w.packs.kills
  const n=kind=>w.animals.filter(a=>a.kind===kind && !a.dead).length
  const r=base[year]
  if(r.hash)assert.equal(checksum(w),r.hash)
  assert.equal(w.people.length-w.counts.deaths,r.people)
  assert.equal(n(7),r.wolves)
  assert.equal(n(0)+n(1)+n(2)+n(3)+n(4)+n(5),r.game)
  assert.ok(Math.abs(residual(w))<.01)
  records.push({arm,seed,year,wolves:n(7),endHour,pups:w.wildlife[7].born,
    yearlings:b.yearlings,starved:b.starved,orphaned:b.orphaned,early:b.early,aged:b.age,
    other:8+w.wildlife[7].born-n(7)-b.starved-b.orphaned-b.early-b.age,
    deer:n(0),boar:n(1),hare:n(2),wolfHours:w.calibration.wolfHours,
    ungulates:k[0]+k[1]+k[3]+k[4]+k[5],hares:k[2],attacks:w.packs.attempts,
    eaten:b.eaten,spent:b.spent,milk:b.milk})
}
writeFileSync(join(folder,arm+'-'+seed+'.wolves'),JSON.stringify(records),{flag:'wx'})
