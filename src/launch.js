import {create} from './world.js'
import {Timeline} from './timeline.js'
export const householdPresets = {
  local: 'Nursing and camp visits',
  open: 'Camp visits and outside arrivals',
  family: 'Camp visits and shared travel food',
  packed: 'Camp visits and packed child meals',
  protected: 'Child meals and foster care',
  shared: 'Shared childcare',
  generations: 'Three generations',
  nuclear: 'Parents and children',
}
export const newWorld = (seed, preset, setup = null, magic = false, nightRest = false, living = false, openCulture = living) => {
  const households = Object.hasOwn(householdPresets, preset) && preset
  const connections = households ? 'wildlands' : ['wildlands','herds','spatial','linked','valley'].includes(preset) ? preset : false
  // The field guide follows a recorded sequence of speakers and inventions.
  // Recreate its original rules so every step still arises in the simulation.
  const kind = connections ? 'regional' : preset === 'discoveries' ? 'combined' : preset
  return Timeline.fresh(
    create(seed, 12, {
      living,
      openCulture,
      adaptiveCulture:openCulture,
      community:openCulture,
      socialBands:openCulture?'reports':false,
      riverside: openCulture,
      agency: openCulture,
      handSpears: openCulture,
      shoreFishing: openCulture,
      riverRecovery: openCulture,
      riverAccess: openCulture,
      timedFishing: openCulture && ['calories','calibrated','annual','regional'].includes(kind),
      metricWalking: openCulture,
      metricWildlife: openCulture || preset==='annual',
      avoidCamps: true,
      nightRest,
      deepRest: nightRest,
      riverCare: nightRest,
      fieldcraft: ['combined', 'calibrated', 'calories', 'wildlife', 'forager', 'packs'].includes(preset),
      audit: true,
      connections,
      households,
      magic,
      cooperation: true,
      exchange: true,
      alliances: ['calories','calibrated','annual','regional'].includes(kind),
      crystalCulture: magic,
      setup,
      field: kind === 'trial',
      trace: true,
      cycle: ['annual','regional'].includes(kind) && 'full',
      adaptation: kind==='regional' && 'regional',
      calibration: ['annual','calibrated','regional'].includes(kind) && 'combined',
      nutrition: ['calories','calibrated','annual','regional'].includes(kind),
      foodWeb: ['wildlife', 'calories', 'calibrated','annual','regional'].includes(kind) && 'seasonal',
      packs: kind === 'packs',
      demography: ['forager', 'combined', 'packs', 'wildlife', 'calories', 'calibrated','annual','regional'].includes(kind),
      specialize: ['forager', 'combined', 'packs', 'wildlife', 'calories', 'calibrated','annual','regional'].includes(kind),
      innovation: ['combined', 'wildlife', 'calories', 'calibrated','annual','regional'].includes(kind),
      climate: ['trial', 'control', 'forager', 'combined', 'packs', 'wildlife', 'calories', 'calibrated','annual','regional'].includes(kind),
    }),
  )
}
