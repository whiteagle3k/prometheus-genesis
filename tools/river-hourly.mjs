// Hourly validation against the full Watch worker policy. One island per process.
import {studySeeds,watchWorld} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {prepareAgents} from '../src/entities.js'
import {participants} from '../web/participants.mjs'
import {writeFileSync} from "node:fs"
import assert from 'node:assert/strict'
const [index,arm,days='365',checkpoint]=process.argv.slice(2)
assert.ok(['A','B'].includes(arm))
const seed=studySeeds[+index]
const w=watchWorld(seed,false,true,true,arm==='B',false)
assert.equal(!!w.riverRecovery,arm==='B')
const backend=participants({...process.env, EVOSIM_ENTITIES:'native'})
let bank=0
w.onBankHour=()=>bank++
try{
  for(let day=0;day<=+days;day++){
    if([0,1,3,7,14,30,60,90,120,180,270,365,+days].includes(day)){
      const fish=[false,true].map(g=>{
        const reaches=w.fish.filter(r=>!!r.grayling===g)
        return [reaches.reduce((s,r)=>s+r.available,0),reaches.filter(r=>!r.available).length,
          reaches.filter(r=>!r.available&&!r.eggs&&!r.young.some(Boolean)).length]
      })
      console.log(JSON.stringify({seed,arm,day,people:w.people.filter(p=>!p.died).length,
        bank,kg:w.foodAccess.fishGrams/1000,fish}))
    }
    if(day===+days)break
    for(let i=0;i<24;i++){await prepareAgents(w,backend);tick(w)}
  }
  if(checkpoint)writeFileSync(checkpoint,JSON.stringify(w))
}finally{await backend.close()}
