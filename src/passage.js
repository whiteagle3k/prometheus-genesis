// AB. A visiting family remains on the sending roster until physical arrival.
// Keep IDs and a dated address, never pointers into another camp's stores.
import {clearPath,dist,move,returnSteps} from './island.js'
import {dayFood,withdraw,totalKcal,eat,returnRations} from './nutrition.js'
import {DAY,yearHours} from './species.js'
import {trailMeal} from './households.js'

export const passageStats=()=>({
  departures:0,arrivals:0,turnbacks:0,packedKcal:0,onRoadKcal:0,carriedHours:0,
  refugeScreens:0,refugeFlights:0,teamSearches:0,soloSearches:0,
  coached:0,learnedCasts:0,trapPlans:0,assistedBuilds:0
})

export function departFamily(w,group,from,to){
  const adult=group.find(p=>w.time-p.born>=18*yearHours(w))
  if(!adult)return false
  const returning=!adult.stay || adult.stay.home===to.id
  const trip={from:from.id,to:to.id,x:to.x,z:to.z,at:w.time,returning,
    leader:adult.id,ids:group.map(p=>p.id)}
  w.passages.push(trip)
  for(const p of group){
    p.passage=true
    p.settling=true
    p.path=p.dest=p.work=p.bed=p.hunting=null
  }
  // Food remains finite. An empty store cannot finance the crossing.
  const days=Math.min(4,group.length*(.5+returnSteps(to,from)/(1.65*DAY)))
  if(!adult.provisions && dist(adult,from)<=6 && from.food>0){
    adult.provisions=withdraw(from,Math.floor(days*dayFood))
    adult.rations=totalKcal(adult.provisions)/dayFood
    w.crossing.packedKcal+=totalKcal(adult.provisions)
  }
  w.crossing.departures++
  return true
}

// An infant born en route still belongs to the source until the party
// arrives. Admission and turnback must include the child in the same trip.
export function attachNewborn(w,mother,child){
  const trip=w.passages.find(t=>t.ids.includes(mother.id))
  if(!trip || trip.from!==child.tribe || trip.ids.includes(child.id))
    throw Error('Invalid family passage at birth')
  trip.ids.push(child.id)
  child.passage=true
  child.settling=true
}

export function travelFamilies(w,changeHome,log){
  for(const t of [...w.passages]){
    const members=t.ids.map(id=>w.people[id]).filter(p=>p && !p.died && p.passage)
    const from=w.tribes[t.from],to=w.tribes[t.to],leader=w.people[t.leader]
    const arrived=members.every(p=>dist(p,t)<=4 && clearPath(p,t))
    const cancel=!members.includes(leader) || w.time-t.at>3*DAY ||
      (arrived && (!to.size || to.closed!=null || to.relocation ||
        to.x!==t.x || to.z!==t.z || to.size+members.length>18))
    if(!arrived && !cancel)continue
    for(const p of members){
      delete p.passage
      if(cancel){
        if(!t.returning)delete p.stay
        p.settling=true
        p.path=null
        continue
      }
      changeHome(w,p,to)
      p.settling=false
      if(t.returning){delete p.stay;p.lastStay=w.time}
      else if(p.stay?.seasonal){
        p.stay.arrived=w.time
        w.winter.stats.guestArrivals++
      }
      if(p.provisions)returnRations(to,p)
    }
    w.passages.splice(w.passages.indexOf(t),1)
    if(cancel){w.crossing.turnbacks++;continue}
    w.crossing.arrivals++
    w.movements.push({at:w.time,kind:'migration',from:t.from,to:t.to,start:t.at,ids:members.map(p=>p.id)})
    log(w,leader,leader.name+' reached '+to.name+' from '+from.name,'migration')
  }
}

// Regroup before moving on. An adult can carry one nearby young child.
// The load is charged on the next measured walking leg.
export function travelStep(w,p){
  const t=w.passages.find(t=>t.ids.includes(p.id))
  if(!t)return
  const adult=w.people[t.leader]
  const young=w.time-p.born<3*yearHours(w)
  p.action='settle'
  p.reason='Travelling with family'
  if(p!==adult){
    if(!adult.died && dist(p,adult)>.5 && !young)move(p,adult,1.65)
    if(young && dist(p,adult)<=2){p.energy=80;p.action='infant'}
    return
  }
  const children=t.ids.map(i=>w.people[i]).filter(q=>q!==p && !q.died)
  const lag=children.find(q=>dist(q,p)>2 || !clearPath(p,q))
  const infant=children.find(q=>w.time-q.born<3*yearHours(w))
  if(lag)move(p,lag,1.65)
  else if(dist(p,t)>2)move(p,t,children.length?1.5:2)
  if(infant && !lag){
    infant.x=p.x
    infant.z=p.z
    infant.path=null
    p.carriedMass=infant.body.mass
    w.crossing.carriedHours++
  }
}

export function roadMeal(w,p,c){
  const t=w.passages.find(t=>t.ids.includes(p.id))
  const adult=t && w.people[t.leader]
  if(!adult || adult.died || !adult.rations || !clearPath(p,adult))return
  const before=totalKcal(adult.provisions)
  if(p!==adult)trailMeal(w,p,adult)
  else if(p.hunger>45)eat(c,p,true)
  w.crossing.onRoadKcal+=before-totalKcal(adult.provisions)
}
