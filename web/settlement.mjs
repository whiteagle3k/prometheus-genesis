// Opt-in continuation for the millennium study. All food is in 2,400 kcal
// rations. A scout returns information only. Harvest remains a weekly action.
import {familyBudget} from './weeklyCalibration.mjs'
import {rand} from '../src/island.js'

export const stepKm=12
const sum=a=>a.reduce((s,n)=>s+n,0)
const offsets=[[1,0],[0,1],[0,-1],[-1,0]]
const yearsHeld=[1,4,2] // plant, game, fish stock scenarios
const days=[92,92,91,90]

export function startLandscape(w,policy='after'){
  if(w.weekly.landscape || !w.weekly.rangeStudy?.residence)throw Error('Expected residence control')
  w.weekly.landscape={policy,scouts:0,passes:0,declines:0,rerouted:0,avoided:0,
    opening:[0,0,0],grown:[0,0,0],unmet:[0,0,0]}
  for(const c of w.camps)if(c.outside){
    c.column=c.depth
    c.lateral=0
    openHabitat(w,c)
  }
}

function openHabitat(w,c){
  const {corridor,landscape}=w.weekly
  // The unexploited stock scales with potential. New cells are never
  // recreated, even when no household has lived there for many years.
  c.capacity=yearsHeld.map((years,k)=>years*sum(corridor.fit.map(f=>
    Math.min(20,f.peak*c.potential/12)*f.days*f.mix[k])))
  c.wild=c.capacity.slice()
  w.weekly.basin?.init(c)
  c.wild.forEach((v,k)=>landscape.opening[k]+=v)
}

export function renewHabitat(w,weather,supply){
  const {corridor,landscape}=w.weekly
  const f=corridor.fit[w.quarter%4]
  for(const c of w.camps)if(c.outside){
    for(let k=0;k<3;k++){
      const cap=c.capacity[k]
      if(!cap || (k===0 && w.weekly.basin))continue
      // Regrowth also runs on vacant plots. Scarcity reduces local
      // recruitment. A residual share models seed banks and recolonisation.
      const share=c.wild[k]/cap
      const flow=f.days*f.mix[k]*Math.min(20,f.peak*c.potential/12)
      // Sensitivity run only. Treat positive central plant production
      // per square km as a ceiling. Preserve the seasonal profile, with
      // an optimistic assumption of no subsequent field losses.
      let replacement=flow*(.25+.75*share)*.65
      if(k===0 && landscape.policy==='area'){
        const perYear=landscape.netPlant??(sum(w.weekly.catchment.productivity)/2400*stepKm**2)
        replacement=perYear*flow/cap
        if(w.weekly.trial?.renew){
          w.weekly.trial.renew(w,c,w.quarter%4,replacement,weather*supply)
          continue
        }
      }
      const gain=Math.min(cap-c.wild[k],replacement*weather*supply)
      c.wild[k]+=gain
      landscape.grown[k]+=gain
    }
  }
}

export function takeWild(w,c,k,request){
  if(w.weekly.landscape.policy==='mobility')return request
  const cap=c.capacity[k]
  const available=cap?c.wild[k]/cap:0
  // A sparse patch lowers the encounter rate before it is empty.
  const got=Math.min(c.wild[k],request*Math.min(1,2*available))
  w.weekly.landscape.unmet[k]+=request-got
  c.wild[k]-=got
  return got
}

export function habitatCensus(w){
  const {corridor,landscape}=w.weekly
  const standing=[0,0,0]
  let lateralPeople=0
  for(const c of w.camps)if(c.outside)c.wild.forEach((v,k)=>{
    if(!(v>=0 && v<=c.capacity[k]+1e-8))throw Error('Invalid wild stock')
    standing[k]+=v
  })
  for(const p of w.people)if(w.camps[p.tribe].lateral)lateralPeople++
  for(let k=0;k<3;k++){
    // In a continuous valley the field ledger includes both banks.
    if(k===0 && w.weekly.basin?.shared)continue
    const removed=landscape.policy==='mobility'?0:(corridor?.harvest[k]??0)
    const error=landscape.opening[k]+landscape.grown[k]-removed-standing[k]-(k===0?landscape.shed??0:0)
    if(!(Math.abs(error)<.001))throw Error('Unbalanced wild stock')
  }
  return {...landscape,opening:landscape.opening.slice(),grown:landscape.grown.slice(),
    unmet:landscape.unmet.slice(),standing,lateralPeople}
}

// Derive capacity from the last observation of this season at this
// hearth. No access to future weather, a neighbour's unseen land or births.
function support(w,c,q){
  const h=c.capacityHistory
  const past=h?.x===c.x && h.z===c.z?h.quarters[q]:null
  const recent=c.support??c.potential
  if(!past || w.quarter-past.at>4 || !(past.need>0 && past.days>0))return recent
  const measured=Math.max(0,past.net/past.days)*past.residents/past.need
  return Math.min(c.potential*1.1,(measured+recent)/2)
}

export function hostRisk(w,c,group){
  const need=sum(familyBudget(w,group).map(v=>v.food))/2400
  const cover=((c.stock??0)+(c.preserved??0))/Math.max(.001,need)
  const n=group.length
  const forecast=Math.min(18,support(w,c,(w.quarter+1)%4))
  const short=Math.max(0,1-cover/7)
  return Math.max(0,n-forecast)+short+n*Math.max(0,c.lastGap??0)
}

export function seasonalEstimate(w,estimate,q){
  const effort=w.weekly.catchment.effort
  return estimate*effort[q].rate/(sum(effort.map(f=>f.rate))/4)
}

// An exterior camp can scout one adjacent square per season. Grid centres
// are fixed by seed and coordinates, independent of discovery order.
export function cellAt(w,side,column,lateral){
  if(column<1 || column>9 || Math.abs(lateral)>2)return null
  const seed=w.origin^Math.imul(side*column,0x9e3779b1)^Math.imul(lateral+7,0x85ebca6b)
  const rng={seed:seed>>>0}
  for(let i=0;i<5;i++)rand(rng)
  return {outside:true,column,lateral,depth:4+Math.hypot(Math.max(0,column-4),lateral),
    x:side*(148+(column-1)*stepKm/w.region.km),z:lateral*stepKm/w.region.km,
    potential:8+8*rand(rng),review:w.quarter,store:0,dried:0,stock:0,preserved:0,
    routes:{},cost:0,lastGap:0}
}

export function scoutBank(w,c,band){
  const {stats,rangeStudy,landscape,corridor}=w.weekly
  const occupied=new Set(w.people.map(p=>p.tribe))
  const choices=[]
  const side=Math.sign(c.x)
  for(const [dx,dz] of offsets){
    const column=c.column+dx,lateral=c.lateral+dz
    const j=w.camps.findIndex(t=>t.column===column && t.lateral===lateral && Math.sign(t.x)===side)
    if(occupied.has(j))continue
    const target=j<0?cellAt(w,side,column,lateral):w.camps[j]
    if(target)choices.push({j,target})
  }
  if(!choices.length)return
  const {j,target}=choices[Math.floor(rand(rangeStudy.terrain)*choices.length)]
  const q=(w.quarter+1)%4
  const f=corridor.fit[q]
  const fraction=sum(f.mix.map((v,k)=>v*(k===0 && w.weekly.basin?.shared?
    w.weekly.basin.survey(target):!target.wild?1:target.capacity[k]?
    Math.min(1,2*target.wild[k]/target.capacity[k]):0)))
  const estimate=Math.min(20,f.peak*target.potential/12)*fraction*(.8+.4*rand(rangeStudy.terrain))
  // Assign to an adult in the source camp. The paid round trip takes
  // place during the next quarter. Departure requires a later review.
  const scout=band.find(p=>w.time-p.born>=18*8760 && p.energy>45)
  if(!scout)return
  c.cost+=2*stepKm/(3.5*8)
  stats.surveys++
  landscape.scouts++
  c.survey={at:w.quarter,scout:scout.id,target:j<0?target:null,j,estimate,season:q}
}

// An independent group may have settled the same cell in the meantime.
export function surveyedSite(w,c,party){
  const r=c.survey
  if(!r || w.quarter<=r.at || c.cost>0)return
  delete c.survey
  if(w.quarter-r.at>4 || !w.people.some(p=>p.id===r.scout && w.camps[p.tribe]===c))return
  const target=r.target??w.camps[r.j]
  const j=w.camps.findIndex(t=>t.outside && t.x===target.x && t.z===target.z)
  if(j!==r.j || w.people.some(p=>p.tribe===j))return
  const {corridor,landscape}=w.weekly
  const need=sum(familyBudget(w,party).map(v=>v.food))/2400
  const work=sum(party.map(p=>{
    const a=(w.time-p.born)/8760
    return a<10 || p.energy<=20?0:Math.max(0,(a<16 || a>=55?.58:1)-(p.careWork??0))
  }))
  const q=(w.quarter+1)%4
  const travel=stepKm*party.length/(1.7*8*days[q])
  const ceiling=r.estimate/corridor.fit[r.season].peak
  // Test the arrival season and the following season before committing.
  for(const [i,t] of [q,(q+1)%4].entries()){
    const f=corridor.fit[t]
    const yieldEstimate=Math.min(ceiling*f.peak,(work-(i?0:travel))*(i?f.rate:f.novice))
    if(yieldEstimate<need){
      landscape.declines++
      return
    }
  }
  landscape.passes++
  return {target,j,km:stepKm,surveyed:true}
}

export function settleCell(w,target){
  openHabitat(w,target)
  w.camps.push(target)
  w.weekly.stats.extensions++
  return w.camps.length-1
}
