// Short forays are distinct from moving the residential camp. Only a
// returning witness can propose a site. Never hold a reference to live prey.
import {clearPath, dist, move, passable, returnSteps} from './island.js'
import {depart} from './encounters.js'
import {DAY, yearHours} from './species.js'

export const expeditionStats = () => ({
  departures:0, opened:0, nights:0, delivered:0, returned:0, abandoned:0,
})

export function reportGround(w,p,c,prey) {
  if (prey && prey.profile.party <= 2 && dist(c,prey) >= 19 && dist(c,prey) <= 42) {
    p.ground = {x:prey.x,z:prey.z,at:w.time}
  }
  if (p.ground && dist(p,c)<5) {
    if (p.ground.at > (c.ground?.at ?? -1)) c.ground = p.ground
    delete p.ground
  }
}

// Pitch the shelter short of the last sighting. A later visit may find
// nothing. Shelter, load and timing parameters are experimental choices.
function pitch(w,c,place) {
  const d = dist(c,place)
  if (d < 19 || d > 42) return
  for (const offset of [9,8,10,7,11]) {
    const site = {
      x:place.x+(c.x-place.x)*offset/d,
      z:place.z+(c.z-place.z)*offset/d,
    }
    if (!passable(site.x,site.z) || !clearPath(place,site) ||
        !passable(site.x-0.48,site.z) || !passable(site.x+0.48,site.z)) continue
    if (w.tribes.some(t=>t.size && (dist(t,site)<10 || (t.outpost && dist(t.outpost,site)<8)))) continue
    if (returnSteps(site,c) <= 38) return site
  }
}

function launch(w,c,alive,log) {
  if (c.closed != null || c.relocation || c.size<6 || !c.ground ||
      c.ground.at < w.time-3*DAY || w.time-c.lastExpedition < 4*DAY ||
      c.food < c.size+4 || c.water < 8 || c.wood < 1) return
  const residents = alive.filter(p=>p.tribe===c.id && !p.died)
  const adults = residents.filter(p=>w.time-p.born>=18*yearHours(w) && !p.ill && p.hp>60 &&
    !p.load && !p.trek && !p.errand && !p.stay && !p.expedition && !p.settling &&
    !p.returning && !p.raiding && !p.provisions && !p.flask && !p.rations && dist(p,c)<5)
  if (adults.length<4) return
  const hunters = adults.filter(p=>!(p.restUntil>w.time) && !p.due && !(p.wound>w.time) && p.energy>=48 &&
    p.hunger<50 && p.thirst<50 && p.skills.spear>0.08 &&
    !residents.some(q=>q.parents[0]===p.id && w.time-q.born<3*yearHours(w)))
  if (hunters.length<2) return
  const site = pitch(w,c,c.ground)
  if (!site) return
  const members = hunters.sort((a,b)=>b.skills.spear-a.skills.spear).slice(0,2)
  c.lastExpedition = w.time
  c.outpost = {...site,ground:c.ground,expires:w.time+36,established:false,
    members:members.map(p=>p.id),work:0}
  delete c.ground
  c.wood--
  for (const [i,p] of members.entries()) {
    depart(w,p,c,site,false)
    p.expedition = {bed:{x:site.x+(i ? 0.48 : -0.48),z:site.z},arrived:false}
    p.path = p.trail = p.work = p.killSite = p.hunting = null
  }
  w.expeditions.departures++
  log(w,members[0],'Leaving for a hunting camp','hunt')
}

export function huntingCamps(w,alive,log) {
  for (const c of w.tribes) {
    const site = c.outpost
    if (!site) {
      if (w.time%DAY===6) launch(w,c,alive,log)
      continue
    }
    const active = site.members.map(id=>w.people[id]).filter(p=>p && !p.died && p.expedition && !p.returning)
    if (site.expires<=w.time || !active.length || (!site.established && active.length<2)) {
      if (!site.established) w.expeditions.abandoned++
      delete c.outpost
    }
  }
}

function withdraw(p) {
  p.returning = true
  p.trek = p.hunting = null
}

// Called after the standard ration, thirst, withdrawal and predator checks.
// A loaded hunter must reach the home hearth and use its regular unload path.
export function expeditionStep(w,p,c,log) {
  const site = c.outpost, trip = p.expedition
  const pace = p.body?.pace ?? 2.6
  if (!site || !site.members.includes(p.id) || !p.trek || p.load || p.ill ||
      p.hp<55 || p.hunger>75 || p.thirst>70 || p.wound>w.time) withdraw(p)
  if (p.returning) {
    if (!p.load && dist(p,c)<5) {
      // travel() reconciles the remaining supplies on arrival. If withdrawal
      // started at the hearth, leave the return flag for the next hour.
      delete p.expedition
      w.expeditions.returned++
      return true
    }
    if (p.energy<12) {
      p.action='sleep'
      p.reason='Resting on the trail'
      p.energy=Math.min(100,p.energy+(p.body?.recovery ?? 19))
      return true
    }
    if (p.load) return false
    p.action='return'
    p.reason='Returning to camp'
    move(p,c,pace)
    return true
  }
  if (!trip.arrived || !site.established) {
    p.action='explore'
    p.reason='Heading to the hunting camp'
    p.hunting=null
    if (!move(p,trip.bed,pace*0.85)) return true
    trip.arrived=true
    if (!site.established) {
      p.reason='Building a hunting shelter'
      if (++site.work>=2) {
        site.established=true
        w.expeditions.opened++
        log(w,p,'Hunting shelter ready','hunt')
      }
    }
    return true
  }
  const night = w.time%DAY<6 || w.time%DAY>=21
  if (night || p.energy<21) {
    p.action='sleep'
    p.hunting=null
    p.reason='Resting at the hunting camp'
    if (move(p,trip.bed,pace)) {
      p.energy=Math.min(100,p.energy+(p.body?.recovery ?? 19))
      if (night && !site.slept) {
        site.slept=true
        w.expeditions.nights++
      }
    }
    return true
  }
  return false
}

// Use the existing hunt, cut and home actions. When the old sighting
// goes cold, search nearby dry ground without following an unseen animal.
export function fieldOptions(w,p,c,options) {
  if (p.load) return options.filter(o=>o[0]==='home')
  const site=c.outpost, trip=p.expedition
  const choices=options.filter(o=>o[0]==='butcher' || o[0]==='hunt')
  if (!trip.search || dist(p,trip.search)<1) {
    trip.search=site.ground
    if (trip.patrol!=null) {
      const angle=trip.patrol*2.4
      const next={x:site.ground.x+5*Math.cos(angle),z:site.ground.z+5*Math.sin(angle)}
      if (clearPath(site.ground,next)) trip.search=next
    }
    trip.patrol=(trip.patrol??0)+1
  }
  choices.push(['explore',0.15,'Searching the last sighting',trip.search])
  return choices
}
