// Fixed before looking at outcomes. Python Random(20261227).sample(range(100000,10000000),12).
import {studySeeds,watchWorld} from '../src/annualPersistence.js'
export const validationSeeds=Object.freeze([2188455,1259667,9830544,6265766,2105769,3849434,
  4792646,6993225,4325433,1678175,4048754,5291797])
// Independent replication of the two prior layout strata. Python Random(20261229).sample(range(10000000,100000000),24).
export const holdoutSeeds=Object.freeze([98858007, 40285134, 58148132, 35065626, 98694465, 73539521, 35438343, 95338575, 85804276, 26370524, 14107656, 80347387, 75962003, 33896258, 86968009, 17225567, 20215850, 92058842, 59610731, 71868190, 34228433, 60661292, 66704716, 48084535])
export function studySite(index,mainland,validation=process.env.EVOSIM_COHORT==='validation'){
  if(process.env.EVOSIM_COHORT==='holdout'){
    const seed=holdoutSeeds[index]
    if(mainland || !seed)throw Error('Expected holdout island 0–23')
    const layout=index<12?'rivers':index%2?'ridge':'inlets'
    return {seed,layout,island:(access,network)=>watchWorld(seed,false,true,true,true,access,network,layout)}
  }
  if(validation && mainland)throw Error('Validation islands cannot be mainland sites')
  const seed=(validation?validationSeeds:studySeeds)[index]
  const layout=validation?(index%2?'ridge':'inlets'):'rivers'
  return {seed,layout,island:(access,network)=>watchWorld(seed,false,true,true,true,access,network,layout)}
}
