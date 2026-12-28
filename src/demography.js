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

// Opt-in, 365-day family calendar shared by the hourly and block engines.
// Kaplan et al. (2000), table 1. Conditional spacing after a surviving
// infant, not a population-wide target. Keep the existing 1.7 y recovery.
export const recoveryDays=Math.round(1.7*365)
export const gestationDays=Math.round(.75*365)
const waitingDays=41.3/12*365-recoveryDays-gestationDays

export function familyCalendar(w){
  if(w.yearDays!==365 || w.familyCalendar)throw Error('Expected fresh annual handoff')
  const last=new Map()
  function note(id,when){
    if(id!=null && when>(last.get(id)??-Infinity))last.set(id,when)
  }
  if(w.lineage)for(const [,born,[m]] of w.lineage)note(m,born)
  else for(const p of w.people)note(p.parents[0],p.born)
  for(const p of w.people)if(p.sex && last.has(p.id))p.nextChild=last.get(p.id)+recoveryDays*DAY
  w.familyCalendar=true
}

export function conceptionChance(age,hunger,hp,daysInStore,days=1){
  if(age<18 || age>=45 || hp<75 || hunger>55 || daysInStore<.75 || days<=0)return 0
  const ageFactor=age<35?1:age<40?.4:.15
  const supply=Math.min(1,daysInStore/1.6)
  return -Math.expm1(-days*ageFactor*supply/waitingDays)
}
