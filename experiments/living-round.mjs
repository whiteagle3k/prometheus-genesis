import { decisionsFor } from '../src/living.js'
import { hydrate } from '../src/resources.js'
import { tick } from '../src/world.js'

export function preview(world,hours){
  const draft=hydrate(structuredClone(world))
  const rows=[]
  decisionsFor(draft,{collect:row=>rows.push({...row,at:draft.time})})
  for(let i=0;i<hours;i++) tick(draft)
  return rows
}

export const question=({role,options,facts})=>({role,options,facts})
