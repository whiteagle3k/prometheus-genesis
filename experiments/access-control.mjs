// Replay the archived V worlds without the individual casebook, measuring
// the interaction counters that were not in the original annual tables.
import {rangeTrial} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {edibleKg} from '../src/calibration.js'
import {checksum} from './living-census.mjs'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'

const [out,id]=process.argv.slice(2)
const w=rangeTrial(Number(id),'V')
const extra={largeStrikes:0,largeKills:0,largeKg:0,dugHours:0}
w.onStrike=(target,hit)=>{
  const kg=edibleKg(w,target,true)
  if(kg<20)return
  extra.largeStrikes++
  if(hit){extra.largeKills++;extra.largeKg+=kg}
}
w.onDig=()=>extra.dugHours++
for(let year=0;year<=10;year++){
  if(year)for(let i=0;i<8760;i++)tick(w)
  const s=w.exchange.stats
  const row={...extra,year,hash:checksum(w),aidTrips:s.trips,aidCount:s.deliveries,
    aidKcal:s.delivered,stays:w.alliances.stats.stays,guests:w.alliances.stats.guests,
    arrived:w.winter.stats.guestArrivals,otherMilk:w.households.care.otherMilk,allMilk:w.households.stats.milk}
  writeFileSync(join(out,'control-'+id+'.jsonl'),JSON.stringify(row)+'\n',{flag:year?'a':'wx'})
}
