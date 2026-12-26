import { clearPath, dist, height, move } from './island.js'
import { sceneMetre } from './sceneScale.js'
import { yearHours } from './species.js'
import { carryingLimit } from './annual.js'
import { travelPace } from './walking.js'
import { takeMeat } from './wolves.js'
import { deliver } from './nutrition.js'

// All quantities below are scenario assumptions. Fat is already included
// in edible kg. A load has a single owner, even when six people move it.
function bundle(){return {fresh:0,cured:0,hide:0,ivory:0}}
export const weight=b=>b.fresh+b.cured+b.hide+b.ivory
function pack(s,limit){
  const cargo=bundle()
  for(const key of ['fresh','hide','ivory','cured']){
    cargo[key]=Math.min(s.stock[key],limit)
    s.stock[key]-=cargo[key]
    limit-=cargo[key]
  }
  return cargo
}
function receive(c,b,team){
  const kg=b.fresh+b.cured
  if(kg && c.diet)deliver(c,{load:kg,cargo:'meat',boneShare:b.cured/kg})
  else if(kg)c.food=Math.min(180,c.food+kg)
  const r=c.fieldReturns??={kg:0,fat:0,cured:0,hide:0,ivory:0,trips:0,teamKg:0}
  r.kg+=kg
  r.fat=r.kg*.1
  r.cured+=b.cured
  r.hide+=b.hide
  r.ivory+=b.ivory
  r.trips++
  if(team)r.teamKg+=weight(b)
  if(c.materials){
    c.materials.hide=(c.materials.hide??0)+b.hide
    c.materials.ivory=(c.materials.ivory??0)+b.ivory
  }
}
export function openFieldCamp(w,carcass,hunter,party){
  const {uid,x,z,expires}=carcass
  carcass.fieldSite=true
  const tribe=hunter.tribe
  const local=party.filter(q=>q.tribe===tribe)
  const runner=local.reduce((p,q)=>travelPace(w,p)>travelPace(w,q)?p:q)
  w.fieldSites.push({uid,x,z,tribe,at:w.time,expires,wood:0,stock:bundle(),
    hide:24,ivory:32,cut:0,spoiled:0,established:false})
  for(const p of local){
    // A missed weapon lies at the kill site.
    delete p.retrieve
    p.fieldTrip={uid,role:p===runner?'runner':'worker'}
  }
}
function able(w,p){
  return !p.died && w.time-p.born>=16*yearHours(w) && p.hp>=55 && !p.ill &&
    !(p.wound>w.time) && !p.due && !(p.lactatingUntil>w.time) && !p.load &&
    p.energy>=22 && p.stamina>=25 && p.thirst<75 && p.hunger<85 &&
    !p.errand && !p.trek && !p.expedition && !(p.restUntil>w.time)
}
function recruit(w,s,c,alive){
  const home=alive.filter(p=>p.tribe===s.tribe && !p.died && dist(c,p)<100*sceneMetre(w))
  const helpers=home.filter(p=>able(w,p) && !p.fieldTrip && !p.driveHunt && !p.retrieve)
  if(home.some(p=>w.time-p.born<12*yearHours(w)) &&
    !home.some(p=>w.time-p.born>=16*yearHours(w) && p.hp>=40 && !p.fieldTrip && !helpers.includes(p)))helpers.pop()
  for(const p of helpers){
    const wood=Math.min(Math.max(0,Math.floor(c.wood)-1),3)
    c.wood-=wood
    p.fieldTrip={uid:s.uid,role:'worker',wood}
  }
  return helpers.length
}
function canBuild(c,crew){
  const steps=new Set(crew.flatMap(p=>Object.values(p.tools??{}).flatMap(d=>d.steps)))
  return c.travois || (steps.has('weave') && (steps.has('split') || steps.has('bend')))
}
// This measures a team, not the number of people assigned to it.
export function pullLimit(w,at,c,crew){
  if(crew.length<2 || !clearPath(at,c))return 0
  const slope=Math.max(0,height(c.x,c.z)-height(at.x,at.z))/Math.max(.01,dist(c,at))
  const effort=crew.reduce((n,p)=>n+carryingLimit(p)*Math.min(1,p.stamina/55),0)
  return Math.max(0,Math.floor(Math.min(240,effort*3*(w.weather?.75:1)/(1+4*slope)-12)))
}
export function fieldStep(w,p,c,alive,log){
  const trip=p.fieldTrip
  const s=w.fieldSites.find(a=>a.uid===trip.uid)
  if(!s || s.tribe!==p.tribe){delete p.fieldTrip;return false}
  if(!able(w,p))return false
  const m=sceneMetre(w)
  const home=trip.role==='runner' || trip.cargo
  const to=home?c:trip.role==='pull'?s.sled:s
  if(!to){delete p.fieldTrip;return false}
  p.action=home?'home':'fetch'
  p.reason=trip.role==='runner'?'Calling for help':trip.cargo?'Carrying game':'Going to the kill site'
  if(dist(p,to)>4*m){
    move(p,to,travelPace(w,p)*(trip.cargo?.75:1),m)
    if(dist(p,to)>4*m)return true
    if(!home)return true
  }
  if(home){
    if(trip.cargo){if(weight(trip.cargo))receive(c,trip.cargo,false)}
    else if(!s.reported){
      s.reported=w.time
      const n=recruit(w,s,c,alive)
      log(w,p,c.name+' · '+n+' helpers · '+p.name,'cooperation')
    }
    delete p.fieldTrip
    return true
  }
  if(trip.role==='pull'){
    p.action='home'
    p.reason='Pulling a travois'
    trip.ready=w.time
    return true
  }
  if(w.time>=s.expires && !s.hide && !s.ivory && !weight(s.stock) && !s.rack){
    delete p.fieldTrip
    return false
  }
  s.wood+=trip.wood??0
  trip.wood=0
  trip.ready=w.time
  p.action='butcher'
  p.reason='Cutting meat'
  p.work={at:w.time,action:'butcher',uid:s.uid,hours:1}
  const carcass=w.carcasses.find(a=>a.uid===s.uid && a.expires>w.time && a.available)
  const brush=s.wood<5 && w.wood?.find(b=>b.available && dist(b,s)<150*m && clearPath(s,b))
  if(brush){
    s.wood+=brush.take(3)
    p.reason='Gathering firewood'
  }else if(!s.established && s.wood>=2){
    s.wood-=2
    s.established=true
    p.reason='Building a field shelter'
  }else if(s.hide>0 && s.cut>=8 && s.hide>12){
    s.hide-=4
    s.stock.hide+=4
    p.reason='Preparing hide'
  }else if(s.ivory>24 && s.cut>=20){
    s.ivory-=4
    s.stock.ivory+=4
    p.reason='Cutting ivory'
  }else if(carcass){
    const kg=takeMeat(w,carcass,Math.floor(2+2*p.genes.dexterity),'human')
    s.stock.fresh+=kg
    s.cut+=kg
  }else if(s.hide || s.ivory){
    const key=s.hide?'hide':'ivory'
    const n=Math.min(4,s[key])
    s[key]-=n
    s.stock[key]+=n
    p.reason=key==='hide'?'Preparing hide':'Cutting ivory'
  }
  return true
}
function takePosition(p,sled,index,m){
  const a=sled.angle??0
  const side=(index%2 ? .56 : -.56)*m
  const forward=(1+Math.floor(index/2)*1.25)*m
  p.x=sled.x+Math.sin(a)*forward+Math.cos(a)*side
  p.z=sled.z+Math.cos(a)*forward-Math.sin(a)*side
  p.angle=a
}
function haul(w,s,c,crew,log){
  const sled=s.sled
  if(sled){
    const pulling=crew.filter(p=>p.fieldTrip.role==='pull' && dist(p,sled)<=4*sceneMetre(w))
    const kg=weight(sled.cargo)
    sled.active=pulling.map(p=>p.id)
    if(kg && kg>pullLimit(w,sled,c,pulling)){
      sled.waiting=true
      // Only a group still at the field camp can call other workers over.
      if(dist(sled,s)<=4*sceneMetre(w)){
        sled.crew=sled.crew.filter(id=>!w.people[id].died && w.people[id].fieldTrip?.uid===s.uid)
        for(const p of crew){
          if(sled.crew.length>=6 || p.fieldTrip.role!=='worker')continue
          p.fieldTrip.role='pull'
          sled.crew.push(p.id)
        }
      }
      return
    }
    sled.waiting=false
    if(kg){
      const pace=Math.min(...pulling.map(p=>travelPace(w,p)))*.45
      const arrived=move(sled,c,pace,sceneMetre(w))
      w.onSledMove?.(s.uid,sled,pulling)
      for(const [i,p] of pulling.entries()){
        takePosition(p,sled,i,sceneMetre(w))
        p.stamina=Math.max(0,p.stamina-5)
        p.energy=Math.max(0,p.energy-3)
      }
      if(!arrived)return
      receive(c,sled.cargo,true)
      log(w,pulling[0],c.name+' · '+pulling.length+' · '+kg+' kg · Travois','cooperation')
    }
    for(const id of sled.crew){
      const p=w.people[id]
      if(p.fieldTrip?.uid===s.uid)delete p.fieldTrip
    }
    delete s.sled
    return
  }
  const available=weight(s.stock)
  const team=crew.filter(p=>able(w,p) && dist(p,s)<=4*sceneMetre(w)).slice(0,6)
  const hands=team.reduce((n,p)=>n+carryingLimit(p),0)
  const capacity=pullLimit(w,s,c,team)
  const ready=s.established && s.wood>=2 && s.stock.hide>=2 && capacity>hands && canBuild(c,team)
  if(ready && available>hands+2){
    c.travois=true
    s.wood-=2
    s.stock.hide-=2
    const angle=Math.atan2(c.x-s.x,c.z-s.z)
    const crewIds=team.map(p=>p.id)
    s.sled={x:s.x,z:s.z,angle,crew:crewIds,active:crewIds,
      cargo:pack(s,Math.max(hands+1,Math.floor(.85*capacity)))}
    for(const [i,p] of team.entries()){
      p.fieldTrip.role='pull'
      p.action='home'
      p.reason='Pulling a travois'
      takePosition(p,s.sled,i,sceneMetre(w))
    }
    log(w,team[0],'Travois · '+team.length+' · '+weight(s.sled.cargo)+' kg','cooperation')
    return
  }
  // Let the team accumulate a worthwhile load while there is time.
  if(ready && w.time+5<s.expires &&
    w.carcasses.some(a=>a.uid===s.uid && a.available))return
  for(const p of crew){
    const cap=carryingLimit(p)
    if(weight(s.stock)>=cap || (weight(s.stock) && w.time+3>=s.expires)){
      p.fieldTrip.cargo=pack(s,cap)
      p.fieldTrip.role='porter'
    }
  }
}
export function advanceSites(w,alive,log){
  for(const s of w.fieldSites){
    const c=w.tribes[s.tribe]
    const assigned=alive.filter(p=>!p.died && p.fieldTrip?.uid===s.uid)
    const crew=assigned.filter(p=>p.fieldTrip.ready===w.time && !p.fieldTrip.cargo)
    if(s.rack && s.rack.until<=w.time){
      s.stock.cured+=s.rack.kg
      delete s.rack
    }
    if(s.established && !s.rack && s.wood && s.stock.fresh>=8 && w.time+6<s.expires &&
       crew.some(p=>p.skills.fire>.1 && p.fieldTrip.role==='worker')){
      s.wood--
      s.rack={kg:Math.min(16,s.stock.fresh),until:w.time+6}
      s.stock.fresh-=s.rack.kg
    }
    if(s.reported && s.reported<w.time && w.time<s.expires && w.time%24>=7 && w.time%24<16 &&
       assigned.length<5 && w.time%3===0)recruit(w,s,c,alive)
    if(crew.length || s.sled)haul(w,s,c,crew,log)
    if(w.time>=s.expires+72){
      for(const p of assigned)delete p.fieldTrip
      s.closed=true
    }
  }
  w.fieldSites=w.fieldSites.filter(s=>!s.closed)
}
// Spoil in transit too, before any delivery at the expiry hour.
export function spoilFieldLoads(w,alive){
  for(const s of w.fieldSites){
    if(w.time<s.expires)continue
    for(const b of [s.stock,s.sled?.cargo,...alive.filter(p=>p.fieldTrip?.uid===s.uid).map(p=>p.fieldTrip.cargo)]){
      if(b){s.spoiled+=b.fresh;b.fresh=0}
    }
  }
}
