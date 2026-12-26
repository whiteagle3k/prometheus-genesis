import { clamp, clearPath, dist } from './island.js'
import { gait } from './running.js'

// Build a time-distance curve once per forecast. Rest fills unused time,
// never a slow-motion gallop over the remaining fraction of the hour.
export function motionTrack(w,a,from,to,frames,corners,m,alert=false,activity) {
  if(!from || !to)return
  const wild=a.type==='animal'
  const g=wild ? gait(w,a) : {walk:1.04,run:5.2,burst:140}
  let bouts
  const keys=[{...from,second:0,total:0}]
  function append(end,second,run=false) {
    const p=keys.at(-1), d=dist(p,end)
    if(second>p.second)keys.push({x:end.x,z:end.z,second,total:p.total+d,run})
  }
  if(frames.length){
    for(const f of frames)append(f,f.second,f.run)
    const p=keys.at(-1)
    if(dist(p,to)>1e-10)append(to,Math.min(3600,p.second+dist(p,to)/m/g.walk))
  }else{
    const path=[...corners,to]
    let prev=from, length=0
    for(const next of path){
      if(!clearPath(prev,next))return
      length+=dist(prev,next)/m
      prev=next
    }
    if(!length || !Number.isFinite(length))return
    let sprint=alert?Math.min(g.burst,length):0
    const forage=activity==='browse'||activity==='track'
    const spread=w.agency && activity && wild && !alert
    const walk=spread?g.walk*(forage?.29:.68):g.walk
    const duration=sprint/g.run+(length-sprint)/walk
    // Distribute short grazing moves independently. Directed flight starts
    // immediately. Keep any long migration within the decision interval.
    const scale=Math.min(1,3600/duration)
    let t=alert?0:Math.max(0,3600-duration)*(((a.uid??a.id)*0.61803398875+w.time*.37)%1)
    if(spread){
      // Integrate staggered walking bouts along the existing legal path.
      // Never add distance, change a chase frame or move a resting animal.
      const count=Math.max(1,Math.min(90+a.uid%47,Math.floor(duration/(forage?3:6))))
      const period=3600/count
      bouts={period,on:Math.min(duration,3600)/count,phase:period*((a.uid*.61803398875+w.time*.37)%1)}
      t=0
    }
    append(from,t)
    for(const end of path){
      const p=keys.at(-1), d=dist(p,end)/m
      if(d<1e-9)continue
      const fast=Math.min(d,sprint), u=fast/d
      if(fast>0){
        t+=scale*fast/g.run
        append({x:p.x+(end.x-p.x)*u,z:p.z+(end.z-p.z)*u},t,true)
        sprint-=fast
      }
      if(d>fast){
        t+=scale*(d-fast)/walk
        append(end,t)
      }
    }
  }
  return {keys,m,wild,bouts,pace:g.run*m*3600}
}

export function sampleMotion(track,t) {
  const {keys,m,bouts}=track
  let s=t*3600,active=true
  if(bouts){
    const {period,on,phase}=bouts
    const walked=x=>Math.floor(x/period)*on+Math.min(x%period,on)
    active=(s+phase)%period<on && t<1
    s=t>=1?keys.at(-1).second:clamp(walked(s+phase)-walked(phase),0,keys.at(-1).second)
  }
  let i=1
  while(i<keys.length-1 && keys[i].second<s)i++
  const a=keys[i-1], b=keys[i]??a
  const u=clamp((s-a.second)/(b.second-a.second || 1))
  const d=b.total-a.total
  const moving=active && d>1e-10 && s<=b.second
  const speed=moving?d/(b.second-a.second)/m:0
  let j=i
  while(j>1 && keys[j]?.total===keys[j-1].total)j--
  const facing=keys[j]?.total>keys[j-1].total ?
    Math.atan2(keys[j].x-keys[j-1].x,keys[j].z-keys[j-1].z) : (keys[0].a??0)
  const run=moving && b.run?clamp(speed/2):0
  return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,walk:clamp(speed),run,
    stride:1.32+run*(track.wild ? 1.72 : .34+1.06*clamp((speed-2)/3.2)),travelled:a.total+d*u,facing,waypoint:b,
    pace:Math.max(track.pace,speed*m*3600),thrust:0}
}
