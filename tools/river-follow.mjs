// Alternate starting point for the projection: the actual end of the first or second
// Watch year. The hourly checkpoint is private intermediate data.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {studySeeds,watchWorld} from '../src/annualPersistence.js'
import {totalKcal} from '../src/nutrition.js'
import {simplify,project,newborn,related} from '../web/seasonal.mjs'
import {restoreRiver} from '../web/seasonalRiver.mjs'
import {participants} from '../web/participants.mjs'

const [index,arm,file,mode]=process.argv.slice(2)
const camps=mode==='camps' || mode==='cross'
const closed=mode==='closed'
const accessStudy=mode==='access' || closed || camps
const seed=studySeeds[+index]
const world=JSON.parse(readFileSync(file,'utf8'))
assert.equal(world.origin,seed)
const base=(world.time-8)/8760
assert.ok(base===1 || (accessStudy && base===2))
assert.equal(!!world.riverRecovery,accessStudy||arm==='B')
assert.equal(!!world.riverAccess,camps || (accessStudy && arm==='B'))
if(camps)assert.equal(!!world.campNetwork,arm==='B')
if(mode==='cross'){
  if(world.campNetwork)delete world.campNetwork
  else world.campNetwork={version:1}
}
const initial=simplify(watchWorld(seed,false,true,true,accessStudy||arm==='B',false),true)
const w=simplify(world,true,accessStudy)
restoreRiver(w)
// Preserve the habitat baseline and re-pair the random stream for the
// projection. Keep the actual animal abundance and inheritance stream.
w.baseline=initial.baseline
w.seed=initial.seed
w.quarter=4*base
w.river.grams=world.foodAccess.fishGrams
if(closed)w.river.noTake=true
if(!accessStudy)for(const [i,c] of w.camps.entries())c.store=totalKcal(world.tribes[i].diet.stock)/(2400*91.25)
const roster=w.people
// One-hour action cues expire at the handoff. Preserve utility state and
// experience, but do not repeat an alarm or hunt for the next 199 years.
for(const p of roster){
  p.action=null
  if(p.agent)p.agent.action=null
  p.hunting=p.pursuit=p.migrating=null
}
for(const r of w.fish)if(r.agent)delete r.agent.source
w.people=roster.filter(p=>!p.died)
const losses=roster.filter(p=>p.died)
for(const p of losses)w.lineage[p.id][4]=p.died
for(const p of w.people){
  if(p.due)p.nextBirth=Infinity
  else if(p.nextChild>w.time)p.nextBirth=4*base+Math.ceil((p.nextChild-w.time)/2190)
}
const {births,deaths}=world.counts
assert.equal(losses.length,deaths)
const arrivals=roster.length-72-births
assert.ok(arrivals>=0)
Object.assign(w.counts,{births,deaths,hungerDeaths:losses.filter(p=>p.reason==='Hunger').length})
console.error(seed,arm,JSON.stringify(Object.fromEntries(
  Object.entries(Object.groupBy(losses,p=>p.reason.startsWith('Clash')?'Clash':p.reason)).map(([k,v])=>[k,v.length]))))
const early=losses.filter(p=>p.reason==='Hunger' && p.died<=8+90*24).length
const stock=g=>{
  const rs=w.fish.filter(r=>!!r.grayling===g)
  const occupied=rs.filter(r=>r.available || r.eggs || r.young.some(Boolean))
  return [rs.reduce((s,r)=>s+r.available,0),rs.length-occupied.length,
    new Set(rs.map(r=>r.river)).size-new Set(occupied.map(r=>r.river)).size]
}
if(+index===0 && arm==='A')console.log('seed,arm,year,people,births,arrivals,deaths,hungerDeaths,kg,troutAdults,troutEmpty,troutLostRivers,graylingAdults,graylingEmpty,graylingLostRivers,hungerByDay90')
const budgets=new Map(), risks=[]
if(accessStudy && !closed){
  w.onBudget=(camp,need,land,fish,stored,gap)=>budgets.set(camp,[need,land,fish,stored,gap].map(n=>Number(n.toFixed(5))))
  w.onSeasonLoss=p=>risks.push([seed,arm,w.quarter,p.tribe,p.id,...budgets.get(p.tribe),Number(p.hungerRisk.toFixed(6))])
}
const activity=[]
const backend=participants({...process.env,EVOSIM_ENTITIES:'native'})
try{
  for(let y=base;y<=200;y++){
    if(y>base)for(let q=0;q<4;q++){
      await project(w,w.setup,backend)
      // Complete pregnancies already initiated during the hourly year.
      if(y===base+1)for(const m of w.people.slice())if(m.due && m.due<=w.time){
        newborn(w,m,roster[m.mate])
        m.due=null
      }
    }
    if(camps){
      const counters=w.social?.stats
      if(counters)assert.ok(Math.abs(counters.sent-counters.received)<1e-6)
      activity.push({seed,arm,year:y,camps:new Set(w.people.map(p=>p.tribe)).size,
        ...(counters??{})})
    }
    assert.equal(w.people.length,72+w.counts.births+arrivals-w.counts.deaths)
    assert.equal(w.time,8+y*8760)
    console.log([seed,arm,y,w.people.length,w.counts.births,arrivals,w.counts.deaths,
      w.counts.hungerDeaths,w.river.grams/1000,...stock(false),...stock(true),early].join(','))
  }
  if(camps)writeFileSync(file+'.'+mode,JSON.stringify(activity))
  if(accessStudy && !closed && mode!=='cross'){
    writeFileSync(file+'.risks',JSON.stringify(risks))
    const age=p=>(w.time-p.born)/8760
    const male=w.people.filter(p=>!p.sex && age(p)>=18 && age(p)<55)
    const female=w.people.filter(p=>p.sex && age(p)>=18 && age(p)<40)
    const possible=female.filter(m=>male.some(f=>!related(m,f)))
    writeFileSync(file+'.families',JSON.stringify({seed,arm,people:w.people.length,
      children:w.people.filter(p=>age(p)<18).length,male:male.length,female:female.length,
      potentialMothers:possible.length,ready:possible.filter(m=>!(m.nextBirth>w.quarter)).length}))
  }
}finally{await backend.close()}
