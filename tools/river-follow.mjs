// Alternate starting point for the projection: the actual end of the first
// Watch year. The hourly checkpoint is private intermediate data.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {studySeeds,watchWorld} from '../src/annualPersistence.js'
import {totalKcal} from '../src/nutrition.js'
import {simplify,project,newborn} from '../web/seasonal.mjs'
import {restoreRiver} from '../web/seasonalRiver.mjs'
import {participants} from '../web/participants.mjs'

const [index,arm,file]=process.argv.slice(2)
const seed=studySeeds[+index]
const world=JSON.parse(readFileSync(file,'utf8'))
assert.equal(world.origin,seed)
assert.equal(world.time,8768)
assert.equal(!!world.riverRecovery,arm==='B')
const initial=simplify(watchWorld(seed,false,true,true,arm==='B'),true)
const w=simplify(world,true)
restoreRiver(w)
// Preserve the habitat baseline and re-pair the random stream for the
// projection. Keep the actual animal abundance and inheritance stream.
w.baseline=initial.baseline
w.seed=initial.seed
w.quarter=4
w.river.grams=world.foodAccess.fishGrams
for(const [i,c] of w.camps.entries())c.store=totalKcal(world.tribes[i].diet.stock)/(2400*91.25)
const roster=w.people
// One-hour action cues expire at the handoff. Preserve utility state and
// experience, but do not repeat an alarm or hunt for the next 199 years.
for(const p of roster){
  p.action=null
  p.agent.action=null
  p.hunting=p.pursuit=p.migrating=null
}
for(const r of w.fish)if(r.agent)delete r.agent.source
w.people=roster.filter(p=>!p.died)
const losses=roster.filter(p=>p.died)
for(const p of losses)w.lineage[p.id][4]=p.died
for(const p of w.people){
  if(p.due)p.nextBirth=Infinity
  else if(p.nextChild>w.time)p.nextBirth=4+Math.ceil((p.nextChild-w.time)/2190)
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
const backend=participants({...process.env,EVOSIM_ENTITIES:'native'})
try{
  for(let y=1;y<=200;y++){
    if(y>1)for(let q=0;q<4;q++){
      await project(w,w.setup,backend)
      // Complete pregnancies already initiated during the hourly year.
      if(y===2)for(const m of w.people.slice())if(m.due && m.due<=w.time){
        newborn(w,m,roster[m.mate])
        m.due=null
      }
    }
    assert.equal(w.people.length,72+w.counts.births+arrivals-w.counts.deaths)
    assert.equal(w.time,8+y*8760)
    console.log([seed,arm,y,w.people.length,w.counts.births,arrivals,w.counts.deaths,
      w.counts.hungerDeaths,w.river.grams/1000,...stock(false),...stock(true),early].join(','))
  }
}finally{await backend.close()}
