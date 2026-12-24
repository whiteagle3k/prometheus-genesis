// Reconstruct each observation from an offline E tape. Keep all other
// answers conditional on the usual signature and confidence checks.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { annualIsland, studySeeds } from '../src/annualPersistence.js'
import { livingState, decisionsFor } from '../src/living.js'
import { hydrate } from '../src/resources.js'
import { tick } from '../src/world.js'

const [island,hour,person]=process.argv.slice(2)
const seed=Number(island)
assert.ok(studySeeds.includes(seed),'Usage: node experiments/encounter-branch.mjs SEED WORLD_HOUR ACTOR or SEED --early')
const tape=JSON.parse(readFileSync(new URL('../docs/community/E-'+seed+'.json',import.meta.url)))
assert.equal(tape.seed,seed)
const w=annualIsland(seed,'resilient',{nightRest:true,deepRest:true,riverCare:true,
  openCulture:true,adaptiveCulture:true,community:true})
w.living=livingState(seed)
decisionsFor(w,{history:tape.record})

function observe(v,id){
  const p=v.people[id]
  const now=text=>p.memory.some(m=>m.at===v.time && m.text.startsWith(text))
  return {hour:v.time,action:p.action,reason:p.reason,hp:p.hp,energy:p.energy,
    hunger:p.hunger,injured:p.wound>v.time,dead:!!p.died,carrying:!!p.load,
    events:p.memory.filter(m=>m.at===v.time).map(m=>m.text),
    successfulHunt:now('Successful hunt · ')}
}
function contrast(at,id){
  const actor='s'+id
  const answer=tape.record[at]?.[actor]
  assert.ok(answer,'No accepted answer at these coordinates. See encounters.csv.')
  while(w.time<at-1)tick(w)
  assert.equal(w.time,at-1)
  const pair=[hydrate(structuredClone(w)),hydrate(structuredClone(w))]
  const remaining={...tape.record[at]}
  delete remaining[actor]
  decisionsFor(pair[0],{history:tape.record})
  decisionsFor(pair[1],{history:{...tape.record,[at]:remaining}})
  const hours=[],first=[]
  for(let t=0;t<24;t++){
    for(const v of pair)tick(v)
    if(!t){
      for(const v of pair)first.push(v.people[id].lastEncounter)
      assert.equal(first[1].at,at)
      assert.notEqual(first[1].source,'teacher')
      assert.deepEqual(first[0].facts,first[1].facts)
    }
    hours.push({advised:observe(pair[0],id),withheld:observe(pair[1],id)})
  }
  assert.deepEqual(pair[0].living.record[at][actor],answer)
  assert.equal(pair[1].living.record[at]?.[actor],undefined)
  return {seed,at,id,name:w.people[id].name,advised:first[0],withheld:first[1],hours}
}

if(hour==='--early'){
  for(const [stamp,items] of Object.entries(tape.record)){
    if(+stamp>20*8760+8)break
    for(const k of Object.keys(items))if(k.startsWith('s')){
      const r=contrast(+stamp,+k.slice(1))
      const report={seed,hour:r.at,actor:r.id}
      for(const field of ['advised','withheld']){
        report[field]=r[field].pick
        report[field+'Wound']=Number(r.hours.some(t=>t[field].injured))
        report[field+'Hunt']=Number(r.hours.some(t=>t[field].successfulHunt))
        report[field+'Death']=Number(r.hours.at(-1)[field].dead)
        const seen=event=>Number(r.hours.some(t=>t[field].events.includes(event)))
        report[field+'SpeciesWound']=seen(r[field].facts.prey+' strike')
        report[field+'SpeciesHunt']=seen('Successful hunt · '+r[field].facts.prey)
      }
      console.log(JSON.stringify(report))
    }
  }
}else console.log(JSON.stringify(contrast(+hour,+person),null,2))
