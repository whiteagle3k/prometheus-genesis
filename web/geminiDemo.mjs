import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { annualIsland } from '../src/annualPersistence.js'
import { livingState, decisionsFor } from '../src/living.js'
import { Timeline } from '../src/timeline.js'
import { tick } from '../src/world.js'

// Only rebuild the designated synthetic island. Never publish a player save.
// A recorded demo cannot dispatch questions or spend the operator's budget.
export function demoIsland(seed) {
  const w=annualIsland(seed,'resilient',{nightRest:true,deepRest:true,riverCare:true})
  w.living=livingState(seed)
  return w
}

export function reconstruct({model,seed,record}) {
  if(model!=='gemini-decision-2'||seed!==731||!record) return null
  const w=demoIsland(seed), timeline=Timeline.fresh(w)
  decisionsFor(w,{history:record})
  let first, changed, applied=0
  for(let i=0;i<48;i++) {
    tick(w)
    for(const [key,entry] of Object.entries(w.living.record[w.time]??{})) {
      if(!key.startsWith('p')) continue
      const id=Number(key.slice(1))
      const choice=w.people[id].deliberations[0]
      if(choice.at!==w.time||choice.source!=='teacher') return null
      first??={id,at:w.time}
      // The first option in the signature was the local choice.
      if(JSON.parse(entry.signature)[1]!==entry.pick) {
        changed??={id,at:w.time}
        applied++
      }
    }
  }
  if(!first || JSON.stringify(record)!==JSON.stringify(w.living.record)) return null
  const snapshot=timeline.snapshot()
  snapshot.playback={decision:changed??first}
  return {snapshot,decisions:w.living.teacher,learned:w.living.learned,overrides:applied}
}

// The operator publishes via atomic rename. Reconstruct once per file,
// including a failed reconstruction, and hide incompatible demos.
export function demoReader(dir) {
  const path=dir && join(dir,'gemini-demo-v1.json')
  let stamp, result
  return ()=>{
    if(!path) return null
    const info=statSync(path,{throwIfNoEntry:false})
    if(!info?.isFile()||info.size>256*1024) return null
    const version=info.ino+'-'+info.mtimeMs
    if(stamp!==version) {
      stamp=version
      try { result=reconstruct(JSON.parse(readFileSync(path,'utf8'))) }
      catch { result=null }
    }
    return result
  }
}
