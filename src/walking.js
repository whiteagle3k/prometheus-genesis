import { yearHours } from './species.js'
import { sceneMetre } from './sceneScale.js'
import { clamp, dist, staminaPace } from './island.js'

// Matthis et al. (2018) measured a comfortable speed on uneven ground.
// Strength and stride keep their original relative influence. Convert to
// cells per model hour once so planning, movement and the preview agree.
export function walkingPace(w, traitPace = 2.9) {
  const metresPerHour = clamp(.98 * 3600 * traitPace / 2.9, 3000, 4000)
  // In the study the ecological grid supplies both the distance charged
  // by spend() and the route length. Earth masks also have a display scale.
  if(w.logisticsStudy)return metresPerHour/(1000*w.region.km)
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
export function walkingTrack(w,p,from,to,corners=[],metre=sceneMetre(w),incomingFish=false) {
  if (w.time-p.born < 12*yearHours(w) || !from || !to || from.mode || to.mode || from.hut || to.hut ||
      from.asleep || to.asleep || p.action==='infant') return
  const working = p.work?.at===w.time && p.work.action===p.action &&
    !(w.shoreFishing && (incomingFish || from.fishing))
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
  const leg={points,length,duration,start,speed}
  if (!incomingFish && !working && !start && !from.delivery && !to.delivery && !from.item && !to.item &&
      surveying(p) && duration<.99) {
    // Split the search allowance across the route. Use simulation time only
    // so rewinding to a pause reconstructs exactly the same footprint.
    const seed=p.id*37+w.time*17
    const seconds=duration*3600
    const first=Math.min(65+seed%23,seconds/3)
    const stops=Math.min(Math.floor((seconds-first)/4),Math.ceil((3600-seconds)/(37+seed%16)))
    if (stops) {
      const pause=(3600-seconds)/stops, walk=(seconds-first)/stops
      const ends=[]
      for(let i=1;i<=stops;i++){
        const shift=i===stops ? 0 : pause*.12*Math.sin(seed+2.4*i)
        ends.push(first+i*(pause+walk)+shift)
      }
      leg.search={ends,first,walk}
    }
  }
  return leg
}

export function surveying(p) {
  return p.action==='explore' && !p.load && !p.expedition && p.visit==null && !p.fieldTrip &&
    (p.reason==='Curiosity' || p.reason==='Following tracks' || p.reason?.startsWith('Tracking ') ||
      p.reason==='Shared hunting grounds' || p.reason==='Remembered gathering ground')
}

function searchStep({first,ends,walk},seconds) {
  if (seconds<first) return {moving:seconds}
  let lo=0, hi=ends.length-1
  while (lo<hi) {
    const mid=(lo+hi)>>1
    if (seconds<ends[mid]) hi=mid
    else lo=mid+1
  }
  const elapsed=seconds-(ends[lo]-walk)
  return {moving:first+lo*walk+Math.max(0,elapsed),paused:elapsed<0}
}

export function sampleWalk(leg,t) {
  const {points,length,start,duration}=leg
  const step=leg.search && t>0 && t<1 ? searchStep(leg.search,t*3600) : null
  const fraction=clamp(step ? step.moving/(duration*3600) : (t-start)/duration)
  const travelled=length*fraction
  let i=1
  while(i<points.length-1 && points[i].along<travelled) i++
  const a=points[i-1], b=points[i]
  const u=(travelled-(a.along??0))/(b.along-(a.along??0))
  return {x:a.x+(b.x-a.x)*u, z:a.z+(b.z-a.z)*u,
    travelled,fraction,paused:!!step?.paused,goal:b,heading:Math.atan2(b.x-a.x,b.z-a.z)}
}
