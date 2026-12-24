// Matched hourly cohorts. A is the previous open-culture model, B adds
// adaptive culture, C adds real decision advice. All three are closed.
import { annualIsland, studySeeds } from '../src/annualPersistence.js'
import { tick } from '../src/world.js'
import { livingState, decisionsFor } from '../src/living.js'
import { observer } from './community-observer.mjs'
import { energyBalance } from '../src/nutrition.js'
import { checksum } from './living-census.mjs'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

export const horizon=200*365
export function cohort(root,arm,seed){
  assert.ok(['A','B','C','D','E'].includes(arm) && studySeeds.includes(seed))
  const w=annualIsland(seed,'resilient',{nightRest:true,deepRest:true,riverCare:true,openCulture:true,
    adaptiveCulture:arm!=='A',community:arm==='D'||arm==='E'})
  w.living=livingState(seed)
  mkdirSync(root,{recursive:true})
  const base=join(root,arm+'-'+seed)
  const measure=observer(w)
  const start=w.time
  let hours=0, extinct=null
  function save(year) {
    const people=w.people.filter(p=>!p.died)
    const camps=new Set(people.map(p=>p.tribe))
    const lab=w.innovation, signals=w.openCulture
    const known=new Set(people.flatMap(p=>Object.keys(p.know??{})))
    const designs=Object.values(lab.designs)
    const forms=new Map()
    for(const p of people) for(const [key,v] of Object.entries(p.words)){
      const term=key+'|'+v.form
      forms.set(term,(forms.get(term)??0)+1)
    }
    const shared=[...forms].filter(([,n])=>n>=3)
    const causes={}
    for(const p of w.people) if(p.died) causes[p.reason]=(causes[p.reason]??0)+1
    assert.equal(w.people.length,72+w.counts.births)
    assert.equal(people.length,72+w.counts.births-w.counts.deaths)
    assert.equal(energyBalance(w),0)
    assert.equal(lab.attempts,lab.failures+lab.discoveries)
    const materials=w.tribes.reduce((sum,c)=>sum+Object.values(c.materials??{}).reduce((a,b)=>a+b,0),0)
    const detail=w.adaptiveCulture && {...w.adaptiveCulture,materials,
      reverse:people.filter(p=>p.order<0).length,
      forward:people.filter(p=>p.order>0).length,
      mixedKnown:[...known].filter(k=>/-(stone|hide|bone)(-|$)/.test(k)).length,
      survivingTaught:[...known].filter(k=>!people.some(p=>p.know?.[k]?.teacher===null)).length}
    const row={arm,seed,year,...measure.report(),elapsed:w.time-start,extinct,people:people.length,camps:camps.size,hours,
      children:people.filter(p=>w.time-p.born<15*8760).length,
      generation:Math.max(...w.people.map(p=>p.generation)),...w.counts,hunger:causes.Hunger??0,
      attempts:lab.attempts,failed:lab.failures,invented:designs.length,derived:designs.filter(d=>d.needs.length).length,
      retained:known.size,active:new Set(people.flatMap(p=>Object.values(p.tools??{}).map(t=>t.id))).size,
      used:designs.filter(d=>lab.stats[d.id].uses).length,lessons:lab.lessons,between:lab.crossings,
      utterances:signals.utterances,understood:signals.understood,shared:shared.length,
      phrases:shared.filter(([k])=>k.includes(' + ')).length,
      teach:w.living.teacher,learned:w.living.learned,local:w.living.local,
      climate:w.climate.seed,causes,adaptive:detail??null,
      hash:year===0||year===1||year%25===0||extinct ? checksum(w) : null}
    writeFileSync(base+'.ndjson',JSON.stringify(row)+'\n',{flag:year?'a':'wx'})
    if(year===200||extinct) writeFileSync(base+'.end',JSON.stringify({
      seed,arm,year,record:w.living.record,student:w.living.student,designs:lab.designs,
      first:lab.first,stats:lab.stats,hash:row.hash
    }),{flag:'wx'})
  }
  save(0)
  return {w,get finished(){return !!extinct||w.time-start===horizon*24},
    advance(day){
      while(!extinct && w.time<start+day*24) {
        tick(w)
        const alive=w.people.length-w.counts.deaths
        hours+=alive
        const elapsed=w.time-start
        if(elapsed%168===0)measure.weekly()
        if(!alive) extinct=elapsed
        if(extinct || elapsed%8760===0)save(Math.ceil(elapsed/8760))
      }
    }}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [root,arm,id,tape]=process.argv.slice(2)
  assert.ok(!['C','E'].includes(arm)||tape)
  const sim=cohort(root,arm,+id)
  if(arm==='C'||arm==='E'){
    const saved=JSON.parse(readFileSync(tape))
    assert.equal(saved.seed,+id)
    decisionsFor(sim.w,{history:saved.record})
    sim.advance(horizon)
    assert.equal(checksum(sim.w),saved.hash)
  }else sim.advance(horizon)
}
