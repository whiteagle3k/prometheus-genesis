// Rates are hypotheses for the long projection. See docs/river-food.
import {hostRisk} from './settlement.mjs'
import {recoveryDays,gestationDays} from '../src/demography.js'
import {kinship,kinBarrier,recentBarrier,recentRelation} from './pedigree.mjs'
import {rand,clamp} from '../src/island.js'
import {inheritLoad} from '../src/recessive.js'

export const year=8760
export const age=(w,p)=>(w.time-p.born)/year
export const inside=(w,p)=>!w.camps[p.tribe].outside
export const fertile=(w,p)=>age(w,p)>=18 && age(w,p)<(p.sex?(w.familyCalendar || w.weekly?.ageSchedule?45:41):(w.familyCalendar?54:55))

// Approximate births per continuously paired woman-year after the existing
// 1.7 y recovery and 273 d gestation. Population rates must be checked
// separately because opportunities, nutrition and survival differ.
export function conceptionRate(a){
  return a<35?1:a<40?.4:a<45?.15:0
}

function searchDays(w,m,links,days){
  if(!w.weekly.ageSchedule || m.unpairedSince==null)return days
  // A visit allows some of the previous wait to count toward readiness.
  // No match without a real meeting and the usual pedigree screen.
  const visiting=Object.keys(w.camps[m.tribe].routes??{}).some(i=>links.has(m.tribe+'/'+i))
  return visiting?Math.min(28,days+(w.time-m.unpairedSince)/24):days
}
const genes=({id,genes,alleles,markers,loadVariants,generation,ancestry,denisovan})=>
  ({id,genes,alleles,markers,loadVariants,generation,ancestry,denisovan})

export function closeKin(w,p,q){
  const line=a=>[a.id,...a.parents,...a.parents.flatMap(i=>w.lineage[i]?.[2]??[])]
  const ids=line(p)
  return line(q).some(i=>ids.includes(i))
}

// Diagnostic D drops only the shared-grandparent exclusion. Retain the
// direct line, siblings and avuncular exclusion in every arm.
export function excluded(w,p,q){
  if(w.weekly.recentKin)return recentBarrier(w,p,q)
  if(w.weekly.adaptiveKin)return kinBarrier(w,p,q)
  if(!w.weekly.allowCousins)return closeKin(w,p,q)
  const gp=a=>a.parents.flatMap(i=>w.lineage[i]?.[2]??[])
  return [p.id,...p.parents].some(i=>[q.id,...q.parents,...gp(q)].includes(i)) ||
    [q.id,...q.parents].some(i=>gp(p).includes(i))
}

// Two finite off-map bands. Fresh founder genomes and family identities
// are retained when residents leave or return. No periodic replenishment.
export function addNeighbours(w,source,{legacyBirths=false}={}){
  if(w.setup.geo!=='earth' || source.origin===w.origin)throw Error('Expected independent mainland neighbours')
  const base=w.lineage.length, first=w.camps.length
  for(const sign of [-1,1]){
    w.camps.push({outside:true,x:sign*148,z:0,potential:12,store:0,dried:0,
      review:w.quarter,lastGap:0,routes:{},cost:0})
  }
  const group=source.people.slice(0,24).map(a=>{
    const id=base+a.id, tribe=first+a.tribe, c=w.camps[tribe]
    const p={...genes(a),id,tribe,x:c.x,z:c.z,name:'P'+id,born:w.time+a.born-source.time,
      parents:a.parents.map(i=>base+i),energy:100,hunger:0,thirst:0,hp:100,skill:.5,sex:a.sex}
    if(a.youngest!=null)p.youngest=a.youngest+base
    w.lineage.push([p.id,p.born,p.parents,tribe])
    return p
  })
  // Re-key the founder load. The source cohort has its own local ID space.
  for(const p of group.slice().sort((a,b)=>a.born-b.born)){
    p.loadVariants=inheritLoad(w.origin,p.id,p.parents.map(i=>group[i-base]),0)
  }
  // Later cohorts arrive after prepareFamilies has run. Recover the
  // mother's delivery clock from the remapped children in this cohort.
  if(!legacyBirths)for(const child of group){
    const mother=group[child.parents[0]-base]
    if(mother?.sex && child.born>(mother.lastDelivery??-Infinity))mother.lastDelivery=child.born
  }
  w.people.push(...group)
  w.weekly.externalFounders=(w.weekly.externalFounders??0)+group.length
}

export function prepareFamilies(w,roster){
  const births=new Map()
  for(const [id,born,parents] of w.lineage){
    if(parents.length && born>(births.get(parents[0])??-Infinity))births.set(parents[0],born)
  }
  for(const p of w.people){
    if(births.has(p.id))p.lastDelivery=births.get(p.id)
    if(p.due){
      p.sire=genes(roster[p.mate])
      p.delivery=p.due
      delete p.due
    }
    delete p.nextBirth
  }
}

function household(w,p){
  const extended=w.weekly.trial?.referrals
  return [p,...w.people.filter(q=>q!==p && q.tribe===p.tribe && age(w,q)<(extended?16:12) &&
    (q.carer??(extended?q.guardian:null)??q.parents[0])===p.id)]
}

// Exploratory closed replay. Prefer the less crowded host when a move
// would exceed observed support or use up the seven-day sharing buffer.
// No extra random draw, free food, border crossing or guaranteed union.
export function chooseResidence(w,m,f,coin){
  const first=coin?m:f,second=coin?f:m
  function pressure(host,mover){
    const c=w.camps[host.tribe]
    const after=w.people.filter(p=>p.tribe===host.tribe).length+household(w,mover).length
    const support=Math.min(18,c.support??c.potential)
    const days=(c.stock+c.preserved)/after
    return Math.max(0,after-support)+Math.max(0,1-days/7)
  }
  const previous=pressure(second,first)<pressure(first,second)?!coin:coin
  const study=w.weekly?.landscape
  if(!study)return previous
  const risk=(host,mover)=>hostRisk(w,w.camps[host.tribe],
    w.people.filter(p=>p.tribe===host.tribe).concat(household(w,mover)))
  const maternal=risk(m,f),paternal=risk(f,m)
  const stay=maternal===paternal?previous:maternal<paternal
  if(stay!==previous)study.rerouted++
  return stay
}

// Transfer a household only after physical contact. No population change
// for the combined region. Children follow their assigned carer.
export function moveFamily(w,p,to,km,reason='union'){
  const from=p.tribe, target=w.camps[to]
  if(from===to)return
  const party=household(w,p)
  if(w.weekly.trial?.referrals && reason==='union')w.weekly.trial.stats.relativesMoved+=party.length-1
  target.cost+=party.length*km/1.7/8
  for(const q of party){
    if(w.weekly.panel?.selective)q.movedAt=w.time
    if(inside(w,q)===!!target.outside){
      const key=target.outside?'departures':'arrivals'
      w.weekly.stats[key]++
      w.onCrossing?.({hour:w.time,person:q.id,from,to,kind:key,km,
        ...(w.weekly.panel?.recordReasons ? {reason} : {})})
    }
    Object.assign(q,{tribe:to,x:target.x,z:target.z})
    w.counts.relocations++
  }
  if(reason==='union')w.onUnionArrival?.(from,to,party.length)
  else w.onSettlement?.(from,to,party.length)
}

// A carer spends productive time. The 43% share is a comparative care
// estimate. It is not a reduction in a child's caloric requirement.
export function arrangeCare(w,band){
  let cost=0
  const active=band.filter(p=>age(w,p)>=16 && p.energy>20)
  for(const child of band){
    const years=age(w,child)
    if(years>=12)continue
    const parent=active.find(p=>p.id===child.parents[0])??active.find(p=>p.id===child.parents[1])
    const helpers=active.filter(p=>p!==parent)
    const carer=parent??helpers.find(p=>p.id===child.carer)??helpers.find(p=>closeKin(w,p,child))??helpers[0]
    if(!parent && carer && carer.id!==child.carer && inside(w,child))w.weekly.stats.fosterPlacements++
    child.carer=carer?.id??null
    if(!carer){child.uncared=true;continue}
    child.uncared=false
    const attention=years<3?.16:years<6?.07:.025
    cost+=attention
    if(parent && helpers.length){
      const helper=helpers.find(p=>age(w,p)>=50)??helpers[0]
      helper.careWork=(helper.careWork??0)+attention*.43
      parent.careWork=(parent.careWork??0)+attention*.57
    }else carer.careWork=(carer.careWork??0)+attention
  }
  return cost
}

// Track intervals only for births since handoff following a child still
// alive at the next delivery. Population movements do not erase parentage.
function recordSpacing(w,m){
  const s=w.weekly.rangeStudy
  if(m.priorStudyChild!=null && !w.lineage[m.priorStudyChild][4]){
    s.months+=(w.time-m.lastDelivery)*12/8760
    s.intervals++
  }
  m.priorStudyChild=w.people.at(-1).id
}

export function familyWeek(w,links,days,newborn){
  const {stats}=w.weekly, people=new Map(w.people.map(p=>[p.id,p]))
  for(const p of w.people){
    if(p.partner==null)continue
    const q=people.get(p.partner)
    if(!q || q.tribe!==p.tribe || q.partner!==p.id){
      delete p.partner
      p.seekAfter=w.time+90*24
    }
  }
  if(w.weekly.adaptiveKin)for(const p of w.people){
    if(fertile(w,p) && p.partner==null && !(p.seekAfter>w.time))p.unpairedSince??=w.time
    else delete p.unpairedSince
  }
  // Classify each hearth before this meeting, so a new union or a birth
  // cannot move the same opportunity into another size category.
  const totals=w.weekly.field?.totals
  const small=new Set()
  if(totals){
    const sizes=new Map(),female=new Set()
    for(const p of w.people)if(inside(w,p)){
      sizes.set(p.tribe,(sizes.get(p.tribe)??0)+1)
      if(p.sex && fertile(w,p))female.add(p.tribe)
    }
    for(const [i,n] of sizes)if(n<=8){
      small.add(i)
      totals.smallDays+=days
      if(!female.has(i))totals.smallEmpty+=days
    }
  }
  const men=w.people.filter(p=>!p.sex && fertile(w,p))
  for(const m of w.people.slice()){
    if(!m.sex)continue
    if(m.delivery){
      if(m.delivery>w.time)continue
      newborn(w,m,m.sire)
      w.onNewborn?.(w.people.at(-1))
      if(w.weekly.rangeStudy)recordSpacing(w,m)
      delete m.nextBirth
      if(inside(w,m)){
        w.onLocalBirth?.(m,w.people.at(-1))
        if(w.weekly.panel){
          const child=w.people.at(-1)
          stats.observedBirths++
          if(!w.weekly.archipelago)stats.sumF+=kinship(w,m.id,m.sire.id)
          if(child.loadVariants.double.length)stats.doubleBirths++
        }
        if(m.lastDelivery==null){
          if(m.born>=w.weekly.start){
            stats.cohortFirst++
            stats.cohortAges+=age(w,m)
          }
          stats.firstBirths++
          stats.firstAges+=age(w,m)
        }else if(m.lastDelivery>=w.weekly.start){
          stats.intervals++
          stats.months+=(w.time-m.lastDelivery)*12/year
        }
      }else stats.externalBirths++
      if(w.familyCalendar)m.nextChild=w.time+24*recoveryDays
      m.lastDelivery=w.time
      delete m.sire
      delete m.delivery
      continue
    }
    if(!fertile(w,m) || m.seekAfter>w.time)continue
    const tiny=small.has(m.tribe)
    if(inside(w,m)){
      if(tiny){
        totals.smallEligible+=days
        if(m.partner!=null)totals.smallPaired+=days
      }
      stats.eligibleDays+=days
      if(m.partner!=null)stats.pairedDays+=days
      else{
        const free=men.filter(f=>f.partner==null && !(f.seekAfter>w.time))
        if(!free.length){
          stats.unmatchedDays+=days
          if(tiny)totals.smallFree+=days
        }
        else{
          const possible=free.filter(f=>!excluded(w,m,f))
          if(!possible.length){
            stats.kinBlockedDays+=days
            if(tiny)totals.smallKin+=days
          }else if(!possible.some(f=>f.tribe===m.tribe || links.has(m.tribe+'/'+f.tribe))){
            stats.remoteDays+=days
            if(tiny)totals.smallRemote+=days
          }
        }
      }
    }
    if(m.partner==null && rand(w.weekly)<1-Math.exp(-searchDays(w,m,links,days)/56)){
      const options=men.filter(f=>f.partner==null && !(f.seekAfter>w.time) &&
        (m.tribe===f.tribe || links.has(m.tribe+'/'+f.tribe)) && !excluded(w,m,f))
      if(!options.length)continue
      // The social rule recognizes recent family links only. It cannot
      // rank otherwise eligible partners by their entire hidden pedigree.
      const risks=w.weekly.recentKin?options.map(f=>Number(recentRelation(w,m,f)==='cousin')):
        w.weekly.adaptiveKin?options.map(f=>kinship(w,m.id,f.id)):null
      const pool=risks?options.filter((f,i)=>risks[i]===Math.min(...risks)):options
      const f=pool[Math.floor(rand(w.weekly)*pool.length)]
      if(w.weekly.panel && m.tribe!==f.tribe && links.assembly?.has(m.tribe+'/'+f.tribe)){
        stats.assemblyUnions++
        if(links.extra)w.weekly.rounds.unions++
      }
      if(f.tribe!==m.tribe){
        if(links.referrals?.has(m.tribe+'/'+f.tribe))w.weekly.trial.stats.referralUnions++
        w.onUnionMove?.(m,f)
        const km=links.get(m.tribe+'/'+f.tribe)
        const coin=rand(w.weekly)<.5
        const stay=w.weekly.rangeStudy?.residence?chooseResidence(w,m,f,coin):coin
        if(coin!==stay)w.weekly.rangeStudy.redirects++
        if(stay)moveFamily(w,f,m.tribe,km)
        else moveFamily(w,m,f.tribe,km)
      }
      if(inside(w,m)){
        stats.unions++
        if(w.weekly.panel && !w.weekly.archipelago && kinship(w,m.id,f.id)>=1/16)stats.elevatedUnions++
        if(m.paired || f.paired)stats.newUnions++
      }
      w.onNewPair?.(m,f)
      m.partner=f.id
      f.partner=m.id
      m.paired=f.paired=true
    }
    const mate=people.get(m.partner)
    const tracked=w.weekly.field && inside(w,m) ? w.weekly.field.totals : null
    if(!mate)continue
    if(!fertile(w,mate)){if(tracked)tracked.partnerAge+=days;continue}
    if(w.familyCalendar ? m.nextChild>w.time : w.time-m.lastDelivery<1.7*year){if(tracked)tracked.cooldown+=days;continue}
    const nutrition=clamp(1-m.hunger/100)*clamp(1-mate.hunger/150)
    const rate=w.weekly.ageSchedule?conceptionRate(age(w,m)):1
    const chance=w.familyCalendar ? (m.windowChance??0) : 1-Math.exp(-days/365*nutrition*rate)
    if(tracked){
      tracked.exposed+=days
      tracked.nutrition+=days*nutrition
      tracked.opportunity+=chance
    }
    if(rand(w.weekly)<chance){
      if(tracked)tracked.starts++
      if(tiny)totals.smallStarts++
      m.delivery=w.time+(w.familyCalendar?gestationDays:273)*24
      m.sire=genes(mate)
    }
  }
}
