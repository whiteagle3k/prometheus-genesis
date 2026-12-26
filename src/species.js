// March starts the simulation year. Reproduction inputs are in ordinary months/days.
// See docs/ecology.md for sources and the distinction between biology and scenario settings.
export const DAY = 24,
  YEAR = 48 * DAY
// Read the calendar from each world (or the animal being restored).
// Historical checkpoints omit yearDays and always use the original clock.
export const yearHours = (w) => (w?.yearDays === 365 ? 365 * DAY : YEAR)
export const daysToHours = (days, w) => Math.round((days * yearHours(w)) / 365)
const monthStarts = [0, 31, 61, 92, 122, 153, 184, 214, 245, 275, 306, 337, 365]
const dayIndex = (t) => ((Math.floor(t / DAY) % 365) + 365) % 365
export function month(t, w) {
  if (!w?.yearDays) return ((((Math.floor((t * 12) / YEAR) + 2) % 12) + 12) % 12) + 1
  const day = dayIndex(t)
  return ((monthStarts.findIndex((start) => start > day) + 1) % 12) + 1
}
export const firstOfMonth = (w) =>
  w.yearDays ? monthStarts.includes(dayIndex(w.time)) : w.time % (YEAR / 12) === 0
export const seasonDays = (w) => (w.yearDays ? [92, 92, 91, 90][season(w)] : 12)
export const firstOfSeason = (w) =>
  w.yearDays ? [0, 92, 184, 275].includes(dayIndex(w.time)) : w.time % (YEAR / 4) === 0
// Preserve the cumulative chance of an event over an equal fraction of a year.
export const dailyChance = (w, p) =>
  w.yearDays ? -Math.expm1((Math.log1p(-Math.min(1, p)) * 48) / 365) : p
export const species = [
  // Name, first and last mating month, breeding age in months (F,M), gestation days,
  // typical litter range, year quota, nursing days, lifespan in years, founder count,
  // habitat density scale, yields, required party, risk, travel speed, body scale
  ['Red deer', 9, 10, 16, 24, 240, 262, 1, 1, 1, 150, 16, 22, 32, 14, 1, 0.12, 1.31, 1.14],
  ['Wild boar', 1, 12, 10, 6, 108, 120, 4, 7, 2, 70, 10, 16, 26, 12, 1, 0.43, 1.04, 1.02],
  ['Mountain hare', 1, 9, 12, 12, 47, 54, 1, 4, 2, 28, 8, 32, 60, 2, 1, 0.01, 1.6, 0.45],
  ['European bison', 8, 10, 36, 36, 254, 277, 1, 1, 1, 330, 21, 16, 24, 43, 3, 0.68, 0.9, 1.65],
  ['Alpine ibex', 11, 12, 24, 36, 147, 180, 1, 1, 1, 150, 15, 20, 30, 9, 1, 0.14, 1.33, 0.87],
  ['Moose', 9, 10, 20, 30, 231, 231, 1, 2, 1, 150, 16, 16, 24, 32, 2, 0.56, 1.13, 1.55],
  ['Red fox', 1, 2, 10, 10, 51, 53, 3, 7, 1, 63, 8, 10, 16, 0, 0, 0.03, 1.38, 0.67],
  ['Gray wolf', 1, 3, 24, 36, 60, 63, 4, 9, 1, 56, 13, 8, 14, 0, 0, 0.58, 1.52, 0.9],
  ['Brown bear', 5, 7, 60, 60, 180, 266, 2, 3, 1, 650, 26, 6, 10, 0, 0, 0.83, 0.94, 1.43],
  [
    'Straight-tusked elephant',
    1,
    12,
    132,
    240,
    670,
    670,
    1,
    1,
    1,
    730,
    60,
    10,
    16,
    130,
    5,
    0.95,
    0.72,
    2.52,
  ],
].map(
  (
    [
      name,
      from,
      to,
      female,
      male,
      minDays,
      maxDays,
      minYoung,
      maxYoung,
      quota,
      nurse,
      life,
      start,
      capacity,
      meat,
      party,
      risk,
      speed,
      scale,
    ],
    kind,
  ) => ({
    name,
    from,
    to,
    female,
    male,
    minDays,
    maxDays,
    minYoung,
    maxYoung,
    quota,
    nurse,
    life,
    // Expand the six prey populations with the island's dry land area.
    start: kind < 6 ? Math.round(start * 1.76) : start,
    capacity: kind < 6 ? Math.round(capacity * 1.76) : capacity,
    meat,
    party,
    risk,
    speed,
    scale,
  }),
)
// The two proboscideans occupy the same regional guild. They never
// interbreed. Demographic rates for both use the same elephant proxy.
export const mammoth = {...species[9],name:'Woolly mammoth',scale:2.24}
export const localSpecies = (w,k) => k===9 && w.mammoths ? mammoth : species[k]
export const beasts = species.map((s) => s.name)
export function season(w) {
  if (!w.yearDays) return Math.floor(w.time / (YEAR / 4)) % 4
  const d = dayIndex(w.time)
  return d < 92 ? 0 : d < 184 ? 1 : d < 275 ? 2 : 3
}
export const breedingYear = (time, w) =>
  w?.yearDays ? Math.floor((time + 59 * DAY) / yearHours(w)) : Math.floor((time + YEAR / 6) / YEAR)
export const monthNames = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
export const windowOf = (s) =>
  s.from === 1 && s.to === 12 ? 'Year-round' : monthNames[s.from - 1] + ' – ' + monthNames[s.to - 1]
