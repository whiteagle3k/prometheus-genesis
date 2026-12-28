import {mammothScene} from '../src/annualPersistence.js'
// The server owns every mutable roster. Messages contain commands only.
// A worker processes one world at a time because island geometry is active
// module state. Reactivate it before switching between independent worlds.
import {parentPort} from 'node:worker_threads'
import {gzipSync,gunzipSync} from 'node:zlib'
import {study} from '../src/study.js'
import {Timeline} from '../src/timeline.js'
import {newWorld,householdPresets} from '../src/launch.js'
import {validateSetup} from '../src/scenarios.js'
import {freshWatch} from '../src/annualPersistence.js'
import {hydrate} from '../src/resources.js'
import {attachHistory,editHero} from '../src/heroes.js'
import {archive,archived} from '../src/chronicle.js'
import {decisionsFor} from '../src/living.js'
import {prepareAgents,hasBatch} from '../src/entities.js'
import {projectMotion} from '../src/observation.js'
import council from '../src/watch78.json' with {type:'json'}
import {participants} from './participants.mjs'

const worlds=new Map(),saves=new Map(),studies=new WeakMap()
const presets=new Set([...Object.keys(householdPresets),'wildlands','herds','spatial','linked','valley',
  'discoveries','annual','calibrated','combined','calories','wildlife','packs','forager','standard','regional','trial','control'])
let backend
const seedValid=n=>Number.isSafeInteger(n)&&n>=0&&n<=0xffffffff
function cosmetics(t,command){
    // Cosmetic edits are allowed only at the frontier. The server validates
    // names and applies them to the journal used for subsequent seeks.
    if(!t.reviewing){
      for(const [key,name] of Object.entries(command.camps??{}))
        if(/^\d+$/.test(key)&&typeof name==='string')t.rename(+key,name)
      for(const [key,edit] of Object.entries(command.heroes??{}))
        if(/^\d+$/.test(key)&&typeof edit?.star==='boolean'&&
           (edit.name===undefined||typeof edit.name==='string'))editHero(t,+key,edit.star,edit.name)
    }
}

// A movement packet can be in flight when the observer pauses. A save
// or comparison uses the visible hour without moving the live cursor.
async function atHour(t,hour){
  if(t.current.time===hour)return t
  if(hour<t.start||hour>t.latest.time)throw Error('Invalid hour')
  const copy=attachHistory(Timeline.restore(t.snapshot()))
  copy.seek(hour)
  while(!copy.rebuild(15))await new Promise(r=>setImmediate(r))
  return copy
}
export async function execute(id,command){
  if(command.op==='dispose'){
    worlds.delete(id)
    saves.delete(id)
    if(!worlds.size){await backend?.close();backend=undefined}
    return
  }
  let t=worlds.get(id)
  if(command.op==='open'){
    const {seed,cold,settings}=command
    if(!seedValid(seed))throw Error('Invalid seed')
    if(settings){
      if(!presets.has(settings.preset))throw Error('Invalid preset')
      const setup=validateSetup(settings.setup)
      t=newWorld(seed,settings.preset,setup,settings.magic===true,true,settings.living!==false,true)
    }else{
      t=Timeline.fresh(freshWatch(seed,cold===true))
      if(!cold && seed===council.seed)decisionsFor(t.current,{history:council.record})
    }
    attachHistory(t)
    worlds.set(id,t)
    archive(t)
  }else if(!t)throw Error('Invalid session')
  hydrate(t.current)
  if(backend===undefined)backend=participants()
  if(command.op==='store'){
    const source=await atHour(t,command.from)
    cosmetics(source,command)
    if(!saves.has(id))saves.set(id,new Map())
    saves.get(id).set(command.slot,gzipSync(JSON.stringify({
      copy:source.snapshot(true),events:archived(t,command.from)
    }),{level:1}))
    return {saved:true}
  }
  const replacing=command.op==='restore'||command.op==='restart'
  if(replacing){
    if(command.seed!==undefined&&!seedValid(command.seed))throw Error('Invalid seed')
    let events=[]
    if(command.op==='restart'){
      t=t.restart(command.seed)
      if(t.current.origin===council.seed && !t.current.mammoths && t.current.living)
        decisionsFor(t.current,{history:council.record})
    }else{
      const data=JSON.parse(gunzipSync(saves.get(id).get(command.slot)))
      t=Timeline.restore(data.copy,command.seed)
      if(command.seed===undefined)events=data.events
    }
    attachHistory(t)
    worlds.set(id,t)
    archive(t,events)
  }
  if(command.op==='compare'){
    const source=await atHour(t,command.from)
    studies.set(t,study(source,command.choice,command.duration,command.count))
  }
  if(['compare','more','keep'].includes(command.op)){
    const batch=studies.get(t)
    if(!batch || batch.primary.start!==command.from)throw Error('Invalid comparison')
    if(command.op!=='keep'){
      const deadline=performance.now()+160
      while(!batch.done && performance.now()<deadline){
        const branches=batch.branchesForStep()
        for(const lane of branches)if(backend)await prepareAgents(lane.current,backend)
        batch.step(-1)
        for(const lane of branches)archive(lane)
      }
      return {experiment:{elapsed:batch.elapsed,completed:batch.pairs.length,
        record:batch.done?batch.record():undefined}}
    }
    if(!batch.done)throw Error('Incomplete comparison')
    studies.delete(t)
    t=batch.primary.branches[command.index]
    worlds.set(id,t)
  }else if(!replacing && command.op!=='open' && t.current.time!==command.from)throw Error('Invalid cursor')
  const prepare=async()=>{
    if(!t.reviewing && !hasBatch(t.current) && backend)await prepareAgents(t.current,backend)
  }
  const advance=async()=>{
    await prepare()
    t.advance()
    archive(t)
  }
  if(command.op==='open' && command.cold && !command.settings){
    while(t.latest.time<mammothScene.at)await advance()
  }else if(command.op==='move'){
    studies.delete(t)
    if(!Number.isSafeInteger(command.to)||command.to<t.start||command.to>Math.max(t.latest.time,t.current.time+24))
      throw Error('Invalid destination')
    cosmetics(t,command)
    if(command.to<=t.latest.time){
      t.seek(command.to)
      while(!t.rebuild(15))await new Promise(r=>setImmediate(r))
    }else{
      while(t.current.time<command.to)await advance()
    }
  }else if(!replacing && command.op!=='open' && command.op!=='keep')throw Error('Unknown command')
  await prepare()
  const clip=projectMotion(t.current)
  return {world:t.current,origin:t.origin,start:t.start,latest:t.latest.time,clip,
    runtime:backend?'Prometheus':'Local utility',events:archived(t,t.current.time)}
}

let tail=Promise.resolve()
parentPort?.on('message',({id,seq,command,stop})=>{
  tail=tail.then(async()=>{
    if(stop){
      await backend?.close()
      parentPort.close()
      return
    }
    try{
      const data=await execute(id,command)
      if(!data)return
      const packet=gzipSync(JSON.stringify({seq,...data}),{level:1})
      parentPort.postMessage({id,seq,packet})
    }catch(error){
      if(command.op!=='dispose')parentPort.postMessage({id,seq,error:error.name})
    }
  })
})
