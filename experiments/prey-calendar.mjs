// Reobserve the same wildlife-only worlds. No new random draws.
import {rangeTrial} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {dist,clearPath} from '../src/island.js'
import {month} from '../src/species.js'
import {edibleKg} from '../src/calibration.js'
import {checksum} from './living-census.mjs'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const [out,arm,id]=process.argv.slice(2)
assert.ok(['X','Y'].includes(arm))
const w=rangeTrial(Number(id),arm)
w.people=[]
for(const c of w.tribes){
  c.fire=c.size=c.water=c.food=c.wood=0
  c.closed=w.time
  c.diet.stock.fill(0)
}
w.nutrition.initial=0
const hashes=[checksum(w)],samples=[]
let months
w.onLitter=(m,n)=>months[m-1].born+=n
for(let year=1;year<=10;year++){
  months=Array.from({length:12},(_,i)=>({arm,seed:Number(id),year,month:i+1,
    born:0,days:0,boar:0,preferred:0,wolves:0,nearby:0,visible:0}))
  for(let i=0;i<8760;i++){
    tick(w)
    if(w.time%24!==12)continue
    const r=months[month(w.time,w)-1]
    r.days++
    const prey=[]
    for(const a of w.animals){
      if(a.kind!==1 || a.dead)continue
      r.boar++
      const kg=edibleKg(w,a,true)
      if(kg>=10 && kg<=35)prey.push(a)
    }
    r.preferred+=prey.length
    for(const wolf of w.animals){
      if(wolf.kind!==7 || wolf.dead)continue
      r.wolves++
      let near=false
      for(const pig of prey){
        if(dist(wolf,pig)>=13)continue
        near=true
        if(pig.evade>w.time || !clearPath(wolf,pig))continue
        r.visible++
        break
      }
      if(near)r.nearby++
    }
  }
  samples.push(...months)
  hashes.push(checksum(w))
}
writeFileSync(join(out,arm+'-'+id+'.calendar'),JSON.stringify({samples,hashes}),{flag:'wx'})
