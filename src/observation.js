import { translate as tr } from './i18n.js'
import { sceneMetre } from './sceneScale.js'
import { copyHistory } from './living.js'
import { choreograph } from './staging.js'
import { tick } from './world.js'
import { hydrate } from './resources.js'
import { traceRun } from './running.js'
import { motionTrack } from './animalMotion.js'
import { walkingTrack } from './walking.js'
import { clearPath, dist, returnSteps, traceWalk } from './island.js'

// For slow playback, sample motion between two authoritative hours. The
// independently advanced copy never supplies decisions or stocks to the UI.
export function forecast(w, layout, huntingPitch, current, metre=sceneMetre(w)) {
  const next = hydrate(structuredClone(w))
  const paths = w.metricWalking && layout ? next.people.map(traceWalk) : null
  const runs=w.metricWildlife && layout ? new Map(next.animals.map(a=>[a.uid,{
    corners:traceWalk(a),frames:traceRun(a),actor:a
  }])) : null
  const pursuits=runs && next.people.map(traceRun)
  copyHistory(w,next)
  const tracks = new WeakMap()
  // Keep the actual outcomes from the same cloned tick that supplies motion.
  // Never run a second accuracy check in the renderer.
  tracks.fishing=new Map()
  next.onSpearBout=(p,reach,passes)=>{
    const work=w.people[p.id]?.work
    if(work?.action==='fish' && work.at===w.time && work.uid===reach.uid)
      tracks.fishing.set(p.id,{passes,uid:reach.uid,grayling:!!reach.grayling})
  }
  tracks.sleds=new Map()
  next.onSledMove=(uid,sled,pulling)=>tracks.sleds.set(uid,{
    x:sled.x,z:sled.z,angle:sled.angle,crew:pulling.map(p=>p.id)
  })
  tick(next)
  delete next.onSledMove
  delete next.onSpearBout
  tracks.throws=new Map()
  tracks.impacts=new Map()
  for(const p of next.people){
    const shot=p.lastThrow
    if(shot?.at!==next.time || !w.people[p.id]?.work?.throwRange)continue
    const target=w.animals.find(a=>a.uid===shot.uid)
    if(!target)continue
    tracks.throws.set(p.id,{...shot,target,side:p.id%2?1:-1})
    const second=shot.second+(shot.distance-1.74)/shot.speed
    if(!(tracks.impacts.get(target)?.second>second))
      tracks.impacts.set(target,{second,kill:shot.kill})
  }
  tracks.chases=next.chases
  function add(p, q) {
    if (!p || !q || p.died || p.dead || q.dead || q.died || !clearPath(p, q)) return
    const d = dist(p, q)
    if (d > 0.001) tracks.set(p, { x: q.x, z: q.z, d })
  }
  for (const p of w.people) add(p, next.people[p.id])
  const animals = new Map(next.animals.map((a) => [a.uid, a]))
  // A quarry can travel before being caught in the same tick. The last
  // visible leg ends at its recorded location, never at the hunter's feet.
  const ends = new Map(next.carcasses.map((c) => [c.source, c]))
  for (const a of w.animals) {
    const b = animals.get(a.uid)
    add(a, b && !b.dead ? b : ends.get(a.uid))
  }
  if (layout) {
    tracks.poses = choreograph(next, layout, huntingPitch, current, metre)
    if(runs){
      tracks.runs=new WeakMap()
      for(const a of w.animals){
        const path=runs.get(a.uid)
        const from=current?.wild.get(a.uid) || {...a,a:a.angle}
        const to=tracks.poses.wild.get(a.uid) || path.actor
        const alert=path.actor.flee>next.time && a.flee<=w.time ||
          path.actor.pursuit && !a.pursuit || from.rush
        const leg=motionTrack(w,a,from,to,path.frames,path.corners,metre,alert)
        if(leg)tracks.runs.set(a,leg)
      }
    }
    if (paths) tracks.walks = new WeakMap()
    // Preserve bends around obstacles instead of cutting through water.
    for (const p of w.people) {
      const q = next.people[p.id]
      const resting = current?.get(p.id)
      // Interpolation and the collision solver must agree on the same mat
      // for the whole protected hour, even if the next decision is to leave.
      if (resting?.restUntil > w.time) tracks.poses.set(p.id, resting)
      else if (!p.died && q) {
        const to = tracks.poses.get(p.id)
        if(pursuits && resting && to && !resting.hut && !to.hut && !resting.delivery && !to.delivery){
          const running=pursuits[p.id]?.length
          const charge=resting.mode || to.mode==='escape'
          if(running || (charge && !resting.rush)){
            const route=motionTrack(w,p,resting,to,pursuits[p.id],paths?.[p.id]??[],metre,true)
            if(route)tracks.runs.set(p,route)
          }
        }
        const leg = paths && walkingTrack(w,p,resting,to,paths[p.id],metre)
        if (leg && (tracks.has(p) || paths[p.id]?.length || dist(p,q)<=.001))
          tracks.walks.set(p,leg)
        else if (!tracks.has(p) && dist(p,q)>.001) tracks.poses.delete(p.id)
      }
    }
  }
  return tracks
}
export function displayDistance(w, cells) {
  const metres = cells / sceneMetre(w)
  return metres >= 1000 ? tr('{0} km', +(metres / 1000).toFixed(2)) : tr('{0} m', Math.round(metres))
}
export function activity(w, p) {
  const target = p.decision?.at === w.time ? p.decision.target : null
  const working = p.work?.at === w.time && p.work.action === p.action
  const c = w.tribes[p.tribe]
  const prey = p.action === 'hunt' && w.animals.find((a) => !a.dead && a.uid === p.hunting)
  const cargo = p.load
    ? Math.abs(p.load) + (w.cycle && p.cargo==='meat'?' kg · ':' × ') + tr(p.cargo || (p.load < 0 ? 'water' : 'food'))
    : tr('None')
  const travel = returnSteps(p, c)
  const rows = [
    ['Carrying', cargo],
    ['Hearth', c.name + ' · ' + (Number.isFinite(travel) ? displayDistance(w, dist(p, c)) : tr('no route'))],
  ]
  if (prey)
    rows.unshift(['Prey', tr(prey.profile.name) + ' · ' + displayDistance(w, dist(p, prey))])
  else if (target && ['wood', 'fish', 'butcher', 'forage', 'fetch'].includes(p.action))
    rows.unshift(['Task site', displayDistance(w, dist(p, target))])
  if (working) rows.unshift(['Work completed', tr('{0} h', p.work.hours)])
  if (p.action === 'wood' || p.cargo === 'wood') rows.push(['Firewood in camp', String(c.wood)])
  return rows.map(([k, v]) => [tr(k), v])
}
