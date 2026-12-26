// AH tests only. Resident bands can shift their feeding grounds in addition
// to the established long-distance routes of migrating red deer.
import {clearPath,dist,move} from './island.js'
import {DAY,season,yearHours} from './species.js'

export function shiftRange(w,a,patches){
  if(a.range || a.mate || a.transfer || a.flee>w.time || a.dependent(w.time))return false
  const s=season(w), stats=w.habitat.stats
  if(a.shift && w.time>=a.shift.until)delete a.shift
  if(!a.shift){
    if(w.time%DAY || (s!==0 && s!==2) || a.herd!==a.uid)return false
    const period=2*Math.floor(w.time/yearHours(w))+s/2
    if(a.shiftPeriod===period || (a.uid+w.time/DAY)%7)return false
    // Compare currently visible feeding patches with the best nearby patch.
    // Spring flush and fallen autumn nuts are different seasonal cues.
    let here=0,score=0,goal
    for(const g of patches(w,a)){
      const d=dist(a,g)
      if(d>14 || !clearPath(a,g))continue
      const value=g.browse+(s===0 ? (g.flushRate??0) :
        (g.kind===5||g.kind===8||g.kind===14 ? Math.min(7,g.available) : 0))
      if(d<6)here=Math.max(here,value)
      else if(value>score){score=value;goal=g}
    }
    if(!goal || score<1 || score<=here*1.2)return false
    a.shiftPeriod=period
    a.shift={x:goal.x,z:goal.z,until:w.time+2*DAY}
    stats.departures++
  }
  const point=a.shift, start={x:a.x,z:a.z}
  move(a,point,a.pace*.8)
  stats.seasonKm+=dist(start,a)*w.region.km
  if(dist(a,point)<1.5){
    // Re-assess after a real journey. Another herd may have eaten first.
    if(patches(w,a).some(g=>dist(a,g)<2 && g.browse+g.available>=1 && clearPath(a,g))){
      a.home={x:a.x,z:a.z}
      a.dest=null
      stats.arrivals++
    }
    delete a.shift
  }
  return true
}

// Observe the competitor from the hunter's position. No knowledge of
// invisible hunters, distant camps, or another group's intended target.
export function contested(w,hunter,prey,others,wolf){
  const stats=w.habitat.stats
  const daylight=w.time%DAY>=6 && w.time%DAY<20
  const radius=(daylight?1:.5)/w.region.km
  stats[wolf?'wolfChecks':'humanChecks']++
  if(wolf ? hunter.condition<.5 : hunter.hunger>=75)return false
  for(const q of others){
    if(wolf ? q.died || q.action!=='hunt' : q.dead || q.kind!==7)continue
    if(dist(q,hunter)>radius || dist(q,prey)>.6/w.region.km || !clearPath(hunter,q))continue
    stats[wolf?'wolfTurns':'humanTurns']++
    return true
  }
  return false
}
