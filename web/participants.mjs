import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import {tmpdir} from 'node:os'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const checkout=fileURLToPath(new URL('../../../',import.meta.url))
const script=fileURLToPath(new URL('../entities/participant.py',import.meta.url))

// One local process per worker, one batch per hour. The process receives
// neither provider credentials nor player text. No effect on offline builds.
export function available(env=process.env){
  if(env.EVOSIM_ENTITIES==='portable')return false
  if(env.EVOSIM_ENTITIES && env.EVOSIM_ENTITIES!=='native')throw Error('Unknown entity runtime')
  const root=env.EVOSIM_PROMETHEUS||checkout
  const python=env.EVOSIM_DECISION_PYTHON||join(root,'.venv/bin/python')
  if(!existsSync(join(root,'core/entity/population.py'))||!existsSync(python)){
    if(env.EVOSIM_ENTITIES==='native'||env.EVOSIM_PROMETHEUS)throw Error('Prometheus runtime missing')
    return false
  }
  return true
}

export function participants(env=process.env){
  if(!available(env))return null
  const root=env.EVOSIM_PROMETHEUS||checkout
  const python=env.EVOSIM_DECISION_PYTHON||join(root,'.venv/bin/python')
  const cwd=mkdtempSync(join(tmpdir(),'evosim-lane-'))
  const proc=spawn(python,['-B','-u',script],{
    env:{TMPDIR:cwd,PYTHONPATH:root,PYTHONNOUSERSITE:'1',PYTHONUTF8:'1'},
    cwd,stdio:['pipe','pipe','ignore']
  })
  let pending,closed=false,lane
  const done=new Promise(resolve=>proc.once('close',()=>{
    rmSync(cwd,{recursive:true,force:true})
    resolve()
  }))
  const reader=createInterface({input:proc.stdout})
  function close(){
    if(closed)return done
    closed=true
    reader.close()
    proc.kill()
    pending?.reject(Error('Prometheus worker unavailable'))
    pending=null
    return done
  }
  proc.on('error',close)
  proc.on('exit',close)
  proc.stdin.on('error',close)
  reader.on('line',line=>{
    if(!pending)return close()
    const {resolve,reject}=pending
    pending=null
    try{resolve(JSON.parse(line))}catch(err){reject(err);close()}
  })
  return {
    close,
    decide(rows,signals=[],world,step=world?.time){
      if(closed || pending)throw Error('Worker not ready')
      return new Promise((resolve,reject)=>{
        const timeout=setTimeout(close,10000)
        pending={resolve:value=>{clearTimeout(timeout);resolve(value)},reject:err=>{clearTimeout(timeout);reject(err)}}
        const reset=world!==lane
        lane=world
        proc.stdin.write(JSON.stringify({rows,signals,reset,step})+'\n')
      })
    },
  }
}
