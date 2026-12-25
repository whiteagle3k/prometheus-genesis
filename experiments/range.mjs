// Paired local trials. The observer never draws from the simulation RNG.
import assert from 'node:assert/strict'
import {appendFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {attachAudit} from './winter-audit.mjs'
import {peers} from './range-peers.mjs'
import {rangeTrial} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {energyBalance,totalKcal} from '../src/nutrition.js'
import {season} from '../src/species.js'
import {observer} from './community-observer.mjs'
import {checksum} from './living-census.mjs'

const [out,arm,id,limit='200']=process.argv.slice(2)
const seed=Number(id)
const w=rangeTrial(seed,arm)
const file=join(out,arm+'-'+seed)
const survey=observer(w),start=w.time
const incidents=[]
const audit=process.argv[6]==='audit' && attachAudit(w,arm,seed,
  event=>appendFileSync(file+'.deaths',JSON.stringify(event)+'\n'))
if(audit)writeFileSync(file+'.deaths','',{flag:'wx'})
if(!audit && w.range?.needFirst)w.onLoss=(p,c)=>{
  if(p.reason==='Hunger')incidents.push(peers(w,p,c,arm,seed))
}
let hours=0,movement=0,lastLoss=0
const loss=[0,0,0,0],exposure=[0,0,0,0]
const sum=fn=>w.tribes.reduce((n,c)=>n+fn(c),0)
writeFileSync(file+'.moves','',{flag:'wx'})
for(let year=0;year<=Number(limit);year++){
  while(w.time<start+year*8760 && w.people.length>w.counts.deaths){
    tick(w)
    const n=w.people.length-w.counts.deaths
    hours+=n
    const s=season(w)
    exposure[s]+=n
    if(lastLoss!==w.counts.deaths){
      loss[s]+=w.people.filter(p=>p.died===w.time && p.reason==='Hunger').length
      lastLoss=w.counts.deaths
    }
    if((w.time-start)%168===0)survey.weekly()
    while(movement<w.movements.length){
      const m=w.movements[movement++]
      if(m.kind==='seasonal')appendFileSync(file+'.moves',JSON.stringify({arm,seed,year,s,...m})+'\n')
    }
  }
  const live=w.people.filter(p=>!p.died)
  assert.equal(energyBalance(w),0)
  assert.equal(live.length,72+w.counts.births-w.counts.deaths)
  assert.equal(live.length,sum(c=>c.size))
  const {residentWeeks,emptyWeeks,separatedWeeks,deliveries,delivered}=survey.report()
  const row={arm,seed,year,elapsed:w.time-start,hours,people:live.length,
    children:live.filter(p=>w.time-p.born<15*8760).length,
    camps:w.tribes.filter(c=>c.size).length,births:w.counts.births,deaths:w.counts.deaths,
    hunger:w.people.filter(p=>p.died && p.reason==='Hunger').length,loss,exposure,
    area:w.region.area,km:w.region.km,walkKm:w.region.walkKm,
    residentWeeks,emptyWeeks,separatedWeeks,deliveries,delivered,
    moves:w.seasonalMoves.moves,moveKm:w.region.moveKm,cancelled:w.seasonalMoves.cancelled,
    expense:sum(c=>c.diet.expense),eaten:sum(c=>totalKcal(c.diet.eaten)),waste:sum(c=>totalKcal(c.diet.waste)),
    plant:sum(c=>c.diet.delivered[0]),meat:sum(c=>c.diet.delivered[1]),fish:sum(c=>c.diet.delivered[2]),
    ...(arm==='Q'||arm==='T'||arm==='W'?{
      youngHunger:w.people.filter(p=>p.died && p.reason==='Hunger' && p.died-p.born<15*8760).length,
      strikes:sum(c=>c.ledger.attempts),kills:sum(c=>c.ledger.kills),...w.subsistence?.stats
    }:{}),
    ...w.range?.stats,...(audit?audit():{}),hash:year===0||year===1||year%25===0||!live.length?checksum(w):''}
  if(audit)assert.equal(row.hunger,row.losses)
  assert.equal(row.hunger,loss.reduce((a,b)=>a+b,0))
  writeFileSync(file+'.ndjson',JSON.stringify(row)+'\n',{flag:year?'a':'wx'})
  if(!live.length)break
}
if(!audit && w.range?.needFirst){
  assert.equal(incidents.length,loss.reduce((a,b)=>a+b,0))
  writeFileSync(file+'.peers',JSON.stringify(incidents),{flag:'wx'})
}
