// Independent first-year replay. Record kill positions without changing
// random draws or retaining references to animals in the simulated state.
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {yearHours} from '../src/species.js'
import {checksum} from './living-census.mjs'

const [out,arm,id]=process.argv.slice(2)
const seed=Number(id)
assert.ok(studySeeds.includes(seed) && ['AG','AHspace','AH','AJview'].includes(arm))
const w=rangeTrial(seed,arm),start=w.time,events=[]
w.onUngulateLoss=(a,cause)=>{
  if(a.kind>1 || !['human','wolf'].includes(cause))return
  events.push({hour:w.time-start,kind:a.kind,hunter:cause,x:a.x*w.region.km,z:a.z*w.region.km})
}
while(w.time<start+yearHours(w))tick(w)
writeFileSync(join(out,arm+'-'+seed+'.sites'),JSON.stringify({seed,arm,hash:checksum(w),events})+'\n',{flag:'wx'})
