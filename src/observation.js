import { tick } from './world.js'
import { hydrate } from './resources.js'
import { clearPath, dist, returnSteps } from './island.js'

// For slow playback, sample motion between two authoritative hours. The
// independently advanced copy never supplies decisions or stocks to the UI.
export function forecast(w) {
  const next = hydrate(structuredClone(w))
  tick(next)
  const tracks = new WeakMap()
  function add(p, q) {
    if (!p || !q || p.died || p.dead || q.dead || q.died || !clearPath(p, q)) return
    const d = dist(p, q)
    if (d > 0.001) tracks.set(p, { x: q.x, z: q.z, d })
  }
  for (const p of w.people) add(p, next.people[p.id])
  const animals = new Map(next.animals.map((a) => [a.uid, a]))
  for (const a of w.animals) add(a, animals.get(a.uid))
  return tracks
}
export function activity(w, p) {
  const target = p.decision?.at === w.time ? p.decision.target : null
  const working = p.work?.at === w.time && p.work.action === p.action
  const c = w.tribes[p.tribe]
  const prey = p.action === 'hunt' && w.animals.find((a) => !a.dead && a.uid === p.hunting)
  const cargo = p.ember
    ? 'Ember'
    : p.load
      ? Math.abs(p.load) + ' × ' + (p.cargo || (p.load < 0 ? 'water' : 'food'))
      : 'None'
  const travel = returnSteps(p, c)
  const rows = [
    ['Carrying', cargo],
    ['Hearth', c.name + ' · ' + (Number.isFinite(travel) ? travel + ' steps' : 'no route')],
  ]
  if (prey) rows.unshift(['Prey', prey.profile.name + ' · ' + dist(p, prey).toFixed(1) + ' cells'])
  else if (target && ['wood', 'fish', 'butcher', 'forage', 'fetch'].includes(p.action))
    rows.unshift(['Task site', dist(p, target).toFixed(1) + ' cells away'])
  if (working) rows.unshift(['Work completed', p.work.hours + ' h'])
  if (p.action === 'wood' || p.cargo === 'wood') rows.push(['Firewood in camp', String(c.wood)])
  return rows
}
