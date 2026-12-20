import { YEAR, yearHours } from './species.js'
import { beforeHour, deliveries } from './race.js'

export const capacity = 20
export const rewards = {
  meal: { name: 'Bring food home', amount: 1, period: YEAR / 4 },
  hunt: { name: 'Complete a hunt', amount: 1, period: YEAR / 4 },
  lesson: { name: 'Teach a technique', amount: 2, period: YEAR },
  family: { name: 'See a child turn 15', amount: 2, period: YEAR },
}
export const rewardPeriod = (key, w) => yearHours(w) * (rewards[key].period / YEAR)
export const cycle = (key, at, w) => key + '-' + Math.floor(at / rewardPeriod(key, w))
export function inspect(t) {
  if (t.reviewing || !t.origin.gameId || !t.origin.heroes) return
  const w = t.latest
  const stars = w.people.filter((p) => p.star && !p.died)
  if (!stars.length) return
  const camps = [...new Set(stars.filter((p) => p.load > 0).map((p) => p.tribe))]
  return { stars, camps, loads: beforeHour(w, { camps }) }
}
export function eligible(w, prior) {
  const { stars, camps, loads } = prior
  const people = new Set(stars.filter((p) => !p.died).map((p) => p.id))
  const result = {}
  const home = deliveries(w, camps, loads).find((e) => people.has(e.id))
  if (home) result.meal = home.id
  const hunter = stars.find(
    (p) =>
      people.has(p.id) &&
      p.memory.some((e) => e.at === w.time && e.text.startsWith('Successful hunt · ')),
  )
  if (hunter) result.hunt = hunter.id
  for (const p of w.people) {
    if (p.died) continue
    if (w.innovation && p.know && result.lesson === undefined) {
      const skill = Object.values(p.know).find(
        (s) => s.at === w.time && s.teacher !== p.id && people.has(s.teacher),
      )
      if (skill) result.lesson = skill.teacher
    }
    if (w.time - p.born === 15 * yearHours(w) && result.family === undefined) {
      const parent = p.parents.find((id) => people.has(id))
      if (parent !== undefined) result.family = parent
    }
  }
  return result
}
