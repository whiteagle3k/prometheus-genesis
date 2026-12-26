// Biological first-person vision profiles (presentation only; never affects simulation).
// Combines approximate mammalian cone sensitivity (dichromatic S+M vs human trichromatic
// S+M+L), species-typical vertical FOV scaling for lateral vs forward-facing eyes,
// tapetum lucidum low-light gain, and visual acuity softness.

export const HUMAN_VISION = Object.freeze({
  label: 'Trichromatic',
  fov: 62,
  minFov: 48,
  maxFov: 78,
  dichromat: 0,
  blueGain: 0,
  nightBoost: 0,
  softness: 0,
  panorama: 0,
})

// Indexed by species kind in src/species.js (0..9).
export const ANIMAL_VISION = Object.freeze([
  // 0: Red deer — lateral eyes (~300° horiz), dichromatic (S+M), strong blue/crepuscular vision
  { label: 'Dichromatic · Wide', fov: 88, minFov: 68, maxFov: 106, dichromat: 1, blueGain: 0.22, nightBoost: 0.55, softness: 0.16, panorama: 0.45 },
  // 1: Wild boar — lateral eyes (~260°), dichromatic, softer acuity, moderate night vision
  { label: 'Dichromatic · Wide', fov: 80, minFov: 64, maxFov: 98, dichromat: 1, blueGain: 0.14, nightBoost: 0.35, softness: 0.34, panorama: 0.32 },
  // 2: Mountain hare — ultra-wide panoramic (~360°), dichromatic, strong twilight sensitivity
  { label: 'Dichromatic · Panoramic', fov: 98, minFov: 78, maxFov: 112, dichromat: 1, blueGain: 0.18, nightBoost: 0.5, softness: 0.22, panorama: 0.65 },
  // 3: European bison — lateral bovid eyes, dichromatic, softer distance acuity
  { label: 'Dichromatic · Wide', fov: 84, minFov: 66, maxFov: 102, dichromat: 1, blueGain: 0.15, nightBoost: 0.36, softness: 0.28, panorama: 0.38 },
  // 4: Alpine ibex — wide cliffside vision, dichromatic, sharp mountain acuity
  { label: 'Dichromatic · Wide', fov: 86, minFov: 68, maxFov: 104, dichromat: 1, blueGain: 0.2, nightBoost: 0.42, softness: 0.08, panorama: 0.42 },
  // 5: Moose — wide cervid vision, dichromatic, crepuscular boost
  { label: 'Dichromatic · Wide', fov: 86, minFov: 68, maxFov: 104, dichromat: 1, blueGain: 0.2, nightBoost: 0.48, softness: 0.2, panorama: 0.42 },
  // 6: Red fox — forward binocular predator eyes, dichromatic, strong nocturnal tapetum lucidum
  { label: 'Dichromatic · Night vision', fov: 70, minFov: 54, maxFov: 86, dichromat: 1, blueGain: 0.18, nightBoost: 0.72, softness: 0.1, panorama: 0.14 },
  // 7: Gray wolf — forward binocular pack predator, dichromatic, strong tapetum lucidum
  { label: 'Dichromatic · Night vision', fov: 68, minFov: 52, maxFov: 84, dichromat: 1, blueGain: 0.16, nightBoost: 0.68, softness: 0.12, panorama: 0.12 },
  // 8: Brown bear — forward-biased omnivore, dichromatic, moderate twilight gain
  { label: 'Dichromatic', fov: 66, minFov: 52, maxFov: 82, dichromat: 1, blueGain: 0.12, nightBoost: 0.42, softness: 0.18, panorama: 0.1 },
  // 9: Straight-tusked elephant — wide lateral eyes, dichromatic, softer distance acuity
  { label: 'Dichromatic · Wide', fov: 78, minFov: 62, maxFov: 96, dichromat: 1, blueGain: 0.14, nightBoost: 0.32, softness: 0.26, panorama: 0.28 },
])

export function visionProfile(subject) {
  if (!subject || subject.type !== 'animal') return HUMAN_VISION
  return ANIMAL_VISION[subject.kind] ?? HUMAN_VISION
}
