import {age,inside,year} from '../web/weeklyFamilies.mjs'
import {startStores} from '../web/weeklyStores.mjs'
import {scaleAudit} from './scaleAudit.mjs'

const counters=['eligibleDays','pairedDays','kinBlockedDays','remoteDays','unmatchedDays',
  'sumF','observedBirths','doubleBirths','unions','newUnions','intervals','months',
  'cohortFirst','cohortAges','infantHunger','toddlerHunger','childHunger','adultHunger']
const classes=['fresh','dried','durable']
const band=a=>a<20?'18':a<35?'20':a<40?'35':'40'

// No random draws. Track the cohort by birthplace through the whole
// regional network, including children who subsequently leave the window.
export function generationAudit(w,world,history,arm,end,closed){
  if(!['A','F','K','B'].includes(arm) || !w.weekly.scale?.reserves)
    throw Error('Expected the combined scale baseline')
  if('KB'.includes(arm))w.weekly.ageSchedule=true
  if('FB'.includes(arm))startStores(w,world,history)
  const periods=[],births=[]
  const empty=()=>Object.fromEntries(['infant','juvenile','adult','elder','hungerWinter',
    'unionMoves','borderUnions','birthCohort','survived15','personDays','winterDays','winterShort',
    'loss','overflow','drying','autumnStock','autumnPeople','fresh','dried','durable',
    ...['18','20','35','40'].flatMap(a=>['births'+a,'days'+a])].map(k=>[k,0]))
  let row=empty(),previous={}
  w.onLocalBirth=(m,child)=>{
    const stream=w.weekly.strait
    if(stream && child.parents.some(id=>stream.migrants[id]))stream.children++
    const a=age(w,m)
    if(a>=18 && a<45)row['births'+band(a)]++
    if(child.born+15*year<=8+end*year)births.push([row,child.id])
  }
  w.onUnionMove=(m,f)=>{
    if(inside(w,m) && inside(w,f))row.unionMoves++
    if(inside(w,m)!==inside(w,f))row.borderUnions++
  }
  w.onDeath=(p,hunger)=>{
    if(!inside(w,p))return
    const a=age(w,p)
    row[a<1?'infant':a<15?'juvenile':a<50?'adult':'elder']++
    if(hunger && w.quarter%4===3)row.hungerWinter++
  }
  // Reuse the same energy checks for every active camp-week, even in
  // long runs. Only the closed third-year check exports all four seasons.
  const scale=scaleAudit(w,arm)
  const capture=w.onScale
  if(!closed)delete w.onRation
  w.onScale=(r,flow)=>{
    capture(r,flow)
    const exp=r.band.length*r.span
    row.personDays+=exp
    if(w.quarter%4===3){
      row.winterDays+=exp
      if(r.balance<0)row.winterShort+=exp
    }
    for(const p of r.band){
      const a=age(w,p)
      if(p.sex && a>=18 && a<45)row['days'+band(a)]+=r.span
    }
    row.loss+=(r.spoiled+flow.drying+flow.excess)*2400
    row.overflow+=flow.excess*2400
    row.drying+=(r.inventory?.drying??flow.drying)*2400
    if(r.inventory)classes.forEach((key,i)=>row[key]+=r.inventory.lost[i]*2400)
  }
  return {periods,report:closed?scale.report:undefined,finish(){
    if(closed)scale.finish()
    if(w.quarter%4===3){
      for(const c of w.camps)if(!c.outside)row.autumnStock+=((c.stock??0)+(c.preserved??0))*2400
      row.autumnPeople+=w.people.filter(p=>inside(w,p)).length
    }
    const y=w.quarter/4
    if(y%50 && y!==end)return
    row.year=y
    const s=w.weekly.stats
    for(const key of counters)row[key]=s[key]-(previous[key]??0)
    previous={...s}
    periods.push(row)
    row=empty()
    if(y===end)for(const [cohort,id] of births){
      const [,born,,,died]=w.lineage[id]
      cohort.birthCohort++
      if(!died || died-born>=15*year)cohort.survived15++
    }
  }}
}
