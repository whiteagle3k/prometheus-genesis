import {provisionFromStart} from './routeStudy.js'
import {connectCamps} from './campNetwork.js'
import {riverAccess} from './riverAccess.js'
// Named historical experiments keep their original starting rules.
import { allLimitArms, configureLimits } from './bottlenecks.js'
import { livingState } from './living.js'
import { create } from './world.js'
import { suggest } from './placement.js'
import { defaultSetup } from './scenarios.js'
import { seasonalVariants } from './gathering.js'
export { seasonalVariants }
export { resilienceVariants } from './gathering.js'

export const hourlyVariants = {hourly:'resilient',hourlyCold:'resilientCold'}
export const riverVariants = {river:'resilient',riverCold:'resilientCold'}
export const annualVariants = ['control','wolves','mobility','combined']
export const annualSeeds = [6648,731]
export const studyVariants = ['closed','open','noMice']
export const studySeeds = [6648,731,2089,3701,4943,5869,7949,8563,9437,10949,12011,13883]

// Modern land and river masks only. These are bounded mainland windows.
export const mainlandRegions={
  6648:{lat:48.15,lon:16.3,km:70},
  731:{lat:48.89,lon:2.4,km:70},
  2089:{lat:49.9,lon:8.35,km:70},
}

// Watch uses the full island model with minerals and reactions to passing people.
// It accepts any unsigned seed and never reads the research census.
export const mammothScene={seed:12,at:33}
export function watchWorld(seed, cold=false, agency=true, shoreFishing=agency, riverRecovery=shoreFishing, access=riverRecovery, network=false, layout='rivers') {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw Error('Invalid Watch seed')
  const world = rangeWorld(seed, 'AD', true, cold, agency, layout)
  if(!shoreFishing)delete world.shoreFishing
  if(world.shoreFishing && riverRecovery)world.riverRecovery=true
  if(world.riverRecovery && access)world.riverAccess=riverAccess()
  configureLimits(world, 'AJ')
  if(network)connectCamps(world)
  return world
}

// Only new Watch runs use the new start. Preserve the mammoth lesson's
// original encounter and all explicitly configured research arms.
export function freshWatch(seed,mammothLesson=false){
  if(mammothLesson)return watchWorld(seed,true)
  const world=provisionFromStart(watchWorld(seed,false,true,true,true,true,true))
  world.logisticsStudy.birthsInTransit=true
  return world
}

function rangeWorld(seed, arm, watch = false, cold=false, agency=watch, layout='rivers') {
  const w=annualIsland(seed,cold?'resilientCold':'resilient',{layout,nightRest:true,deepRest:true,riverCare:true,
    openCulture:true,adaptiveCulture:true,community:true,socialBands:'reports',watch,agency,range:arm==='A'?false:arm})
  if (!watch) w.living=livingState(seed)
  return w
}

export function rangeTrial(seed,arm) {
  if(allLimitArms.includes(arm)){
    const w=rangeTrial(seed,'AD')
    configureLimits(w,arm)
    return w
  }
  if(!studySeeds.includes(seed) || !['A','B','R','C','D','E','F','Q','S','H','T','W','L','P','J','K','V','X','Y','Z','AA','AB','AC','AD'].includes(arm))
    throw Error('Invalid food access study')
  return rangeWorld(seed,arm)
}

// Rotate the same three continental masks across the twelve paired seeds.
export function mainlandWatch(seed){
  const i=studySeeds.indexOf(seed)
  if(i<0)throw Error('Missing mainland replicate')
  const terrain=mainlandRegions[studySeeds[i%3]]
  const w=annualIsland(seed,'resilient',{nightRest:true,deepRest:true,riverCare:true,
    openCulture:true,adaptiveCulture:true,community:true,socialBands:'reports',
    watch:true,agency:true,range:'AD',terrain})
  w.riverRecovery=true
  w.riverAccess=riverAccess()
  configureLimits(w,'AJ')
  connectCamps(w)
  return w
}

export function annualIsland(seed, variant, {terrain,layout,nightRest=false,deepRest=false,riverCare=false,openCulture=false,adaptiveCulture=false,community=false,socialBands=false,range=false,watch=false,agency=watch}={}) {
  const seasonal = seasonalVariants.includes(variant)
  const study = seasonal || studyVariants.includes(variant)
  if ((!study && !annualVariants.includes(variant)) || !Number.isInteger(seed))
    throw Error('Invalid annual island')
  const setup=defaultSetup()
  if(layout)setup.geo=layout
  if(terrain){
    Object.assign(setup,{geo:'earth',region:{...terrain}})
    setup.sites=suggest(setup,[],()=>0,true)
  }else if(range==='C'){
    const region=mainlandRegions[seed]
    if(!region)throw Error('Missing mainland window')
    Object.assign(setup,{geo:'earth',region})
    setup.sites=suggest(setup)
  }
  return create(seed,12,{
    openCulture, adaptiveCulture, community, socialBands, setup, range, avoidCamps:true, cooperation:true, exchange:true,
    agency, riverside:watch, timedFishing:watch, shoreFishing:watch && agency, handSpears:watch,
    metricWalking:watch, metricWildlife:watch, wildlifeResponse:watch, living:watch, magic:watch, crystalCulture:watch,
    alliances:true, climate:true, demography:true, nutrition:true, specialize:true,
    households:'generations', innovation:true, trace:true, audit:true,
    yearDays:365,cycle:'full',connections:'wildlands',adaptation:'regional',
    persistence:study ? 'combined' : variant==='control' ? false : variant,
    frontier:seasonal ? 'closed' : study ? variant : false,
    foraging:seasonal ? variant : false, nightRest, deepRest, riverCare,
  })
}
