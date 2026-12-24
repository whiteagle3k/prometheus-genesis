// The command-line experiment and the live 3D copy share the same starting rules.
import { create } from './world.js'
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

export function annualIsland(seed, variant, {nightRest=false,deepRest=false,riverCare=false,openCulture=false,adaptiveCulture=false,community=false,socialBands=false}={}) {
  const seasonal = seasonalVariants.includes(variant)
  const study = seasonal || studyVariants.includes(variant)
  if ((!study && !annualVariants.includes(variant)) || !Number.isInteger(seed))
    throw Error('Invalid annual island')
  return create(seed,12,{
    openCulture, adaptiveCulture, community, socialBands, setup:defaultSetup(), avoidCamps:true, magic:false, cooperation:true, exchange:true,
    alliances:true, climate:true, demography:true, nutrition:true, specialize:true,
    households:'generations', innovation:true, trace:true, audit:true,
    yearDays:365,cycle:'full',connections:'wildlands',adaptation:'regional',
    persistence:study ? 'combined' : variant==='control' ? false : variant,
    frontier:seasonal ? 'closed' : study ? variant : false,
    foraging:seasonal ? variant : false, nightRest, deepRest, riverCare,
  })
}
