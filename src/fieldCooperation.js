// Rules for the T comparison only. Distances use the current grid projection.
// The thresholds are sensitivity choices documented in docs/cooperation.
import {clearPath,dist,move,passable,returnSteps} from './island.js'
import {DAY,yearHours} from './species.js'
import {planBasket} from './gathering.js'
import {tripRate} from './access.js'
import {changeHome} from './settlements.js'
import {hostile} from './bands.js'
import {relatives} from './networks.js'
import {onSiteDays} from './foodOutlook.js'

export const cooperationStudy=()=>({stats:{
  childLoads:0,childKcal:0,driveCalls:0,joinedDrives:0,drivenSteps:0,driveStrikes:0,driveKills:0,
  earlyMoves:0,earlyArrivals:0,routeReports:0,relays:0,earlyRequests:0,localCare:0,neighborCare:0,refugeTrips:0
}})

export function juvenilePatch(w,p,c,local,years,visibility){
  const hour=w.time%DAY
  if(years<5 || years>=12 || hour<8 || hour>=17 || p.load || p.ill || p.wound>w.time ||
     p.hp<25 || p.thirst>65 || p.energy<25 || p.stamina<25 || p.settling ||
     (c.food>=c.size*1.5 && p.hunger<48) || p.lastBasketDay===Math.floor(w.time/DAY))return
  const reach=years<8 ? .55 : years<10 ? 1 : 1.35
  let best,score=0
  for(const g of local){
    // Familiar soft fruits first, edible tubers from age eight.
    if(!g.available || !([0,1,2,4,6,7,9,11].includes(g.kind) || (years>=8 && g.kind===3)))continue
    if(dist(p,g)>=visibility || returnSteps(g,c)*w.region.km>reach || !clearPath(p,g))continue
    const plan=planBasket(w,p,c,g)
    if(!plan)continue
    const rate=tripRate(w,p,c,g,plan.units*plan.kcal,plan.hours)
    if(rate>score){best=g;score=rate}
  }
  return best
}

// Recruitment is a short-lived cue, never a remote reference to an animal.
// The second hunter must independently see the prey and choose to join.
export function callDrive(w,p,a,alive){
  if(a.kind===2 || a.profile.scale<.7 || p.drive?.until>w.time || dist(p,a)<1.5)return
  const helpers=alive.filter(q=>q!==p && !q.died && q.tribe===p.tribe &&
    !q.load && !q.errand && !q.trek && !q.expedition && !q.raiding && !q.ill &&
    !(q.drive?.until>w.time) && !(q.wound>w.time) && q.hp>45 && q.energy>=30 &&
    q.stamina>=25 && q.thirst<65 && q.skills.spear>.08 && w.time-q.born>=16*yearHours(w) &&
    dist(q,p)<=3 && clearPath(q,p) && dist(q,a)<(q.body?.day??10) && clearPath(q,a))
  const number=Math.max(1,a.profile.party-1)
  if(helpers.length<number)return
  const until=w.time+5
  p.drive={uid:a.uid,until,driver:p.id}
  for(const q of helpers.slice(0,number))q.drive={...p.drive}
  w.subsistence.stats.driveCalls++
}

export function driveGoal(w,p,a,alive){
  if(!(p.drive?.until>w.time) || p.drive.uid!==a.uid)return
  const driver=w.people[p.drive.driver]
  if(!driver || driver.died || driver.tribe!==p.tribe || driver.hunting!==a.uid ||
     driver.action!=='hunt' || !clearPath(driver,p))return
  if(p===driver){
    // Push only when a second hunter has accepted the call.
    if(!alive.some(q=>q!==p && !q.died && q.action==='hunt' && q.hunting===a.uid &&
      q.drive?.driver===p.id && q.drive.until>w.time && dist(q,a)<6))return
    p.reason='Driving game'
    a.pressure={at:w.time,driver:p.id}
    return a
  }
  const d=dist(driver,a)
  if(!d)return
  const goal={x:a.x+1.4*(a.x-driver.x)/d,z:a.z+1.4*(a.z-driver.z)/d}
  if(!passable(goal.x,goal.z) || !clearPath(p,goal))return
  if(!p.drive.joined){p.drive.joined=true;w.subsistence.stats.joinedDrives++}
  p.reason='Moving into ambush'
  return goal
}

// A drive replaces at most one ordinary wildlife step per tick. Ordinary
// alarm flights, the camp exclusion zone and blocked paths take precedence.
export function driveStep(w,a){
  const cue=a.pressure
  delete a.pressure
  if(cue.at!==w.time-1 || a.flee>w.time || a.dead || a.dependent(w.time))return false
  const p=w.people[cue.driver]
  if(!p || p.died || p.action!=='hunt' || p.hunting!==a.uid || !clearPath(p,a))return false
  const d=dist(a,p)
  if(d<.1 || d>4)return false
  const step=Math.min(1.55*a.pace,2)
  const exit={x:a.x+(a.x-p.x)*step/d,z:a.z+(a.z-p.z)*step/d}
  if(!passable(exit.x,exit.z) || !clearPath(a,exit))return false
  move(a,exit,step)
  w.subsistence.stats.drivenSteps++
  return true
}

// Orphans with no surviving recorded parent can be taken in after physical
// contact. A child in a camp with no adults may also be a founding dependent
// with missing pedigree. Never infer orphanhood just from a missing parent ID.
export function findHomes(w,alive,log){
  const year=yearHours(w)
  const adults=alive.filter(q=>!q.died && q.hp>0 && w.time-q.born>=18*year)
  for(const p of alive){
    const c=w.tribes[p.tribe]
    if(p.passage || p.died || p.hp<=0 || w.time-p.born>=12*year || c.relocation || c.assembly ||
       p.load || p.parents.some(i=>w.people[i] && !w.people[i].died))continue
    const orphan=p.parents.length>0 && p.parents.every(i=>w.people[i]?.died)
    const unsupported=!adults.some(q=>q.tribe===p.tribe)
    if(!orphan && !unsupported)continue
    const milk=w.time-p.born<year/2
    const previous=w.people[p.guardian]
    if(previous && !previous.died && previous.tribe===p.tribe &&
       (!milk || previous.lactatingUntil>w.time))continue
    let best,rank=-Infinity
    for(const q of adults){
      const host=w.tribes[q.tribe],local=host===c
      if(q.hp<45 || q.raiding || q.ill || q.errand || q.expedition || q.hunger>=82 ||
         host.relocation || host.assembly || dist(p,q)>4 || !clearPath(p,q) ||
         (milk && !(q.lactatingUntil>w.time)))continue
      if(!local && (host.size>=24 || hostile(w,host.id,c.id) || dist(q,host)>6 ||
         onSiteDays(w,host)<1))continue
      const wards=alive.filter(a=>!a.died && a.guardian===q.id && w.time-a.born<12*year).length
      if(wards>=2)continue
      const score=(relatives(w.people,p,q)?6:0)+(local?5:0)-wards*2-dist(p,q)
      if(score>rank){rank=score;best=q}
    }
    if(!best){
      // A child who can walk may head for a recently reported hearth.
      // No live lookup of its residents or location is available en route.
      if(unsupported && w.time-p.born>=5*year && !p.refuge && !(p.retryRefuge>w.time)){
        let route,shortest=33
        for(const [id,r] of Object.entries(c.contacts??{})){
          if(+id===c.id || w.time-r.at>28*DAY || hostile(w,c.id,+id))continue
          const steps=returnSteps(r,c)
          if(steps<shortest){route=r;shortest=steps}
        }
        if(route){
          p.refuge={x:route.x,z:route.z,until:w.time+3*DAY}
          w.subsistence.stats.refugeTrips++
        }
      }
      continue
    }
    delete p.refuge
    if(best.tribe!==p.tribe){
      const from=p.tribe
      changeHome(w,p,w.tribes[best.tribe])
      p.gatherTrip=null
      w.movements.push({at:w.time,kind:'foster',from,to:p.tribe,ids:[p.id],guardian:best.id})
      w.subsistence.stats.neighborCare++
    }else w.subsistence.stats.localCare++
    p.guardian=best.id
    log(w,p,p.name+' · Taken in by '+best.name,'migration')
  }
}
