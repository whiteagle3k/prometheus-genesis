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
