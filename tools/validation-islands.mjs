// Fixed before looking at outcomes. Python Random(20261227).sample(range(100000,10000000),12).
import {studySeeds,watchWorld} from '../src/annualPersistence.js'
export const validationSeeds=Object.freeze([2188455,1259667,9830544,6265766,2105769,3849434,
  4792646,6993225,4325433,1678175,4048754,5291797])
export function studySite(index,mainland,validation=process.env.EVOSIM_COHORT==='validation'){
  if(validation && mainland)throw Error('Validation islands cannot be mainland sites')
  const seed=(validation?validationSeeds:studySeeds)[index]
  const layout=validation?(index%2?'ridge':'inlets'):'rivers'
  return {seed,layout,island:(access,network)=>watchWorld(seed,false,true,true,true,access,network,layout)}
}
