// Private paired experiment. The game and public worker have no route to this CLI.
import assert from 'node:assert/strict'
import { infer } from './decision-batch.mjs'
import { readFileSync, writeFileSync, mkdirSync, appendFileSync } from 'node:fs'
import { join } from 'node:path'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { census, seeds, checksum } from './living-census.mjs'
import { question, preview } from './living-round.mjs'
import { decisionsFor } from '../src/living.js'
import { tick } from '../src/world.js'

const days=Array.from({length:73},(_,n)=>n*5)
const years=20
const read=path=>JSON.parse(readFileSync(path,'utf8'))
const unique=(path,value)=>writeFileSync(path,JSON.stringify(value)+'\n',{flag:'wx'})
function runIsland({dir,seed,arm}) {
  const {w,step}=census(dir,seed,arm,years)
  const start=w.time
  const advance=day=>{
    while(w.time<start+day*24) {
      tick(w)
      step()
    }
  }
  const tape=join(dir,'tape-'+seed+'.json')
  if(arm==='C') {
    const {record,hash}=read(tape)
    decisionsFor(w,{history:record})
    advance(365)
    assert.equal(checksum(w),hash,'Training replay mismatch')
    // Exact same people, memories and stocks as B at one year. Suppress only
    // the learned frequency table from this point forward.
    w.living.student={}
    decisionsFor(w,{})
  } else {
    let index=0, rows
    function plan(){
      if(index===days.length) {
        advance(365)
        unique(tape,{record:w.living.record,hash:checksum(w)})
        parentPort.postMessage({done:true})
        parentPort.close()
        advance(365*years)
        return
      }
      const day=days[index]
      advance(day)
      rows=preview(w,24)
      parentPort.postMessage({day,questions:rows.map(question)})
    }
    parentPort.on('message',answers=>{
      assert.equal(answers.length,rows.length)
      const history={}
      let eligible=0
      for(const [i,row] of rows.entries()){
        const answer=answers[i]
        if(!answer||!row.options.includes(answer.pick)||!Number.isFinite(answer.confidence)||
           answer.confidence<.65||answer.confidence>1)continue
        eligible++
        const at=history[row.at]??={}
        at[row.id]={...answer,signature:row.signature}
      }
      const before=w.living.teacher
      decisionsFor(w,{history})
      advance(days[index]+1)
      decisionsFor(w,{})
      appendFileSync(join(dir,'uptake-'+seed+'.ndjson'),JSON.stringify({
        day:days[index],queries:rows.length,eligible,applied:w.living.teacher-before,
        learned:w.living.learned})+'\n')
      index++
      plan()
    })
    plan()
    return
  }
  advance(365*years)
}

async function main(){
  const [root,mode]=process.argv.slice(2)
  assert.ok(root&&['--live','--replay','--ablation'].includes(mode))
  const dir=join(root,'panel')
  mkdirSync(dir,{recursive:true})
  mkdirSync(join(root,'queries'),{recursive:true})
  const arm=mode==='--ablation'?'C':'B'
  const workers=seeds.map(seed=>new Worker(new URL(import.meta.url),{
    workerData:{dir,seed,arm},env:{}}))
  const finished=workers.map(worker=>new Promise((resolve,reject)=>{
    worker.on('error',reject)
    worker.once('exit',code=>code===0?resolve():reject(Error('Island stopped '+code)))
  }))
  const receive=()=>Promise.all(workers.map(worker=>new Promise(resolve=>worker.once('message',resolve))))
  if(arm==='B'){
    let next=receive(), failures=0
    for(const day of days){
      const groups=await next
      assert.ok(groups.every(g=>g.day===day))
      const q=groups.flatMap(g=>g.questions)
      const answers=infer(root,day,q,mode==='--live')
      failures=q.length&&!answers.some(Boolean)?failures+1:0
      assert.ok(failures<3,'Repeated provider failure')
      next=receive()
      let offset=0
      groups.forEach((g,i)=>{
        const end=offset+g.questions.length
        workers[i].postMessage(answers.slice(offset,end))
        offset=end
      })
    }
    assert.ok((await next).every(g=>g.done))
    console.log('Training complete on all islands')
  }
  await Promise.all(finished)
}
if(isMainThread)await main()
else runIsland(workerData)
