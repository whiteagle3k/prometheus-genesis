// Observe the first three food cycles. Match census boundaries at 08:00
// on day one of each month, including the March anniversary of each run.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { dist } from '../src/island.js'
import { annualIsland, studySeeds } from '../src/annualPersistence.js'
import { tick, age } from '../src/world.js'
import { DAY, month, firstOfMonth, yearHours } from '../src/species.js'
import { cached } from '../src/seasons.js'
import { energyBalance, totalKcal } from '../src/nutrition.js'

const [variant,number,lossFile]=process.argv.slice(2)
const seed=Number(number)
assert.ok(studySeeds.includes(seed) && ['closed','seasonal'].includes(variant))
const w=annualIsland(seed,variant)
assert.equal(w.time,8)
let personHours=0, intervals=0
const losses=[]
if (lossFile) w.onLoss=(p,c)=>{
  if(p.reason!=='Hunger') return
  const hearth=totalKcal(c.diet.stock)
  let localCache=0,awayCache=0
  for (const a of w.region.caches) if (a.owner===c.id) {
    if (a.x===c.x && a.z===c.z) localCache+=totalKcal(a.stock)
    else awayCache+=totalKcal(a.stock)
  }
  const allKcal=w.tribes.reduce((sum,camp)=>sum+totalKcal(camp.diet.stock),cached(w))
  losses.push({variant,seed,hour:w.time-8,person:p.id,camp:c.id,age:age(w,p),
    monthsOld:Math.floor(12*(w.time-p.born)/yearHours(w)),size:c.size,
    withinSix:Number(dist(p,c)<=6),moving:Number(!!c.relocation),
    hearth,localCache,awayCache,otherCamps:allKcal-hearth-localCache-awayCache})
}
for(let year=1; year<=3; year++) {
  for(let m=0; m<12; m++) {
    const start=w.time
    const name=month(start,w)
    const previous=personHours
    do {
      personHours+=w.people.length-w.counts.deaths
      tick(w)
    } while (w.time%DAY!==8 || !firstOfMonth(w))
    const hungry=w.people.filter(p=>p.died>start && p.reason==='Hunger')
    const food=i=>w.tribes.reduce((sum,c)=>sum+c.diet.eaten[i],0)
    const hearths=w.tribes.reduce((sum,c)=>sum+totalKcal(c.diet.stock),0)
    const humans=w.people.length-w.counts.deaths
    assert.equal(energyBalance(w),0)
    assert.equal(w.region.saved,w.region.rot+w.region.retrieved+cached(w))
    console.log(JSON.stringify({variant,seed,year,month:name,hour:w.time-8,people:humans,
      personHours,monthPersonHours:personHours-previous,births:w.counts.births,deaths:w.counts.deaths,
      hunger:hungry.length,under12:hungry.filter(p=>age(w,p)<12).length,
      under3:hungry.filter(p=>age(w,p)<3).length,
      hearths,cache:cached(w),plants:food(0),meat:food(1),fish:food(2),hunts:w.counts.hunts}))
    intervals++
  }
  assert.equal(w.time-8,year*yearHours(w))
}
assert.equal(intervals,36)
if (lossFile) {
  assert.equal(losses.length,w.people.filter(p=>p.died && p.reason==='Hunger').length)
  writeFileSync(lossFile,JSON.stringify(losses)+'\n')
}
