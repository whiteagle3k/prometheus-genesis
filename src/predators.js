import { clamp, clearPath, dist, move, rand, spot } from './island.js'
import { injure } from './harvest.js'
import { sceneMetre } from './sceneScale.js'
import { yearHours } from './species.js'

// One decision per adult animal, not a damage roll by every nearby person.
// These are scenario probabilities per encounter, not archaeological rates.
export function predatorStep(w, a, people, log) {
  if (a.flee > w.time || !a.adult(w.time)) return false
  const wolf = a.kind === 7
  const home = w.tribes.find((c) => c.size && dist(c, a) < (c.fire > 0 ? 7 : 4))
  const retreat = () => {
    a.pursuit = null
    a.waterhole = null
    a.flee = w.time + (wolf && w.links?.wolves ? 3 : 12)
    a.dest = spot(w, a, 18, 10)
    if (home) for (let i = 0; i < 8 && dist(a.dest, home) < 12; i++) a.dest = spot(w, a, 18, 10)
    if (home && dist(a.home, home) < 12) a.home = { ...a.dest }
    move(a, a.dest, a.pace * 1.6)
    return true
  }
  if (home?.fire > 0) return retreat()
  let target = a.pursuit && w.people[a.pursuit.id]
  if (
    target &&
    (target.died ||
      target.hp <= 0 ||
      w.time > a.pursuit.until ||
      dist(a, target) > 10 ||
      !clearPath(a, target))
  )
    return retreat()
  let gap = target ? dist(a, target) : wolf ? 7 : 3.5
  if (!target)
    for (const p of people) {
      if (p.died || p.hp <= 0 || Math.abs(p.x - a.x) > gap || Math.abs(p.z - a.z) > gap) continue
      const d = dist(p, a)
      if (d < gap && clearPath(a, p)) {
        target = p
        gap = d
      }
    }
  if (!target) return false
  const guards = people.filter(
    (p) =>
      p !== target &&
      !p.died &&
      p.hp > 30 &&
      w.time - p.born >= 14 * yearHours(w) &&
      dist(p, target) < 4 &&
      clearPath(p, target),
  )
  const fire = w.tribes.some((c) => c.fire > 0 && dist(c, target) < 6)
  if (fire || guards.length >= 3) return retreat()
  const ledger = w.tribes[target.tribe].ledger
  if (!a.pursuit) {
    const cubs =
      !wolf &&
      w.animals.some((b) => !b.dead && b.parents[0] === a.uid && b.dependent(w.time) && dist(a, b) < 5)
    const vulnerable = target.hp < 65 || w.time - target.born < 14 * yearHours(w)
    const chance = wolf
      ? (0.003 + 0.13 * (1 - a.condition)) * (vulnerable ? 2 : 1)
      : cubs
        ? 0.19
        : gap < 1.6
          ? 0.05
          : 0.004
    if (rand(w) > chance / (1 + guards.length)) return home || gap < 2.5 ? retreat() : false
    a.pursuit = { id: target.id, until: w.time + (wolf ? 5 : 2) }
    ledger.pursuits++
    log(w, target, a.profile.name + ' · ' + (wolf ? 'pursuing ' : 'charging ') + target.name, 'pursuit')
  }
  target.fear = 1
  const reach=w.metricWildlife ? (wolf?1.1:1.9)*sceneMetre(w) : 1.5
  if (gap > reach) {
    const budget=a.pace * (wolf ? 2.1 : 2.6)
    if(w.metricWildlife)move(a,target,Math.min(budget,gap-.92*reach),reach)
    else move(a,target,budget)
    if (dist(a, target) > reach || (w.metricWildlife && !clearPath(a,target))) return true
  }
  ledger.attacks++
  const defense = guards
    .concat(target)
    .reduce((n, p) => n + (p.energy > 15 && !p.load ? p.skills.spear : 0), 0)
  if (rand(w) < clamp(0.05 + 0.35 * defense, 0, 0.91)) {
    log(w, target, target.name + ' · escaped a ' + a.profile.name.toLowerCase() + ' attack', 'predator')
  } else {
    const cause = a.profile.name + ' attack'
    injure(w, target, Math.round((wolf ? 15 : 30) + rand(w) * (wolf ? 48 : 85)), cause, log)
    ledger.maulings++
    if (target.hp <= 0) {
      target.fatal = cause
      ledger.predatorDeaths++
      if (wolf && !w.links?.wolves) {
        a.condition = 1
        a.fedUntil = w.time + 72
      }
    }
  }
  return retreat()
}
