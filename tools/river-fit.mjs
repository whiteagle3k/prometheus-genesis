// Calibration uses the first eight controls only. Both census size and
// starvation events matter. Fit no species-specific or island-specific rates.
import {readFileSync} from 'node:fs'
import {studySeeds,watchWorld} from '../src/annualPersistence.js'
import {simplify,project} from '../web/seasonal.mjs'
const folder=process.argv[2]
const totals=[]
for(const demand of [1.08,1.12,1.16,1.20,1.24,1.28,1.32]){
  let size=0,hunger=0,catchKg=0,n=0
  for(const [i,seed] of studySeeds.slice(0,8).entries()){
    const data=JSON.parse(readFileSync(folder+'/'+i+'A.days'))
    const w=simplify(watchWorld(seed,false,true,true,true,false),true,true)
    w.demandScale=demand
    for(const day of [92,184,275,365]){
      await project(w,w.setup)
      size+=Math.abs(w.people.length-data[day].people)
      hunger+=Math.abs(w.counts.hungerDeaths-data[day].hunger)
      catchKg+=Math.abs(w.river.grams-data[day].grams)/1000
      n++
    }
  }
  totals.push({demand,people:size/n,hunger:hunger/n,kg:catchKg/n,loss:(size+hunger)/n})
}
console.table(totals)
