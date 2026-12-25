// Replay the last 30 days of the wolves on each uninhabited J island.
// Observations only. Site visibility uses the same range as quarry().
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {rangeTrial} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {clearPath,dist} from '../src/island.js'
import {checksum} from './living-census.mjs'

const [out,id]=process.argv.slice(2)
const seed=Number(id)
const rows=readFileSync(join(out,'J-wild-'+seed+'.ndjson'),'utf8').trim().split('\n').map(JSON.parse)
const end=rows.at(-1).wolfEndHour
assert.ok(end>720)
const w=rangeTrial(seed,'J')
w.people=[]
for(const c of w.tribes){
  c.fire=c.size=c.water=c.food=c.wood=0
  c.closed=w.time
  c.diet.stock.fill(0)
}
w.nutrition.initial=0
const result={seed,end,observations:0,solo:0,visible:0,boarInRange:0,aloneOnIsland:0}
const b=w.links.wolves
function counters(){
  return {intake:b.eaten,spent:b.spent,attacks:w.packs.attempts,kills:w.packs.kills.reduce((a,b)=>a+b,0),
          starved:b.starved,orphaned:b.orphaned,early:b.early,aged:b.age}
}
let before
for(let h=0;h<end;h++){
  if(h%8760===0 && rows[h/8760].hash)assert.equal(checksum(w),rows[h/8760].hash)
  if(h>=end-720){
    const wolves=w.animals.filter(a=>a.kind===7 && !a.dead)
    assert.ok(wolves.length)
    const prey=w.animals.filter(a=>!a.dead && [0,1,4,5].includes(a.kind))
    if(h===end-720){
      before=counters()
      result.initialWolves=wolves.length
      result.initialPrey=prey.length
    }
    for(const a of wolves){
      result.observations++
      if(wolves.length===1)result.aloneOnIsland++
      if(!wolves.some(q=>q!==a && q.pack===a.pack && dist(q,a)<8 && clearPath(a,q)))result.solo++
      const nearby=prey.filter(q=>!(q.evade>w.time) && dist(a,q)<13 && clearPath(a,q))
      if(nearby.length)result.visible++
      if(nearby.some(q=>q.kind===1))result.boarInRange++
    }
  }
  tick(w)
}
assert.ok(!w.animals.some(a=>a.kind===7 && !a.dead))
for(const [k,v] of Object.entries(counters()))result[k]=v-before[k]
writeFileSync(join(out,'last-'+id+'.json'),JSON.stringify(result),{flag:'wx'})
