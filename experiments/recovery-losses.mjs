// Follow all first-year recovery obligations, including deaths and right censoring.
// Redirect stdout to docs/resilience-trials/recovery-year.csv. No changes to the world.
import { strict as assert } from 'node:assert'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { annualIsland, studySeeds } from '../src/annualPersistence.js'
import { tick } from '../src/world.js'
import { sleeping } from '../src/nightRest.js'

const arms=['resilient','resilientCold']
const baseHours=365*24
function audit(variant,seed,policy) {
  const w=annualIsland(seed,variant,{deepRest:true})
  if(policy==='unbounded')w.resilience.unboundedWake=true
  const events=[],open=new Map()
  const t0=w.time
  for(let hour=1;hour<=baseHours;hour++) {
    for(const [p,row] of open){
      if(sleeping(p)) {
        row.sleepHours++
        if(p.reason==='Resting on the trail')row.trailHours++
      } else {
        row.awakeHours++
        if(p.hunger>95)row.hungryHours++
        if(p.thirst>=90)row.thirstyHours++
        if(p.action==='hunt')row.huntHours++
      }
    }
    tick(w)
    assert.equal(w.time,t0+hour)
    for(const p of w.people){
      if(!p.recoveryLeft && !open.has(p))continue
      if(p.died && p.died<w.time)continue
      if(!open.has(p)) {
        assert.equal(p.recoveryLeft,12)
        const row={policy,variant,seed,id:p.id,age:Math.floor((w.time-p.born)/baseHours),start:hour,
          startHungry:Number(p.hunger>95),startThirsty:Number(p.thirst>=90),sleepHours:0,
          trailHours:0,awakeHours:0,hungryHours:0,thirstyHours:0,huntHours:0}
        open.set(p,row)
        events.push(row)
      }
      const row=open.get(p)
      assert.equal(row.sleepHours+p.recoveryLeft,12)
      if(!p.recoveryLeft || p.died || hour===baseHours) {
        row.end=hour
        row.outcome=!p.recoveryLeft?'finished':p.died?'died':'pending'
        row.cause=row.outcome==='died'?p.reason:''
        assert.ok(!/[\n,]/.test(row.cause))
        assert.equal(row.end-row.start,row.sleepHours+row.awakeHours)
        open.delete(p)
      }
    }
  }
  assert.equal(open.size,0)
  assert.equal(events.length,w.recoveryStats.due)
  assert.equal(events.filter(r=>r.outcome==='finished').length,w.recoveryStats.finished)
  assert.equal(events.filter(r=>r.outcome==='died').length,w.people.filter(p=>p.died && p.recoveryLeft>0).length)
  return events
}

if(process.argv[2]==='--one'){
  const variant=process.argv[3],seed=Number(process.argv[4]),policy=process.argv[5]
  assert.ok(arms.includes(variant) && studySeeds.includes(seed))
  console.log(JSON.stringify(audit(variant,seed,policy)))
} else {
  const policies=process.argv[2]?[process.argv[2]]:['unbounded','limited']
  assert.ok(policies.every(p=>['unbounded','limited'].includes(p)))
  const tasks=policies.flatMap(policy=>arms.flatMap(arm=>studySeeds.map(seed=>[arm,String(seed),policy])))
  const rows=[]
  let next=0
  const run=promisify(execFile)
  async function worker(){
    while(next<tasks.length) {
      const i=next++
      const {stdout}=await run(process.execPath,[fileURLToPath(import.meta.url),'--one',...tasks[i]])
      rows[i]=JSON.parse(stdout)
    }
  }
  await Promise.all(Array.from({length:6},worker))
  const records=rows.flat()
  const fields=Object.keys(records[0])
  console.log(fields.join(','))
  for(const row of records)console.log(fields.map(k=>row[k]).join(','))
}
