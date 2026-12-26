// Fixed stock and operator. Integrate the same depletion probabilities as
// takeSession exactly, so the gear comparison adds no extra island replicates.
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {attempts,spawningRun,troutPortion} from '../src/riverFood.js'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'

function expected(stock,n,p){
  const mass=[1]
  for(let i=0;i<n;i++){
    for(let k=i;k>=0;k--){
      const next=mass[k]*p*Math.sqrt((stock-k)/stock)
      mass[k+1]=(mass[k+1]??0)+next
      mass[k]-=next
    }
  }
  assert.ok(Math.abs(mass.reduce((s,x)=>s+x,0)-1)<1e-10)
  return mass.reduce((s,x,i)=>s+x*i,0)
}

const output=['arm,seed,fish,day,run,method,soak,stock,tries,expectedFish,expectedKcal']
for(const seed of studySeeds)for(const arm of ['Z','AA']){
  const w=rangeTrial(seed,arm)
  for(const grayling of [true,false]){
    const r=w.fish.find(site=>site.grayling===grayling)
    for(const day of [15,135,229]){
      w.time=24*day
      const run=Number(spawningRun(w,r))
      for(const method of ['solo','drive','trap','both']){
        const trap=method==='trap'||method==='both'
        for(const h of trap?[0,4,12,24,48]:[0]){
          r.barrier=trap?{until:w.time+72-h,checked:w.time-h,camp:0}:null
          const tries=attempts(w,r,method)
          const chance=(.5+(trap?.15:method==='drive'?.10:0))*Math.sqrt(r.available/r.capacity)
          const fish=expected(r.available,tries,chance)
          assert.ok(fish<=tries && tries<=r.available)
          output.push([arm,seed,grayling?'grayling':'trout',day,run,method,h,r.available,
            tries,fish,fish*troutPortion(w,r).kcal].join(','))
        }
      }
    }
  }
}
writeFileSync(join(process.argv[2],'effort.csv'),output.join('\n')+'\n')
