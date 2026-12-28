// Counterfactual for fishing only. No human dynamics or immigration.
// Use exactly the projected calendar, migration, cohort survival and drift.
import {readFileSync} from 'node:fs'
import {restoreRiver,riverQuarter} from '../web/seasonalRiver.mjs'
import {activate} from '../src/island.js'
import {layoutFor} from '../src/earth.js'

const {fish,origin,time,region,riverAccess,riverRecovery,setup,logisticsStudy}=JSON.parse(readFileSync(process.argv[2]))
if(time!==17528 || !riverRecovery || !logisticsStudy.birthsInTransit)throw Error('Missing Y2 river')
activate(layoutFor(setup))
const w={fish,region,origin,time,riverAccess,riverRecovery,camps:[],people:[],quarter:8,
  river:{noTake:true,portions:true},weekly:{calibration:{drift:true},stats:{juvenileMoves:0}}}
restoreRiver(w)
const annual=[]
for(let year=2;year<=200;year++){
  if(year>2)for(const days of [92,92,91,90]){
    riverQuarter(w)
    w.time+=days*24
    w.quarter++
  }
  const row={year}
  for(const name of ['trout','grayling']){
    const pools=fish.filter(r=>!!r.grayling===(name==='grayling'))
    row[name]=pools.reduce((n,r)=>n+r.available,0)
    row[name+'Reach']=pools.filter(r=>r.available || r.eggs || r.young.some(Boolean)).length
  }
  annual.push(row)
}
console.log(JSON.stringify({fieldArm:'N',seed:origin,annual}))
