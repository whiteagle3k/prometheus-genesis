// Local paired study. No teacher calls, resampling, or external arrivals.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { annualIsland, studySeeds } from '../src/annualPersistence.js'
import { livingState } from '../src/living.js'
import { tick } from '../src/world.js'
import { mature, relatives } from '../src/networks.js'
import { energyBalance } from '../src/nutrition.js'
import { observer } from './community-observer.mjs'
import { checksum } from './living-census.mjs'

const [out,arm,id,limit='50']=process.argv.slice(2)
const traceFamilies=process.argv[6]==='--families'
const seed=Number(id)
assert.ok(studySeeds.includes(seed) && ['D','F','G'].includes(arm))
const w=annualIsland(seed,'resilient',{nightRest:true,deepRest:true,riverCare:true,
  openCulture:true,adaptiveCulture:true,community:true,socialBands:arm==='G'?'reports':arm==='F'})
w.living=livingState(seed)
const survey=observer(w),start=w.time
let hours=0
for(let year=0;year<=Number(limit);year++){
  while(w.time<start+year*8760 && w.people.length>w.counts.deaths){
    const before=w.people.length
    tick(w)
    if(traceFamilies)for(let i=before;i<w.people.length;i++)traceBirth(w.people[i])
    hours+=w.people.length-w.counts.deaths
    if((w.time-start)%168===0)survey.weekly()
  }
  const live=w.people.filter(p=>!p.died)
  const newborns=w.people.slice(72)
  assert.equal(energyBalance(w),0)
  assert.equal(w.counts.births,newborns.length)
  assert.equal(live.length,72+w.counts.births-w.counts.deaths)
  assert.equal(live.length,w.tribes.reduce((n,c)=>n+c.size,0))
  const mixed=newborns.filter(p=>{
    const [mother,father]=p.parents.map(i=>w.people[i])
    assert.ok(!relatives(w.people,mother,father))
    return mother.birthCamp!==father.birthCamp
  })
  if(w.bands)assert.equal(mixed.length,w.bands.stats.crossBirths)
  const adults=live.filter(p=>mature(w,p))
  const without=within=>adults.filter(p=>p.sex && !adults.some(q=>!q.sex && q.hp>60 &&
    (!within || q.tribe===p.tribe) && !relatives(w.people,p,q))).length
  const {women,noMatch}=survey.report()
  const row={arm,seed,year,elapsed:w.time-start,hours,people:live.length,
    children:live.filter(p=>w.time-p.born<15*8760).length,
    camps:w.tribes.filter(c=>c.size).length,births:newborns.length,deaths:w.counts.deaths,
    hunger:w.people.filter(p=>p.died && p.reason==='Hunger').length,
    crossBirths:mixed.length,crossAlive:mixed.filter(p=>!p.died).length,
    women,noMatch,noLocal:without(true),noIsland:without(false),
    visits:w.links.trips,settled:w.links.settled,
    ...(w.bands?.stats??{}),fusions:w.resilience.stats.fusions??0,
    fusionAttempts:w.resilience.stats.fusionAttempts??0,fusionReturns:w.resilience.stats.fusionReturns??0,
    fusionPeople:w.resilience.stats.fusionPeople??0,
    hash:year===0||year===1||year%25===0||!live.length?checksum(w):''}
  writeFileSync(join(out,arm+'-'+seed+'.ndjson'),JSON.stringify(row)+'\n',{flag:year?'a':'wx'})
  if(!live.length)break
}

// Optional read-only audit at the hour of birth, before the next change of home.
function traceBirth(child){
  const pair=child.parents.map(id=>w.people[id])
  if(pair[0].birthCamp===pair[1].birthCamp)return
  for(const [index,value] of child.alleles.entries()){
    const source=pair[index%2].alleles
    const base=index-index%2
    const mutation=child.mutations.find(m=>m.copy===index)
    if(mutation)assert.equal(value,mutation.value)
    const original=mutation?.before??value
    assert.ok(original===source[base] || original===source[base+1])
  }
  const camp=id=>w.tribes[id].name
  const conception=child.born-Math.round(.75*8760)
  const parents=pair.map(p=>{
    const m=p.lastMove
    return {name:p.name,id:p.id,origin:camp(p.birthCamp),...(m?{
      at:m.at,from:camp(m.from),to:camp(m.to),met:w.people[m.contact].name,
      metOtherParent:child.parents.includes(m.contact) && m.contact!==p.id,
    }:{})}
  })
  console.log(JSON.stringify({child:child.name,id:child.id,home:camp(child.birthCamp),
    conception,born:child.born,parents,copies:child.alleles.length,mutations:child.mutations.length}))
}
