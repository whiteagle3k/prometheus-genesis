// Reconstruct the first cluster in W to distinguish fish on the map from a
// viable catch. Snapshot positions are approximations, action counts are exact.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {rangeTrial} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {checksum} from './living-census.mjs'
import {clearPath,dist} from '../src/island.js'
import {onSiteDays} from '../src/foodOutlook.js'
import {totalKcal} from '../src/nutrition.js'

const mode=process.argv[3]??'original'
assert.ok(['original','noMultiplier','noThreshold','neither'].includes(mode))
const world=rangeTrial(8563,'W'), camp=world.tribes[3]
const initial=world.time
const rows=[]
const sum=(items,key)=>items.reduce((s,p)=>s+p[key],0)
let before,day
const offered=new Map()
const local=f=>dist(camp,f)*world.region.km<=3
world.onFishingSpot=(p,f)=>{
  if(!day || p.tribe!==camp.id || world.time>10151)return
  offered.set(p,f)
  if(local(f))day.localOptions++
  else day.farOptions++
}
world.onFishingChoice=(p,target)=>{
  const f=offered.get(p)
  if(!f)return
  if(p.action==='fish' && target===f){
    if(local(f))day.localSelected++
    else day.farSelected++
  }
  offered.delete(p)
}
world.onCast=(p,f)=>{
  if(day && p.tribe===camp.id && world.time<=10151 && local(f))day.localCasts++
}
for(let h=1;h<=8760*2;h++){
  const t=world.time+1
  if(t===initial+8761)assert.equal(checksum(world),'0c2e62793824e1dc6d5914ce29ecbc24eef2cb2ee9314da07f327df2254706ea')
  if(t===9000 && mode!=='original')world.winter.fishingRule=mode
  const observe=t>=9000 && t<=10151
  if(observe && t%24===0){
    before={...camp.ledger,expense:camp.diet.expense,eaten:totalKcal(camp.diet.eaten),food:totalKcal(camp.diet.delivered),fish:camp.diet.delivered[2]}
    day={mode,hour:t,daylight:0,capable:0,visible:0,fishActions:0,
      localOptions:0,farOptions:0,localSelected:0,farSelected:0,localCasts:0}
  }
  tick(world)
  if(!observe)continue
  const residents=world.people.filter(p=>!p.died && p.tribe===camp.id)
  if(t%24>=6 && t%24<21){
    for(const p of residents)if(t-p.born>=12*8760){
      day.daylight++
      if(p.action==='fish')day.fishActions++
      if(p.skills.spear<=.08 || p.energy<=20 || p.wound>t || p.load)continue
      day.capable++
      if(world.fish.some(f=>f.available && dist(p,f)<(p.body?.day??10) && clearPath(p,f)))day.visible++
    }
  }
  if(t%24===23){
    const banks=world.fish.filter(f=>dist(camp,f)*world.region.km<=3)
    const stock=totalKcal(camp.diet.stock)
    const cover=onSiteDays(world,camp)
    rows.push({...day,people:residents.length,pantryKcal:stock,days:+cover.toFixed(3),
      expense:camp.diet.expense-before.expense,eaten:totalKcal(camp.diet.eaten)-before.eaten,
      fish:sum(banks,'available'),capacity:sum(banks,'capacity'),reaches:banks.length,
      clearFromHearth:banks.filter(f=>clearPath(camp,f)).length,
      casts:camp.ledger.casts-before.casts,caught:camp.ledger.caught-before.caught,
      fishKcal:camp.diet.delivered[2]-before.fish,harvest:totalKcal(camp.diet.delivered)-before.food,
      hungerDeaths:world.people.filter(p=>p.tribe===3 && p.reason==='Hunger' && p.died>t-24).length})
  }
}
assert.equal(rows.length,48)
if(mode==='original')assert.equal(rows.reduce((n,r)=>n+r.hungerDeaths,0),8)
if(mode==='original')assert.equal(checksum(world),'c4152f04ff21efc9344b97f561a98275a900f5a1376d827733a7db836aee655b')
const header=Object.keys(rows[0])
const csv=[header.join(','),...rows.map(r=>header.map(k=>r[k]).join(','))].join('\n')+'\n'
assert.ok(!csv.includes('NaN'))
writeFileSync(join(process.argv[2],mode+'.csv'),csv)
