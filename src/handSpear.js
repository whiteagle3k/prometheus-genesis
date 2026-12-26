import { clamp, clearPath, dist, land, move, rand } from './island.js'
import { sceneMetre } from './sceneScale.js'
import { yearHours } from './species.js'
import { partners } from './alliances.js'

// Stationary target trials, Milks et al. (2019), Table 2. Interpolate
// between measured distances. Contact and bringing down prey are separate.
export function accuracyAt(m){
  if(m<5 || m>20)return 0
  return m<10 ? .58-(m-5)*.066 : m<=15 ? .25 : .25-(m-15)*.016
}
export function clearThrow(p,a,people,m){
  const dx=a.x-p.x,dz=a.z-p.z,dd=dx*dx+dz*dz
  if(!dd || !clearPath(p,a))return false
  for(const q of people){
    if(q===p || q.died)continue
    const u=((q.x-p.x)*dx+(q.z-p.z)*dz)/dd
    if(u>0 && u<1 && Math.hypot(q.x-p.x-u*dx,q.z-p.z-u*dz)<.8*m)return false
  }
  return true
}

export function approachRange(w,p,target){
  // Larger quarry and the danger of approaching favour a ranged attempt.
  // Keep the option of a thrust for close encounters and exhausted prey.
  if(!w.handSpears || p.skills.spear<.32 || p.stamina<35 || p.energy<30 ||
     p.wound>w.time || p.load || target.kind===2 || w.time-p.born<16*yearHours(w))return 0
  const gap=dist(p,target)/sceneMetre(w)
  if(gap<5 || (target.profile.risk<.3 && p.genes.caution<.5))return 0
  return Math.min(gap,5.4+3.4*target.profile.risk+2*p.genes.caution)
}

export function castAt(w,p,a,index){
  const distance=dist(p,a)/sceneMetre(w)
  const skill=.35+.44*p.skills.spear+.28*(p.genes.aim??p.genes.dexterity)
  const fatigue=clamp(Math.min(p.stamina??85,p.energy)/65,.4,1)
  const size=clamp(a.profile.scale/1.14,.55,1.35)
  const chance=accuracyAt(distance)*skill*fatigue*size*(w.weather?.75:1)
  const hit=rand(w)<chance
  const speed=clamp(13+3*p.skills.spear+2*(p.body?.power??p.genes.strength),12,20)
  p.lastThrow={at:w.time,uid:a.uid,distance,hit,speed,second:2.5+.25*index}
  // A missed weapon must be picked up before the next hunt.
  if(!hit)p.retrieve={x:a.x,z:a.z,until:w.time+2}
  return hit
}

function fit(w,p){
  return !p.died && p.hp>=55 && !p.ill && !p.due && !(p.wound>w.time) &&
    w.time-p.born>=16*yearHours(w) && p.skills.spear>=.28 && !p.load &&
    !p.fieldTrip && !p.errand && !p.trek && !p.expedition && !(p.tracking?.outcome==='tracking' && p.tracking.at>=w.time-1) && !p.retrieve &&
    !(p.restUntil>w.time) && !(p.lactatingUntil>w.time) &&
    p.energy>=30 && p.stamina>=30 && p.hunger<78 && p.thirst<70
}

// A sighting can start a coordinated approach. No long-range recruitment:
// the scout must see the animal and the other hunters must be nearby.
// The minimum party is a scenario assumption, not an archaeological count.
export function muster(w,alive,log){
  if(w.resilience?.noHunting || w.time%24<7 || w.time%24>14)return
  const m=sceneMetre(w)
  for(const a of w.animals){
    if(a.kind!==9 || a.dead || !a.adult(w.time) || a.flee>w.time || a.calledUntil>w.time)continue
    const scout=alive.find(p=>!(p.driveHunt?.until>w.time) && fit(w,p) &&
      dist(p,a)<(p.body?.day??10)*(w.weather?1:1.75) && clearPath(p,a))
    if(!scout)continue
    const c=w.tribes[scout.tribe]
    if(c.food>=2*c.size && !(c.diet?.mix?.proteinGap>.2))continue
    const team=alive.filter(p=>!(p.driveHunt?.until>w.time) && fit(w,p) &&
      partners(w,p.tribe,scout.tribe) && dist(p,scout)<220*m && clearPath(scout,p))
      .sort((p,q)=>q.skills.spear-p.skills.spear).slice(0,8)
    if(team.length<a.profile.party)continue
    a.calledUntil=w.time+24
    for(const [i,p] of team.entries())
      p.driveHunt={uid:a.uid,until:w.time+6,side:i-(team.length-1)/2}
    log(w,scout,scout.name+' · '+a.profile.name+' · '+team.length+' hunters','cooperation')
  }
}

export function closeParty(w,p,alive,hunt,log){
  const order=p.driveHunt
  const a=w.animals.find(b=>b.uid===order.uid)
  if(!a || a.dead || a.flee>w.time || order.until<=w.time || !fit(w,p) ||
     !clearPath(p,a) || dist(p,a)>(p.body?.day??10)*1.8 || w.resilience?.noHunting){
    delete p.driveHunt
    return false
  }
  const m=sceneMetre(w)
  const angle=Math.atan2(p.x-a.x,p.z-a.z)+order.side*.18
  const goal={x:a.x+Math.sin(angle)*9*m,z:a.z+Math.cos(angle)*9*m}
  if(!land(goal.x,goal.z) || !clearPath(p,goal)){delete p.driveHunt;return false}
  p.action='hunt'
  p.hunting=a.uid
  p.reason='Closing on '+a.profile.name
  if(dist(p,a)>16*m || dist(p,a)<5*m)move(p,goal,Math.min(dist(p,a)>600*m?2700*m:600*m,dist(p,goal)),.2*m)
  if(dist(p,a)<=16*m)hunt(w,p,a,alive,log)
  return true
}

// Flight clock in simulated seconds. Release is the reference instant.
// The tip travels to the contact point under gravity, not along a flat ray.
export function throwFrame(shot,second){
  const t=second-shot.second
  const ramp=(a,b)=>{
    const u=clamp((t-a)/(b-a))
    return u*u*(3-2*u)
  }
  const draw=ramp(-1.6,-.38)
  const extend=ramp(-.22,.025)
  const follow=ramp(.015,.42)
  return {t,draw,extend,follow,released:t>=0,
    y:1.27+.38*draw+.07*extend-.68*follow,
    z:.22-.57*draw+.84*extend-.24*follow,
    angle:1.3+.11*draw+.51*follow}
}
export function projectile(shot,t,start,end,metre){
  const dx=(end.x-start.x)/metre,dz=(end.z-start.z)/metre
  const gap=Math.hypot(dx,dz)
  const travel=Math.max(.1,gap-1.74)
  const duration=travel/shot.speed
  if(t<0 || t>duration)return
  const u=t/duration
  const lateral=.21*(1-u)+(shot.hit?0:shot.side*1.7)*u
  const yaw=Math.atan2(dx,dz)
  const along=1.74+travel*u
  const dy=(end.y-start.y)/metre-1.89
  const rise=1.89+dy*u+4.905*t*(duration-t)
  return {x:start.x+metre*(Math.sin(yaw)*along+Math.cos(yaw)*lateral),
    z:start.z+metre*(Math.cos(yaw)*along-Math.sin(yaw)*lateral),
    y:start.y+metre*rise,yaw,tilt:Math.PI/2-Math.atan2(dy/duration+4.905*(duration-2*t),shot.speed)}
}
