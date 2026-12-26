import { yearHours } from './species.js'
import { sceneMetre } from './sceneScale.js'
import { clamp, dist, staminaPace } from './island.js'

// Matthis et al. (2018) measured a comfortable speed on uneven ground.
// Strength and stride keep their original relative influence. Convert to
// cells per model hour once so planning, movement and the preview agree.
export function walkingPace(w, traitPace = 2.9) {
  const metresPerHour = clamp(.98 * 3600 * traitPace / 2.9, 3000, 4000)
  return metresPerHour * sceneMetre(w)
}

// Existing activity budgets include search, handling and rest. Only a
// directed walk can spend the entire decision interval on displacement.
// move() applies stamina once, after its caller applies injury and load.
export function travelPace(w,p) {
  return walkingPace(w,p.body?.pace) * (p.wound>w.time ? .65 : 1) *
    (p.load ? p.body?.loaded ?? .86 : 1)
}

export const activePace = (w,p) => travelPace(w,p)*staminaPace(p)

// An hour is a decision interval. Travelling only occupies the part of
// that interval needed to reach the next site. Keep the work at the
// departure site first when the current decision is still in progress.
export function walkingTrack(w,p,from,to,corners=[],metre=sceneMetre(w)) {
  if (w.time-p.born < 12*yearHours(w) || !from || !to || from.mode || to.mode || from.hut || to.hut ||
      from.asleep || to.asleep || p.action==='infant') return
  const working = p.work?.at===w.time && p.work.action===p.action
  const points=[from]
  let length=0
  for (const end of [...corners,to]) {
    const gap=dist(points.at(-1),end)
    if (gap<1e-10) continue
    length+=gap
    points.push({x:end.x,z:end.z,along:length})
  }
  if (length<.02*metre) return
  const speed=activePace(w,p)
  const duration=Math.min(1,length/speed)
  const start=working ? 1-duration : from.delivery ? Math.min(3/3600,1-duration) : 0
  return {points,length,duration,start,speed}
}

export function sampleWalk(leg,t) {
  const {points,length,start,duration}=leg
  const fraction=clamp((t-start)/duration)
  const travelled=length*fraction
  let i=1
  while(i<points.length-1 && points[i].along<travelled) i++
  const a=points[i-1], b=points[i]
  const u=(travelled-(a.along??0))/(b.along-(a.along??0))
  return {x:a.x+(b.x-a.x)*u, z:a.z+(b.z-a.z)*u,
    travelled,fraction,goal:b,heading:Math.atan2(b.x-a.x,b.z-a.z)}
}
