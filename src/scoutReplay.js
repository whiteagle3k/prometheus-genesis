import cases from './scoutRecords.json' with { type: 'json' }
import { annualIsland } from './annualPersistence.js'
import { decisionsFor, livingState } from './living.js'
import { Timeline } from './timeline.js'

// Two first-day excerpts from the 200-year E cohort. No credentials or
// network access. The optional contrast withholds one specific answer.
// All remaining answers are still subject to the normal signature check.
export function scoutReplay(seed,withhold=false){
  if(![3701,5869].includes(seed))return null
  const [id,at]=seed===3701?[24,20]:[62,13]
  const history=structuredClone(cases[seed])
  if(withhold)delete history[at]['s'+id]
  const w=annualIsland(seed,'resilient',{nightRest:true,deepRest:true,riverCare:true,
    openCulture:true,adaptiveCulture:true,community:true})
  w.living=livingState(seed)
  const timeline=Timeline.fresh(w)
  decisionsFor(w,{history})
  while(w.time<32)timeline.advance()
  decisionsFor(w,{})
  if(!withhold && JSON.stringify(w.living.record)!==JSON.stringify(history))
    throw Error('Encounter recording no longer matches the simulated decisions')
  return {timeline,id,at}
}
