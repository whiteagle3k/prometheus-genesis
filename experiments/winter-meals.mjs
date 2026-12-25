// Exploratory age-specific check after the first 50 matched winters.
// Change only the queue at a hearth. Record age at every hour, including
// newborns and birthdays, using the same post-tick convention as the trial.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {rangeTrial} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {energyBalance} from '../src/nutrition.js'
import {checksum} from './living-census.mjs'

const [out,id]=process.argv.slice(2)
const seed=Number(id)
const control=readFileSync(join(out,'W-'+id+'.ndjson'),'utf8').trim().split('\n').slice(0,11).map(JSON.parse)
const rows=[]
for(const queue of ['need','children']){
  const w=rangeTrial(seed,'W')
  if(queue==='children')w.range.needFirst=false
  const age=p=>w.time-p.born
  let hours=0,under15=0,underSixMonths=0
  for(let year=1;year<=10;year++){
    for(let i=0;i<8760;i++){
      tick(w)
      for(const p of w.people)if(!p.died){
        hours++
        if(age(p)<15*8760)under15++
        if(age(p)<4380)underSixMonths++
      }
    }
    assert.equal(energyBalance(w),0)
    const losses=w.people.filter(p=>p.died && p.reason==='Hunger')
    const row={seed,year,queue,hours,under15,underSixMonths,people:w.people.length-w.counts.deaths,
      births:w.counts.births,deaths:w.counts.deaths,hunger:losses.length,
      youngHunger:losses.filter(p=>p.died-p.born<15*8760).length,
      infantHunger:losses.filter(p=>p.died-p.born<4380).length,
      hash:checksum(w)}
    if(queue==='need'){
      for(const [k,v] of Object.entries(row))if(k in control[year] && (k!=='hash'||year===1))
        assert.equal(v,control[year][k],k)
    }
    rows.push(row)
  }
}
writeFileSync(join(out,'meals-'+seed+'.json'),JSON.stringify(rows),{flag:'wx'})
