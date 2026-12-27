// Take once, after 20 undisturbed years, then compare to the uncut twin.
import {watchWorld,studySeeds} from '../src/annualPersistence.js'
import {growRiver} from '../src/resources.js'
import {firstOfMonth} from '../src/species.js'
import assert from 'node:assert/strict'
console.log('seed,arm,yearAfterTake,trout,troutControl,grayling,graylingControl')
for(const seed of studySeeds)for(const arm of ['A','B']){
  const pair=[0,1].map(()=>watchWorld(seed,false,true,true,arm==='B',false))
  const n=(w,g)=>w.fish.reduce((s,r)=>s+(!!r.grayling===g?r.available:0),0)
  for(let day=1;day<=365*35;day++){
    for(const w of pair){
      w.time=24*day
      if(firstOfMonth(w))growRiver(w)
    }
    const y=day/365-20
    if(y===0){
      assert.deepEqual(pair[0].fish,pair[1].fish)
      for(const r of pair[0].fish)r.take(Math.floor(.9*r.available))
    }
    if(y>=0&&Number.isInteger(y))
      console.log([seed,arm,y,...[false,true].flatMap(g=>pair.map(w=>n(w,g)))].join(','))
  }
}
