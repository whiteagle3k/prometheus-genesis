// One preselected AA death on 6648. Compare a bounded reserve sensitivity
// with an unmodified replay, without introducing additional island replicates.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {rangeTrial} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {residual} from '../src/reserves.js'
import {energyBalance} from '../src/nutrition.js'
import {checksum} from './living-census.mjs'

const w=rangeTrial(6648,'AA')
while(w.time<8130)tick(w)
const baby=w.people[75]
assert.equal(baby.born,8130)
assert.equal(baby.parents[0],67)
const mother=w.people[67]
// The first isolated payment was followed by 154 hours without another.
// Trigger on two consecutive payments to examine an actual feeding shortfall.
let consecutive=0
while(w.time<9255 && consecutive<2){
  tick(w)
  consecutive=mother.reserveMilkAt===w.time && mother.reserveMilkCost>0?consecutive+1:0
}
assert.ok(w.time<9255)
const start=w.time
const state=JSON.stringify(w)
const records=['branch,hour,elapsed,milk,childCost,childHunger,childReserve,motherHunger,motherReserve,motherMilkCostFromReserve,childAlive,motherAlive']
for(const branch of ['AA','window']){
  const world=JSON.parse(state)
  const m=world.people[67],p=world.people[75]
  if(branch==='window')world.milkWindow={mother:m.id,until:start+42}
  let milk=0
  world.onIntake=(person,n,type)=>{if(person===p && type==='milk')milk+=n}
  while(world.time<9555 && !p.died){
    milk=0
    tick(world)
    records.push([branch,world.time,world.time-start,milk,p.lastKcal,p.hunger,p.reserve,m.hunger,m.reserve,
      m.reserveMilkAt===world.time?m.reserveMilkCost:0,+!p.died,+!m.died].join(','))
  }
  assert.ok(Math.abs(residual(world))<.01)
  assert.ok(Math.abs(energyBalance(world))<.01)
  if(branch==='AA')assert.equal(p.died,9255)
  console.log(branch,start,p.died,m.died,checksum(world))
}
writeFileSync(join(process.argv[2],'window.csv'),records.join('\n')+'\n')
