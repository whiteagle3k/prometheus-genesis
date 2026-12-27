// Experiment B. All route lengths are in km. An address is a lead, never
// permission to read a distant inventory. See docs/river-food/camps.md.
import {dist} from './island.js'
import {DAY,season,yearHours} from './species.js'
import {walkKm} from './riverAccess.js'
import {onSiteDays} from './foodOutlook.js'
import {depart} from './encounters.js'

export const corridorKm=20

export function connectCamps(w){
  if(!w.riverAccess || !w.bands?.reports || !w.exchange || !w.seasonalMoves)
    throw Error('Camp networks require a full regional Watch world')
  if(w.campNetwork)return
  w.campNetwork={version:1,scouts:0,lessons:0,recalls:0,invitations:0,early:0,
    splits:0,donations:0,donorRisk:0,followed:0,relief:0,fusions:0}
  for(const c of w.tribes){
    const ranked=sites=>sites.map(t=>[t,walkKm(w,c,t)]).sort((a,b)=>a[1]-b[1])
    for(const [t,km] of ranked(w.tribes.filter(t=>t!==c)).slice(0,2)){
      if(km>corridorKm)break
      ;(c.contacts??={})[t.id]??={x:t.x,z:t.z,at:w.time}
    }
    for(const [s,km] of ranked(w.sites.filter(s=>s.spring && !w.tribes.some(t=>dist(t,s)<14))).slice(0,2))
      if(km<=15 && !c.known.includes(s.index))c.known.push(s.index)
  }
}

export function falling(c){
  return c.outlook?.recent<.9 && c.outlook.strain>=3
}

// A returnee shares one observation each week. Copy the original date and
// season. A lesson cannot refresh an expired report or resurrect the witness.
export function teachRoutes(w,c,group){
  const year=yearHours(w), q=season(w)
  const here=group.filter(p=>!p.died && p.action!=='sleep' && dist(p,c)<5)
  const elders=here.filter(p=>w.time-p.born>=18*year)
  const students=here.filter(p=>w.time-p.born>=8*year && w.time-p.born<18*year)
  if(!elders.length || !students.length)return
  const learner=students[Math.floor(w.time/(7*DAY))%students.length]
  for(const teacher of elders){
    const entries=Object.entries(teacher.banks??{}).filter(([id,n])=>
      n.at<=w.time && w.time-n.at<2*year && seasonAt(w,n.at)===q &&
      !(learner.banks?.[id]?.at>=n.at))
    if(!entries.length)continue
    const [id,n]=entries.sort((a,b)=>b[1].at-a[1].at)[0]
    ;(learner.banks??={})[id]={...n,taught:true}
    w.campNetwork.lessons++
    return
  }
}

export function seasonAt(w,time){
  return season({time,yearDays:w.yearDays})
}

// Review reports on site. One survey at a time, using the ordinary
// provisions, physical walk, scout observations and return-to-hearth path.
export function reviewCamps(w,alive){
  const day=Math.floor(w.time/DAY)
  for(const c of w.tribes){
    if(!c.size || c.closed!=null || c.relocation || c.assembly)continue
    const group=alive.filter(p=>p.tribe===c.id && !p.died)
    if(day%7===0)teachRoutes(w,c,group)
    if(day<4 || day%14!==c.id%14 || c.food<c.size || c.water<3 ||
       group.some(p=>p.errand || p.passage || p.trek))continue
    const adults=group.filter(p=>w.time-p.born>=18*yearHours(w) && p.hp>60 && !p.ill &&
      !p.expedition && !p.stay && !p.load && !p.due && !p.settling && !p.returning &&
      !(p.lactatingUntil>w.time) && p.energy>=40 && p.hunger<50 && dist(p,c)<5)
    if(adults.length<2)continue
    const site=c.known.map(i=>w.sites[i]).filter(s=>s.spring && dist(c,s)>=14 &&
      walkKm(w,c,s)<=15 && !(w.time-c.reports?.[s.index]?.at<45*DAY) &&
      !Object.values(c.contacts??{}).some(r=>dist(r,s)<14))
      .sort((a,b)=>(c.reports?.[a.index]?.at??0)-(c.reports?.[b.index]?.at??0))[0]
    if(!site)continue
    const p=adults.sort((a,b)=>b.genes.curious-a.genes.curious)[0]
    depart(w,p,c,site,false)
    if(p.trek)w.campNetwork.scouts++
  }
}

// Track a donor once per shipment, including any overlapping observation windows.
export function followAid(w){
  for(const c of w.tribes){
    if(!c.aidWindows?.length)continue
    const stock=c.size ? onSiteDays(w,c) : 0
    c.aidWindows=c.aidWindows.filter(until=>{
      if(stock>=1 && until>w.time)return true
      w.campNetwork.followed++
      if(stock<1)w.campNetwork.donorRisk++
      return false
    })
  }
}

// Research arm only. A camp can rearrange today's work but cannot issue a
// harvest or reserve a resource. Every candidate still goes through decide().
export function crisisRoster(w,alive){
  for(const c of w.tribes){
    if(!c.size || c.closed!=null || c.relocation){delete c.response;continue}
    const days=onSiteDays(w,c)
    if(days>=2 || (days>=1 && (c.outlook?.recent??1)>=1)){delete c.response;continue}
    const adults=alive.filter(p=>p.tribe===c.id && w.time-p.born>=16*yearHours(w) &&
      !p.ill && p.hp>=35 && !(p.wound>w.time) && !p.passage && !p.errand && !p.trek &&
      !p.expedition && !p.settling && !p.returning && dist(p,c)*w.region.km<=1)
    if(!adults.length){delete c.response;continue}
    const ranked=adults.slice().sort((a,b)=>b.skills.spear-a.skills.spear)
    const fisher=ranked.find(p=>p.skills.spear>.08)
    const roles={}
    // Diversify the search instead of sending everyone to the same reach.
    for(const p of adults)roles[p.id]=p===fisher?'fish':'forage'
    c.response={roles,at:w.time,days}
    w.reliefStudy.calls++
  }
}

export function crisisChoices(w,p,c,options,local,visible,plan,clear,root){
  const shift=c.response,role=shift?.roles[p.id]
  if(!role || w.time-shift.at>=DAY || p.trek || p.errand || p.expedition ||
     p.ill || p.thirst>=70 || p.stamina<20 || p.energy<20 || p.wound>w.time)return
  if(p.load){
    const home=options.find(o=>o[0]==='home')
    if(home && ['fish','fruit','meat'].includes(p.cargo))home[1]+=1
    return
  }
  if(p.returning || p.hunger>85 && c.food>0)return
  const crisis=w.reliefStudy
  let best,score=0
  for(const g of local??[]){
    if(!g.available || dist(g,p)>=visible || !clear(p,g))continue
    const trip=plan(w,p,c,g)
    if(!trip)continue
    const km=dist(p,g)*w.region.km+walkKm(w,g,c)
    if(km>8)continue
    const competing=g.reliefCamp===c.id && g.reliefUntil>=w.time && g.reliefWorker!==p.id
    const rate=trip.units*trip.kcal/(trip.hours+km/2.8+1)*(competing?.25:1)
    if(rate>score){best=g;score=rate}
  }
  if(best && score>100){
    const forage=options.find(o=>o[0]==='forage')
    const value=(role==='forage'?1.68:1.13)+Math.min(.5,score/3000)
    if(!forage || forage[1]<value || forage[3]?.uid===best.uid){
      const reason=root(best.kind)?'Low stores · dig nearby roots':'Low stores · fill a basket'
      if(forage)forage.splice(1,3,Math.max(value,forage[1]),reason,best)
      else options.push(['forage',value,reason,best])
    }
  }
  for(const o of options){
    if(o[0]==='fish' && o[3]?.available && !o[3].marine && role==='fish')o[1]+=.55
    if(o[0]==='butcher' && o[3]?.available)o[1]+=.65
    if(['invent','study'].includes(o[0]))o[1]*=.25
  }
  crisis.reviews++
}
