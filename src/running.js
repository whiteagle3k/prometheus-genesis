import { clamp, clearPath, dist, land, rand } from './island.js'
import { yearHours } from './species.js'
import { sceneMetre } from './sceneScale.js'
import { occupiedCamps, disturbed, packStep } from './disturbance.js'

// Moving speed, short burst ceiling (m/s), acceleration (m/s²), burst
// budget (m). Scenario inputs, not maximum-speed records. See docs/wolves.md.
export const gaits = [
  [1.32, 14, 4.2, 310], // red deer
  [1.12, 10, 3.3, 170], // boar
  [1.45, 15, 6, 140],   // hare
  [1.05, 11, 2.4, 160], // bison
  [1.18, 12, 4, 200],   // ibex
  [1.28, 12, 3, 120],   // moose
  [1.62, 12, 5, 170],   // fox
  [8.7/3.6, 13, 4, 350],// wolf
  [1.24, 11, 3, 160],   // bear
  [1.3, 6.8, 1.4, 90],  // elephant
]

export function strain(w,a) {
  return a.exertion ? Math.max(0,a.exertion.load-.13*Math.max(0,w.time-a.exertion.at-1)) : 0
}

export function gait(w,a) {
  const [walk,run,accel,burst]=gaits[a.kind]
  const growth=clamp((w.time-a.born)/(a.maturity || 1))
  const fit=(.72+.28*Math.sqrt(growth))*(.7+.3*clamp(a.condition??1))*
    (.9+.2*(a.genes?.agility??.5))*(1-.45*strain(w,a))
  return {walk:walk*fit,run:run*fit,accel:accel*fit,burst:burst*fit}
}

// Only the forecast clone records sub-hour keyframes. The live world keeps
// fatigue and the last encounter summary, never a log of rendered frames.
const recordings=new WeakMap()
const origins=new WeakMap()
export function beginPursuits(w){
  w.chases=[]
  for(const a of w.animals)origins.set(a,{x:a.x,z:a.z})
}
function elapsed(w,a){
  const origin=origins.get(a)
  return origin ? dist(origin,a)/(sceneMetre(w)*gait(w,a).walk) : 0
}
export function traceRun(actor) {
  const frames=[]
  recordings.set(actor,frames)
  return frames
}
function mark(actor,second,run=false) {
  recordings.get(actor)?.push({x:actor.x,z:actor.z,second,run})
}
const point=(p,angle,d)=>({x:p.x+d*Math.sin(angle),z:p.z+d*Math.cos(angle)})
const bearing=(p,q)=>Math.atan2(q.x-p.x,q.z-p.z)
function open(p,end,camps,kind) {
  if(!clearPath(p,end))return false
  const n=Math.max(1,Math.ceil(dist(p,end)*5))
  for(let i=1;i<=n;i++){
    const q={x:p.x+(end.x-p.x)*i/n,z:p.z+(end.z-p.z)*i/n}
    if(!land(q.x,q.z)||disturbed(camps,q,kind))return false
  }
  return true
}
function lane(prey,yaw,d,camps) {
  for(const turn of [0,.48,-.48,1,-1,1.52,-1.52]){
    const end=point(prey,yaw+turn,d)
    if(open(prey,end,camps,prey.kind))return end
  }
}
function arrive(actor,end) {
  actor.angle=bearing(actor,end)
  actor.x=end.x
  actor.z=end.z
  actor.path=null
}

// A search can spend an hour approaching a distant quarry. Only the final
// few metres initiate a charge. A blocked or diverted approach cannot bite.
export function intercept(w,hunter,prey,budget) {
  const m=sceneMetre(w), h=gait(w,hunter), q=gait(w,prey)
  if(prey.ranAt===w.time)return false
  const gap=dist(hunter,prey)
  const lead=Math.min(gap,(5+12*clamp(prey.genes?.agility??.5))*m)
  const start=point(prey,bearing(prey,hunter),lead)
  const approach=Math.min(budget,h.walk*3450*m)
  if(gap>lead)packStep(w,hunter,start,approach)
  if(dist(hunter,start)>.1*m || !clearPath(hunter,prey))return false
  const camps=occupiedCamps(w)
  const escape=lane(prey,bearing(hunter,prey),q.burst*m,camps)
  const at=Math.max(1,(gap-lead)/(m*h.walk),elapsed(w,prey))
  if(at>3550)return false
  const reach=1.1*m
  let v=h.walk, u=0, seconds=0, metres=0, fled=0
  mark(hunter,at)
  mark(prey,at)
  // Surprise gives a short head start. Decelerate after the initial bolt.
  const reaction=.35+1.15*(1-clamp(prey.genes?.agility??.5))
  while(seconds<45 && metres<h.burst && dist(hunter,prey)>reach+1e-10){
    seconds+=.25
    if(escape && seconds>reaction && fled<q.burst){
      u=Math.min(q.run*(1-.46*(fled/q.burst)**2),u+.25*q.accel)
      const step=Math.min(q.burst-fled,u*.25)
      arrive(prey,point(prey,bearing(prey,escape),step*m))
      fled+=step
    }
    v=Math.min(h.run*(1-.32*(metres/h.burst)**2),v+.25*h.accel)
    const step=Math.min(h.burst-metres,v*.25,(dist(hunter,prey)-reach)/m)
    const next=point(hunter,bearing(hunter,prey),step*m)
    if(!open(hunter,next,camps,hunter.kind)){
      mark(prey,at+seconds,true)
      break
    }
    arrive(hunter,next)
    metres+=step
    mark(hunter,at+seconds,true)
    mark(prey,at+seconds,true)
    if(fled>=q.burst && dist(hunter,prey)>reach+1e-10)break
  }
  const contact=dist(hunter,prey)<=reach+1e-10
  for(const [a,amount] of [[hunter,metres/h.burst],[prey,fled/q.burst]]){
    a.ranAt=w.time
    a.exertion={at:w.time,load:clamp(strain(w,a)+.32*amount)}
  }
  w.chases.push({hunter:hunter.uid,prey:prey.uid,at,seconds,metres,fled,contact,gap:dist(hunter,prey)/m})
  if(!contact){
    prey.evade=w.time+4
    prey.flee=w.time+3
    if(escape)prey.dest=escape
  }
  return contact
}

// A missed volley starts a short escape immediately. The observer offsets
// this recorded leg by the last impact time of the group.
export function evadeSpear(w,prey,hunter){
  const g=gait(w,prey), m=sceneMetre(w)
  const d=Math.min(65,g.burst*.5)
  const exit=lane(prey,bearing(hunter,prey),d*m,occupiedCamps(w))
  if(!exit)return
  arrive(prey,exit)
  prey.ranAt=w.time
  prey.exertion={at:w.time,load:clamp(strain(w,prey)+.32*d/g.burst)}
  mark(prey,d/g.run,true)
}

// A missed bite must not leave the quarry standing beside the wolf
// for the rest of the decision interval. Bound the exit by unused stamina.
export function breakAway(w,prey){
  const chase=w.chases.at(-1)
  if(!chase?.contact || chase.prey!==prey.uid)return
  const g=gait(w,prey), m=sceneMetre(w)
  const d=Math.min(24,Math.max(0,g.burst-chase.fled))
  if(!d)return
  const exit=lane(prey,prey.angle,d*m,occupiedCamps(w))
  if(!exit)return
  arrive(prey,exit)
  chase.exit=d/Math.max(1,g.run*.8)
  mark(prey,chase.at+chase.seconds+chase.exit,true)
}

// A tracker has to keep finding fresh sign. Each short flight is followed
// by slower movement and a halt. Losing sign stops the pursuit immediately.
export function followTrail(w,p,prey) {
  const hour=w.time%24, m=sceneMetre(w)
  const prior=p.tracking
  const continuing=prior?.at===w.time-1 && prior.uid===prey?.uid
  if(w.time-p.born<18*yearHours(w) || !prey || (prey.kind!==0 && prey.kind!==4) || !prey.adult(w.time) || prey.dead || prey.ranAt===w.time ||
      prey.flee>w.time || p.load || p.wound>w.time || p.energy<25 || p.thirst>70 ||
      p.hunger>85 || p.stamina<24 || hour<6 || hour>=19 || (!continuing && hour>15) ||
      dist(p,prey)>1300*m || !clearPath(p,prey))return
  const skill=clamp(p.skills.spear)
  const fitness=clamp((p.stamina??85)/85)
  if(!continuing && (fitness<.65 || skill<.15 || rand(w)>.45))return
  const camps=occupiedCamps(w)
  const run=2.15+.55*fitness
  const maxTime=3600
  let t=elapsed(w,prey), metres=0, bouts=0, fatigue=strain(w,prey)
  let outcome='tracking'
  while(t<maxTime){
    const g=gait(w,prey)
    const gap=dist(p,prey)/m
    const delay=70+100*(1-skill)+80*rand(w)
    const length=Math.min(1450*(1-.55*fatigue),run*(maxTime-t-delay)-gap)
    if(length<300)break
    const end=lane(prey,bearing(p,prey),length*m,camps)
    if(!end || !open(p,end,camps,prey.kind)){outcome='cover';break}
    const bolt=Math.min(length,g.burst)
    const start=t
    mark(p,t)
    mark(prey,t)
    arrive(prey,point(prey,bearing(prey,end),bolt*m))
    mark(prey,t+bolt/g.run,true)
    arrive(prey,end)
    mark(prey,t+bolt/g.run+(length-bolt)/(g.run*.52),true)
    bouts++
    const lost=rand(w)<.02+.06*(1-skill)+.11*Number(!!w.weather)
    const stop=lost ? length*.6 : 25
    const dest=point(prey,bearing(prey,p),stop*m)
    const travel=dist(p,dest)/m
    mark(p,t+delay)
    arrive(p,dest)
    t+=delay+travel/run
    metres+=travel
    mark(p,t,true)
    // Cooling during a halt partially offsets the next flush. Longer
    // uninterrupted rest is accounted for lazily by strain().
    const rest=Math.max(0,t-start-bolt/g.run-(length-bolt)/(g.run*.52))
    fatigue=clamp(fatigue+.071*length/1000*(1.15-.3*(prey.genes.stamina??.5))-rest*(w.weather ? .00009 : .000048))
    prey.exertion={at:w.time,load:fatigue}
    if(lost){outcome='lost';break}
    if(fatigue>=.88 && t+25/run<=maxTime){
      const close=point(prey,bearing(prey,p),1.9*m)
      arrive(p,close)
      metres+=stop-1.9
      t+=(stop-1.9)/run
      mark(p,t,true)
      outcome='reach'
      break
    }
  }
  if(!bouts)return
  const hours=continuing?prior.hours+1:1
  if(hours>=5 && outcome==='tracking')outcome='rest'
  p.tracking={at:w.time,uid:prey.uid,hours,bouts,metres,total:(continuing?prior.total:0)+metres,outcome}
  p.action='hunt'
  p.hunting=prey.uid
  p.work=null
  p.reason='Following tracks'
  prey.ranAt=w.time
  if(outcome==='tracking')prey.tracker={id:p.id,at:w.time}
  else if(outcome!=='reach'){
    prey.flee=w.time+3
    p.hunting=null
  }
  return outcome
}
