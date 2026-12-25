// Cohort and food accounting for matched, hourly 365-day worlds.
// No observer draws randomness or changes a decision.
import assert from 'node:assert/strict'
import {appendFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {rangeTrial} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {energyBalance,totalKcal} from '../src/nutrition.js'
import {season} from '../src/species.js'
import {foodSecurity} from '../src/provisioning.js'
import {attachAudit} from './winter-audit.mjs'
import {storeObserver} from './store-observer.mjs'
import {observer} from './community-observer.mjs'
import {checksum} from './living-census.mjs'

const [out,arm,id,limit='200']=process.argv.slice(2)
const seed=Number(id), yearHours=8760
const stores=process.argv[6]==='stores'
const troutOnly=stores && arm==='fishOnly'
assert.ok((troutOnly || (stores?['L','P']:['T','W','L']).includes(arm)) && +limit>0 && +limit<=200)
const w=rangeTrial(seed,troutOnly?'L':arm), start=w.time
if(troutOnly)w.troutOnly=true
const file=join(out,arm+'-'+seed+'.ndjson')
const survey=observer(w)
// T and W already have complete journals in docs/winter-access.
const stock=stores && storeObserver(w)
if(arm===(stores?'P':'L')){
  const journal=join(out,arm+'-'+seed+'.deaths')
  writeFileSync(journal,'',{flag:'wx'})
  attachAudit(w,arm,seed,event=>appendFileSync(journal,JSON.stringify(event)+'\n'))
}
const gates={womanDays:0,pregnantDays:0,spacingDays:0,healthDays:0,hungerDays:0,foodDays:0,readyDays:0,windows:0}
w.onFamilyDay=(p,c)=>{
  gates.womanDays++
  const k=p.due?'pregnantDays':p.nextChild>w.time?'spacingDays':p.hp<75?'healthDays':
    p.hunger>55?'hungerDays':foodSecurity(w,c)<.75?'foodDays':'readyDays'
  gates[k]++
}
w.onFamilyWindow=()=>gates.windows++
const sum=fn=>w.tribes.reduce((n,c)=>n+fn(c),0)
const exposure=[0,0,0,0],loss=[0,0,0,0]
let hours=0,lastLoss=0
for(let year=0;year<=+limit;year++){
  while(w.time<start+year*yearHours && w.people.length>w.counts.deaths){
    tick(w)
    const n=w.people.length-w.counts.deaths,s=season(w)
    hours+=n
    exposure[s]+=n
    if(lastLoss!==w.counts.deaths){
      loss[s]+=w.people.filter(p=>p.died===w.time && p.reason==='Hunger').length
      lastLoss=w.counts.deaths
    }
    if((w.time-start)%168===0)survey.weekly()
  }
  const live=w.people.filter(p=>!p.died)
  assert.equal(energyBalance(w),0)
  assert.equal(live.length,72+w.counts.births-w.counts.deaths)
  assert.equal(live.length,sum(c=>c.size))
  const ages={infantHours:0,childHours:0,olderHours:0,infantLoss:0,childLoss:0,olderLoss:0,
    infantDeaths:0,childDeaths:0,olderDeaths:0,womanHours:0,pregnantLoss:0,pending:0}
  for(const p of w.people){
    // Number of included post-tick censuses, from birth up to but excluding death.
    const from=Math.max(start+1,p.born),to=p.died??(w.time+1)
    const band=(l,h)=>Math.max(0,Math.min(to,p.born+h)-Math.max(from,p.born+l))
    ages.infantHours+=band(0,4380)
    ages.childHours+=band(4380,15*yearHours)
    ages.olderHours+=band(15*yearHours,Infinity)
    if(p.sex)ages.womanHours+=band(18*yearHours,40*yearHours)
    if(p.due)ages[p.died?'pregnantLoss':'pending']++
    if(!p.died)continue
    const age=p.died-p.born,k=age<4380?'infant':age<15*yearHours?'child':'older'
    ages[k+'Deaths']++
    if(p.reason==='Hunger')ages[k+'Loss']++
  }
  assert.equal(ages.infantHours+ages.childHours+ages.olderHours,hours)
  const {residentWeeks,emptyWeeks,separatedWeeks,deliveries,delivered,intervals,months,
    conceptions,laterConceptions,otherCamp,near,far,noMatch,noBond,awayOnly}=survey.report()
  const row={arm,seed,year,elapsed:w.time-start,hours,people:live.length,
    children:live.filter(p=>w.time-p.born<15*yearHours).length,
    camps:w.tribes.filter(c=>c.size).length,births:w.counts.births,deaths:w.counts.deaths,
    hunger:ages.infantLoss+ages.childLoss+ages.olderLoss,youngHunger:ages.infantLoss+ages.childLoss,
    area:w.region.area,walkKm:w.region.walkKm,residentWeeks,emptyWeeks,separatedWeeks,deliveries,delivered,
    moves:w.seasonalMoves.moves,expense:sum(c=>c.diet.expense),waste:sum(c=>totalKcal(c.diet.waste)),
    plant:sum(c=>c.diet.delivered[0]),meat:sum(c=>c.diet.delivered[1]),fish:sum(c=>c.diet.delivered[2]),
    ...(w.lean?{casts:sum(c=>c.ledger.casts),caught:sum(c=>c.ledger.caught),
      cached:w.region.saved,retrieved:w.region.retrieved,rot:w.region.rot}:{}),
    trout:w.fish.reduce((n,f)=>n+f.available,0),kills:sum(c=>c.ledger.kills),
    intervals,months,conceptions,laterConceptions,otherCamp,near,far,noMatch,noBond,awayOnly,...gates,...ages,
    ...w.lean?.stats,...(stock?stock():{}),hash:year===0||year===1||year%25===0||!live.length?checksum(w):''}
  for(const [i,s] of ['spring','summer','autumn','winter'].entries()){
    row[s]=loss[i];row[s+'Hours']=exposure[i]
  }
  assert.equal(row.hunger,loss.reduce((a,b)=>a+b,0))
  assert.equal(row.conceptions,row.births+row.pending+row.pregnantLoss)
  writeFileSync(file,JSON.stringify(row)+'\n',{flag:year?'a':'wx'})
  if(!live.length)break
}
