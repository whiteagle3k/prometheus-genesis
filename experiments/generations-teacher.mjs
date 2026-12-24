import assert from 'node:assert/strict'
import { appendFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { decisionsFor } from '../src/living.js'
import { studySeeds } from '../src/annualPersistence.js'
import { cohort, horizon } from './generations.mjs'
import { preview, question } from './living-round.mjs'
import { infer } from './decision-batch.mjs'

const schedule=Array.from({length:73},(_,i)=>i*5)
for(let start=365;start<horizon;start+=365)
  for(const d of [0,92,184,275]) schedule.push(start+d)

// In addition to scheduled pooled panels, ask about the first unexpected
// dangerous encounter in each island-year. The worker pauses at the actual
// choice, so no hypothesis about future sightings is needed. Only the
// coordinator owns the provider credentials and writes request receipts.
function encounterAdvisor(seed,start){
  let lastYear=-1
  return (row,hour)=>{
    const year=Math.floor((hour-start-1)/8760)
    if(year===lastYear)return
    lastYear=year
    const buffer=new SharedArrayBuffer(16)
    const control=new Int32Array(buffer,0,2)
    parentPort.postMessage({field:true,seed,hour,buffer,input:question(row)})
    Atomics.wait(control,0,0)
    if(control[1]<0)return
    return {signature:row.signature,pick:row.options[control[1]],confidence:new Float64Array(buffer,8)[0]}
  }
}
async function run({root,seed,arm}){
  const sim=cohort(root,arm,seed),w=sim.w
  const unscheduled=arm==='E'?{scout:encounterAdvisor(seed,w.time)}:{}
  decisionsFor(w,unscheduled)
  for(const day of schedule) {
    sim.advance(day)
    if(sim.finished)break
    const rows=preview(w,24)
    const reply=new Promise(resolve=>parentPort.once('message',resolve))
    parentPort.postMessage({day,questions:rows.map(question)})
    const answers=await reply
    assert.equal(rows.length,answers.length)
    const history={}
    let eligible=0
    for(const [i,row] of rows.entries()){
      const a=answers[i]
      if(!a || !row.options.includes(a.pick) || !Number.isFinite(a.confidence) ||
          a.confidence<.65 || a.confidence>1)continue
      eligible++
      const hour=history[row.at]??={}
      hour[row.id]={...a,signature:row.signature}
    }
    const before=w.living.teacher
    decisionsFor(w,{history})
    sim.advance(day+1)
    decisionsFor(w,unscheduled)
    const row={seed,day,queries:rows.length,eligible,applied:w.living.teacher-before}
    appendFileSync(join(root,'advice-'+seed+'.ndjson'),JSON.stringify(row)+'\n')
  }
  sim.advance(horizon)
  parentPort.postMessage({done:true})
  parentPort.close()
}
async function main(){
  const [root,mode,arm='C']=process.argv.slice(2)
  assert.ok(['C','E'].includes(arm))
  assert.ok(root && ['--live','--replay'].includes(mode))
  mkdirSync(join(root,'queries'),{recursive:true})
  const field=join(root,'field')
  if(arm==='E')mkdirSync(join(field,'queries'),{recursive:true})
  const workers=studySeeds.map(seed=>new Worker(new URL(import.meta.url),{workerData:{root,seed,arm},env:{}}))
  const exits=workers.map(worker=>new Promise((resolve,reject)=>{
    worker.on('error',reject)
    worker.once('exit',code=>code ? reject(Error('Worker exit '+code)) : resolve())
  }))
  function respond(m){
    const control=new Int32Array(m.buffer,0,2)
    control[1]=-1
    try {
      const [answer]=infer(field,m.seed+'h'+m.hour,[m.input],mode==='--live')
      if(answer){
        control[1]=m.input.options.indexOf(answer.pick)
        new Float64Array(m.buffer,8)[0]=answer.confidence
      }
    }finally{
      Atomics.store(control,0,1)
      Atomics.notify(control,0)
    }
  }
  const receive=worker=>new Promise((resolve,reject)=>{
    function message(m){
      if(m.field){
        try{respond(m)}catch(e){reject(e)}
        return
      }
      worker.off('message',message)
      resolve(m)
    }
    worker.on('message',message)
  })
  let active=workers, next=active.map(receive), failures=0
  for(const day of schedule){
    const messages=await Promise.all(next)
    active=active.filter((worker,i)=>!messages[i].done)
    if(!active.length)break
    const groups=messages.filter(m=>!m.done)
    assert.ok(groups.every(g=>g.day===day))
    const input=groups.flatMap(g=>g.questions)
    const answers=infer(root,day,input,mode==='--live')
    failures=input.length&&!answers.some(Boolean) ? failures+1 : 0
    assert.ok(failures<3,'Repeated provider failure')
    next=active.map(receive)
    let offset=0
    groups.forEach((g,i)=>{
      const end=offset+g.questions.length
      active[i].postMessage(answers.slice(offset,end))
      offset=end
    })
  }
  await Promise.all(exits)
}
if(isMainThread)await main()
else await run(workerData)
