import { execFile } from 'node:child_process'
import { mkdirSync, writeFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { decisionsFor } from '../src/living.js'
import { hydrate } from '../src/resources.js'
import { tick } from '../src/world.js'

// The model sees only the compressed observations for the legal
// alternatives. The response cannot supply a new action or a new target.
export function planBatches(world) {
  const draft=hydrate(structuredClone(world))
  const rows=[]
  decisionsFor(draft,{collect:row=>rows.push(row)})
  tick(draft)
  // Scarce request slots go to risky encounters before routine choices.
  rows.sort((a,b)=>Number(b.role==='scout')-Number(a.role==='scout'))
  const batches=[]
  for(let i=0;i<rows.length;i+=16) batches.push(rows.slice(i,i+16))
  return batches
}

export function acceptBatch(batch,response) {
  if(!Array.isArray(response) || response.length!==batch.length) return {}
  const answers={}
  for(const [i,row] of batch.entries()) {
    const answer=response[i]
    if(!answer || !row.options.includes(answer.pick) || !Number.isFinite(answer.confidence) ||
       answer.confidence<0 || answer.confidence>1) return {}
    answers[row.id]={pick:answer.pick,confidence:answer.confidence,signature:row.signature}
  }
  return answers
}

// Dry-run one hour without the teacher. Recompute on the original world,
// matching each answer against the actual options and observations after
// earlier residents have acted. No HTTP inside tick, rewind or forecasting.
export async function guidedTick(world,teacher) {
  if(!world.living || !teacher?.remaining) return tick(world)
  // Keep the last reserved slots for a real encounter in this season.
  // Avoid cloning the world while nobody is out scouting.
  if(teacher.fieldOnly && !world.people.some(p=>!p.died && !p.load &&
      (p.trek || p.action==='explore' || p.action==='hunt')))return tick(world)
  const answers={}
  for(const batch of planBatches(world)) {
    if(!teacher.remaining || (teacher.fieldOnly && batch[0].role!=='scout')) break
    const input=batch.map(({role,facts,options})=>({role,facts,options}))
    try {
      const results=await teacher.ask(input,world.time+1)
      Object.assign(answers,acceptBatch(batch,results))
    } catch { break }
  }
  decisionsFor(world,{answers})
  try { tick(world) } finally { decisionsFor(world,{}) }
}

const script=fileURLToPath(new URL('../tools/decision_bridge.py',import.meta.url))
function askBridge(env,rows) {
  return new Promise(resolve=>{
    const child=execFile(env.EVOSIM_DECISION_PYTHON,['-B',script],{
      timeout:4000,killSignal:'SIGKILL',maxBuffer:65536,
      env:{PYTHONPATH:env.EVOSIM_PROMETHEUS,EVOSIM_GEMINI_KEY:env.EVOSIM_GEMINI_KEY,
        EVOSIM_DECISION_PROXY:env.EVOSIM_DECISION_PROXY}
    },(error,stdout)=>{
      try {
        const response=error ? null : JSON.parse(stdout)
        // The CLI reports only usage, never credentials, inputs or provider errors.
        if(env.EVOSIM_DECISION_USAGE==='1') console.log(JSON.stringify({
          questions:rows.length, answered:response?.answers?.length??0,
          tokens:response?.metrics?.input_tokens, ms:response?.metrics?.elapsed_ms,
        }))
        resolve(response?.answers??null)
      } catch { resolve(null) }
    })
    child.stdin.on('error',()=>{})
    child.stdin.end(JSON.stringify(rows))
  })
}

// No public endpoint, guest token, browser key or client-controlled budget.
// Each approved world has a durable maximum number of attempts across restarts.
// Reserve before dispatch, including on timeouts. Never replay a batch after
// a crashed season. Only one scheduler owns the state directory.
export function teacherFor(id,config,env=process.env,call=askBridge) {
  const limit=Number(env.EVOSIM_DECISION_LIMIT)
  if(!config.living || config.mode!=='solo' || id!==env.EVOSIM_DECISION_GAME ||
      !/^[a-f0-9-]{36}$/.test(id) || !Number.isInteger(limit) || limit<1 || limit>128 ||
      !env.EVOSIM_DECISION_PYTHON || !env.EVOSIM_PROMETHEUS || !env.EVOSIM_DATA ||
      !env.EVOSIM_GEMINI_KEY) return null
  const path=join(env.EVOSIM_DATA,'decisions',id)
  try {
    mkdirSync(path,{recursive:true,mode:0o700})
    const used=new Set(readdirSync(path))
    // Bound the wall time added to one season, even if the provider stalls.
    let remaining=Math.min(8,limit-used.size)
    let reserved=config.community ? Math.min(2,Math.floor(remaining/3)) : 0
    const turns=new Map()
    return {
      get remaining(){return remaining>0},
      get fieldOnly(){return reserved>0 && remaining<=reserved},
      async ask(rows,hour) {
        if(remaining<=0) return null
        const base=String(hour)
        const index=turns.get(base)??0
        turns.set(base,index+1)
        const key=base+'-'+index
        if(used.has(key)) return null
        remaining--
        if(reserved && rows.some(r=>r.role==='scout'))reserved--
        try {
          writeFileSync(join(path,key),'',{flag:'wx',mode:0o600})
          used.add(key)
          const response=await call(env,rows)
          if(!response) remaining=0
          return response
        } catch { remaining=0; return null }
      }
    }
  } catch { return null }
}
