// Independent projections from day zero. No measured deaths are inserted.
import {readFileSync} from 'node:fs'
import {studySeeds,watchWorld} from '../src/annualPersistence.js'
import {participants} from '../web/participants.mjs'
import {simplify,project} from '../web/seasonal.mjs'
const folder=process.argv[2]
const backend=participants({...process.env,EVOSIM_ENTITIES:'native'})
console.log('seed,arm,fold,day,people,hunger,kg,legacyPeople,legacyHunger,legacyKg,projectedPeople,projectedHunger,projectedKg')
try{
  for(const [i,seed] of studySeeds.entries())for(const arm of 'AB'){
    const days=JSON.parse(readFileSync(folder+'/'+i+arm+'.days'))
    const states=[]
    for(const local of [false,true]){
      const w=simplify(watchWorld(seed,false,true,true,true,arm==='B'),true,local)
      const rows=[]
      for(let q=0;q<4;q++){
        await project(w,w.setup,backend)
        rows.push([w.people.length,w.counts.hungerDeaths,w.river.grams/1000])
      }
      states.push(rows)
    }
    for(const [q,d] of [92,184,275,365].entries()){
      const r=days[d]
      console.log([seed,arm,i>=8?'test':arm==='A'?'fit':'transfer',d,r.people,r.hunger,r.grams/1000,
        ...states[0][q],...states[1][q]].join(','))
    }
  }
}finally{await backend.close()}
