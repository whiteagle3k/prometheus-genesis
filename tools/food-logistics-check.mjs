// Check the first projected year against a full hourly continuation of B.
// No external neighbours are introduced in this independent local check.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {studySeeds} from '../src/annualPersistence.js'
import {prepareAgents} from '../src/entities.js'
import {tick} from '../src/world.js'
import {energyBalance,totalKcal} from '../src/nutrition.js'
import {hydrate} from '../src/resources.js'
import {participants} from '../web/participants.mjs'
const [path,kind,index]=process.argv.slice(2)
const w=hydrate(JSON.parse(readFileSync(path)))
assert.equal(w.origin,studySeeds[index])
assert.equal(w.setup.geo==='earth',kind==='m')
assert.ok(w.logisticsStudy.sharing && !w.logisticsStudy.carry)
assert.equal(w.time,17528)
assert.equal(energyBalance(w),0)
const size=()=>w.people.length-w.counts.deaths
const initial=size()
const {births,deaths}=w.counts
let hunger=0,under3=0,stocked=0
w.onLoss=(p,c)=>{
  if(p.reason!=='Hunger')return
  hunger++
  if(w.time-p.born<3*8760)under3++
  if(totalKcal(c.diet.stock))stocked++
}
const backend=participants({...process.env,EVOSIM_ENTITIES:'native'})
try{
  const quarters=[]
  for(const days of [92,92,91,90]){
    for(let i=0;i<24*days;i++){
      await prepareAgents(w,backend)
      tick(w)
    }
    assert.equal(energyBalance(w),0)
    quarters.push({people:size(),hunger,under3,stocked})
  }
  assert.equal(w.time,8+3*8760)
  assert.equal(size(),initial+(w.counts.births-births)-(w.counts.deaths-deaths))
  console.log(JSON.stringify({kind,seed:w.origin,initial,quarters,balance:energyBalance(w)}))
}finally{await backend.close()}
