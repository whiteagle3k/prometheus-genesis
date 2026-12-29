import {hostRisk,scoutBank,surveyedSite,settleCell} from './settlement.mjs'
import {canSplit,packStores} from './corridor.mjs'
// The wider territory is a finite pair of adjacent river corridors.
// Outside bands have the same age, reproduction, food and death processes.
// Only the central window has an explicit river stock and game ledger.
import {gift} from './fieldDiet.mjs'
import {dist,rand} from '../src/island.js'
import {walkKm} from '../src/riverAccess.js'
import {addNeighbours,moveFamily,age} from './weeklyFamilies.mjs'

const spacing=12
export function configurePanel(w,{adaptive=true,gatherings=true,extra=[],legacyBirths=false}={}){
  if(!w.weekly || w.weekly.panel)throw Error('Expected a new weekly continuation')
  if(extra.length && (!w.weekly.externalFounders || extra.length!==3))
    throw Error('Expected the original neighbours and three additional pairs')
  w.weekly.adaptiveKin=adaptive
  w.weekly.panel={gatherings,expanded:extra.length>0,seed:(w.origin^0x64bf97)>>>0}
  Object.assign(w.weekly.stats,{observedBirths:0,sumF:0,doubleBirths:0,elevatedUnions:0,
    gatherings:0,guests:0,assemblyUnions:0,knowledge:0,drives:0,deer:0,meetingCost:0,
    crisisWeeks:0,resettlements:0,surveys:0,extensions:0,outerMoves:0,returnsToWindow:0})
  if(!extra.length)return
  const mark=depth=>{
    for(const c of w.camps.slice(-2)){
      c.depth=depth
      c.x=Math.sign(c.x)*(148+(depth-1)*spacing/w.region.km)
    }
  }
  mark(1)
  for(const [i,source] of extra.entries()){
    addNeighbours(w,source,{legacyBirths})
    mark(i+2)
  }
}

export function linkDistance(w,a,b){
  if(!a.outside && !b.outside)return walkKm(w,a,b)
  if(a.outside && b.outside){
    if(w.weekly.landscape){
      if(Math.sign(a.x)!==Math.sign(b.x))return Infinity
      const steps=Math.hypot(a.column-b.column,a.lateral-b.lateral)
      return steps>0 && steps<=2?spacing*steps:Infinity
    }
    const steps=Math.abs(a.depth-b.depth)
    if(!w.weekly.panel?.expanded || Math.sign(a.x)!==Math.sign(b.x) ||
       (steps!==1 && !(w.weekly.corridor?.mobile && steps===2)))return Infinity
    return spacing*steps
  }
  if((a.depth??b.depth??1)>1)return Infinity
  return dist(a,b)*w.region.km+3
}

function teach(w,from,to){
  const teacher=from.adults.find(p=>p.banks && Object.values(p.banks).some(b=>w.time>=b.at && w.time-b.at<8760))
  if(!teacher)return
  const [id,note]=Object.entries(teacher.banks).filter(([,b])=>w.time>=b.at && w.time-b.at<8760)
    .sort((a,b)=>b[1].at-a[1].at)[0]
  const pupil=to.adults.find(p=>!(p.banks?.[id]?.at>=note.at))
  if(!pupil)return
  ;(pupil.banks??={})[id]={...note,taught:true}
  w.weekly.stats.knowledge++
}

// Two summer/autumn opportunities per year. Delegates pay outward and
// return travel plus time at the meeting. No guaranteed rendezvous or kill.
export function assemble(w,rows,links,week){
  const {panel,stats}=w.weekly
  if(!panel?.gatherings)return
  // A spring rendezvous follows winter. Invite neighbours who can pay
  // their own way, including bands that missed both warm-season meetings.
  const spring=w.weekly.reunion && w.quarter%4===0 && week===9
  const extra=w.weekly.rounds && ((w.quarter%4===0 && week===3) || (w.quarter%4===2 && week===10))
  if(!spring && !extra && (week!==5 || ![1,2].includes(w.quarter%4)))return
  const away=new Set(w.weekly.relief?.trips.map(t=>t.from))
  const available=rows.filter(r=>!away.has(r.i) && r.adults.length && r.balance>r.need &&
    (!spring || !r.c.outside) && ![...links.keys()].some(k=>k.startsWith(r.i+'/')))
  if(extra){
    // Prioritise camps with an unpartnered adult. Eligibility and kin
    // are still checked in familyWeek after the delegates have travelled.
    const waiting=r=>r.adults.some(p=>p.unpairedSince!=null)
    available.sort((a,b)=>Number(waiting(b))-Number(waiting(a)))
    links.extra=true
  }
  if(spring)available.sort((a,b)=>(b.c.isolated??0)-(a.c.isolated??0))
  const busy=new Set()
  links.assembly=new Set()
  for(const h of available){
    if(busy.has(h.i))continue
    const party=[{r:h,km:0,cost:1}]
    for(const r of available){
      if(r===h || busy.has(r.i))continue
      const route=r.c.routes[h.i]
      if(!route || route.x!==h.c.x || route.z!==h.c.z || w.quarter-route.at>4 ||
         w.social.ties[r.i+'/'+h.i]?.hostile>w.quarter || w.social.ties[h.i+'/'+r.i]?.hostile>w.quarter)continue
      const km=linkDistance(w,r.c,h.c)
      const cost=1+2*km/(3.5*8)
      if(km>25 || cost>(r.schedule?.days.length??r.span) || r.balance<cost)continue
      party.push({r,km,cost})
      if(party.length===4)break
    }
    if(party.length<2)continue
    if(extra){
      w.weekly.rounds.meetings++
      w.weekly.rounds.contacts+=party.length-1
    }
    stats.gatherings++
    if(spring)w.weekly.reunion.spring++
    stats.guests+=party.length-1
    for(const {r,cost,km} of party){
      busy.add(r.i)
      r.balance-=cost
      stats.meetingCost+=cost
      for(const other of party){
        if(other.r===r)continue
        const k=r.i+'/'+other.r.i
        if(w.weekly.reunion){
          const c=other.r.c
          r.c.routes[other.r.i]={x:c.x,z:c.z,at:w.quarter,seen:w.weekly.weeks,spare:other.r.balance>2*other.r.need}
        }
        links.set(k,km+other.km)
        links.assembly.add(k)
        teach(w,r,other.r)
      }
    }
    if(h.c.outside || party.length<3 || !w.stocks[0])continue
    stats.drives++
    if(rand(panel)>=.2*Math.min(1,w.stocks[0]/Math.max(1,w.baseline[0])))continue
    w.stocks[0]--
    stats.deer++
    // Same carcass accounting as the seasonal red deer harvest. Split once.
    const measured=w.weekly.logistics?w.weekly.calibration.perKill:null
    const landed=measured==null?.55*h.days:measured/2400
    for(const {r} of party){
      if(w.weekly.field)gift(r,landed/party.length)
      r.balance+=landed/party.length
    }
  }
}

// Only discretionary frontier moves. Changing residence to form a union
// remains possible. Evaluate the observed destination after a paid survey.
export function worthMoving(w,c,target,party,here,there,km){
  const gap=c.lastGap??0
  if(gap<.2 && party.some(p=>w.time-p.movedAt<8760))return false
  // Compare expected improvement over the next quarter to person-days
  // lost moving. Capacity is a local potential, not a promise of harvest.
  const stress=(n,site)=>{
    const capacity=w.weekly?.rangeStudy?.active ? site.support??site.potential : site.potential
    return Math.max(site.lastGap??0,1-capacity/Math.max(1,n))
  }
  const gain=stress(here,c)-stress(there+party.length,target)
  return gain*91>km/(1.7*8)
}

// Explore at a season boundary, leaving no unbudgeted part-week residents.
// A visit records actual conditions. New land is unoccupied until a household
// physically moves. Historical policies stop at six surveyed sites per side.
export function resettle(w){
  if(!w.weekly.panel?.expanded)return
  const {stats,panel,rangeStudy,corridor,landscape}=w.weekly
  const expanding=rangeStudy?.active
  const bands=w.camps.map((c,i)=>w.people.filter(p=>p.tribe===i))
  const busy=new Set()
  if(corridor?.mobile){
    for(const t of w.weekly.relief.trips)busy.add(t.from)
    for(const [i,band] of bands.entries()){
      const c=w.camps[i]
      if(band.length || !c.outside)continue
      // An abandoned hearth has no resident workforce to measure.
      delete c.survey
      delete c.support
      delete c.pressure
      delete c.capacityHistory
      c.lastGap=0
    }
  }
  w.weekly.basin?.join?.(bands,busy)
  for(const [i,band] of bands.entries()){
    const c=w.camps[i]
    if(busy.has(i) || !band.length || c.cost>0)continue
    const extended=c.outside && (expanding || c.depth<6) && !w.camps.some(t=>t.outside && t.depth>c.depth && t.x*c.x>0)
    const pressure=expanding && c.pressure && band.length>=6
    if(!pressure && band.length<=13 && c.lastGap<.06 && !(c.outside && c.depth===1 && band.length>=8))continue
    if(!pressure && panel.selective && band.length<=c.potential && c.lastGap<.06)continue
    const eligible=p=>age(w,p)>=18 && age(w,p)<55 && p.energy>45
    const couple=expanding && band.find(p=>eligible(p) && band.some(q=>q.id===p.partner && eligible(q)))
    const mover=couple || band.find(eligible)
    if(!mover)continue
    const mate=band.find(p=>p.id===mover.partner)
    const carers=mate?[mover,mate]:[mover]
    const party=carers.concat(band.filter(p=>age(w,p)<12 && carers.some(q=>q.id===(p.carer??p.parents[0]))))
    const options=[]
    for(let j=0;j<bands.length;j++){
      const d=w.camps[j]
      if(i===j || busy.has(j) || !(c.outside || d.outside))continue
      const km=linkDistance(w,c,d)
      if(km>25 || (corridor && c.outside && d.outside && km>spacing))continue
      const note=c.routes[j]
      if(bands[j].length && !(note?.spare && w.weekly.weeks-note.seen<=6 &&
         note.x===d.x && note.z===d.z))continue
      if(!bands[j].length && !d.outside && !note)continue
      if(landscape){
        // Empty exterior sites require a survey, including abandoned camps.
        if(!bands[j].length && d.outside)continue
        if(!bands[j].length && (note.x!==d.x || note.z!==d.z || w.quarter-note.at>4))continue
        if(bands[j].length && hostRisk(w,d,bands[j].concat(party))>hostRisk(w,c,band)){
          landscape.avoided++
          continue
        }
      }
      options.push({j,km})
    }
    if(landscape && c.outside && couple && band.length>=8){
      const surveyed=surveyedSite(w,c,party)
      if(surveyed && !busy.has(surveyed.j))options.push(surveyed)
      if(!surveyed && !c.survey){
        scoutBank(w,c,band)
        if(c.survey)continue
      }
    }
    if(!landscape && extended && (expanding ? couple && band.length>=8 : band.length>=14))options.push({j:-1,km:spacing})
    if(!options.length)continue
    const {j,km,surveyed,target:plot}=options[Math.floor(rand(panel)*options.length)]
    if(!surveyed){
      c.cost+=2*km/(3.5*8)
      stats.surveys++
    }
    let to=j
    if(j===-1 && !surveyed){
      to=w.camps.length
      // New catchments have a finite seasonal production ceiling and
      // start empty. Do not copy the parent site's cargo, food or memory.
      const source=expanding?{outside:true,z:c.z,review:w.quarter}:c
      w.camps.push({...source,x:c.x+Math.sign(c.x)*spacing/w.region.km,depth:c.depth+1,
        potential:8+8*rand(expanding?rangeStudy.terrain:panel),store:0,dried:0,stock:0,preserved:0,routes:{},cost:0,lastGap:0})
      stats.extensions++
    }
    const target=plot??w.camps[to]
    const size=party.length
    const there=bands[to]?.length??0
    if(there+size>target.potential || band.length-size<3 || (there===0 && !mate) ||
       (there>0 && target.lastGap>0))continue
    if(corridor?.mobile && !canSplit(band,party,eligible)){
      corridor.refused++
      continue
    }
    if(panel.selective && !worthMoving(w,c,target,party,band.length,there,km)){
      stats.declined=(stats.declined??0)+1
      continue
    }
    if(surveyed && j<0)to=settleCell(w,target)
    if(rangeStudy){
      if(pressure)rangeStudy.pressureMoves++
      if(target.depth>4){
        rangeStudy.maxDepth=Math.max(rangeStudy.maxDepth,target.depth)
        rangeStudy.firstExpansion??=Math.ceil((w.time-8)/8760)
        if(!target.occupiedByStudy){
          target.occupiedByStudy=true
          rangeStudy.opens++
        }
      }
    }
    if(corridor?.mobile){
      packStores(w,c,target,size,carers.filter(eligible).length,band.length)
      if(!there && target.depth>4)corridor.foundings++
    }
    for(const p of carers)moveFamily(w,p,to,km,'resettlement')
    target.routes[i]={at:w.quarter,x:c.x,z:c.z}
    c.routes[to]={at:w.quarter,x:target.x,z:target.z}
    busy.add(i)
    busy.add(to)
    stats.resettlements++
    if(!target.outside && !there)stats.returnsToWindow++
    if(target.depth>1)stats.outerMoves++
  }
}
