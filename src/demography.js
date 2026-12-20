import { rand } from './island.js'
import { DAY, yearHours } from './species.js'

// Hadza Siler fit in Gurven & Kaplan (2007), table 2. A comparative
// scenario, never an estimate for a particular Pleistocene population.
export function cumulativeHazard(age) {
  return (
    (0.351 * -Math.expm1(-0.895 * age)) / 0.895 +
    0.011 * age +
    (6.7e-6 * Math.expm1(0.125 * age)) / 0.125
  )
}
// Avoid simply stacking an all-cause table on simulated deaths. Subtract
// a fixed reference allowance per person-year for explicit causes. Actual
// starvation, injury etc. can be higher or lower in any given run.
export function backgroundRisk(age, w) {
  const interval = DAY / yearHours(w)
  // Rounded from a 100-year pilot (seed 731). See docs/calibration.md.
  const explicit =
    age < 1 ? 0 : age < 5 ? 0.0014 : age < 15 ? 0.0007 : age < 45 ? 0.0063 : age < 65 ? 0.0088 : 0.011
  const exposure = cumulativeHazard(age + interval) - cumulativeHazard(age)
  return -Math.expm1(-Math.max(0, exposure - explicit * interval))
}
export function mortality(w, p) {
  if (!w.demography)
    return (
      Math.floor((w.time - p.born) / yearHours(w)) > 46 &&
      rand(w) < (Math.floor((w.time - p.born) / yearHours(w)) - 46) * 0.00023
    )
  const age = Math.max(0, (w.time - p.born - DAY) / yearHours(w))
  return rand(w.demography) < backgroundRisk(age, w)
}
