// The command-line experiment and the live 3D copy share the same starting rules.
import { create } from './world.js'
import { defaultSetup } from './scenarios.js'

export const annualVariants = ['control','wolves','mobility','combined']
export const annualSeeds = [6648,731]

export function annualIsland(seed, variant) {
  if (!annualVariants.includes(variant) || !Number.isInteger(seed))
    throw Error('Invalid annual island')
  return create(seed,12,{
    setup:defaultSetup(), avoidCamps:true, magic:false, cooperation:true, exchange:true,
    alliances:true, climate:true, demography:true, nutrition:true, specialize:true,
    households:'generations', innovation:true, trace:true, audit:true,
    yearDays:365,cycle:'full',connections:'wildlands',adaptation:'regional',
    persistence:variant==='control' ? false : variant,
  })
}
