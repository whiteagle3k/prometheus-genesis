// Research-only mainland extension. Seasonal harvest opportunities are
// measured in edible 2,400 kcal rations. They are never pantry inventory.
import {takeWild} from './settlement.mjs'
import {carryLots} from './weeklyStores.mjs'

const total=a=>a.reduce((s,n)=>s+n,0)
const quarterDays=[92,92,91,90]
const quantile=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.floor(p*a.length)]

export function fitCorridor(histories,effort){
  if(histories.length!==2 || histories.some(h=>h.length!==366))throw Error('Missing hourly calibration')
  let start=0
  return quarterDays.map((days,q)=>{
    const basket=[0,0,0],peaks=[],weeks=[]
    const {gross,care}=effort[q]
    for(const h of histories){
      for(let i=0;i<13;i++){
        const d=start+7*i,end=i===12?start+days:d+7
        let catchTotal=0
        for(const [j,c] of h[end].camps.entries()){
          const arrived=basket.map((_,k)=>(c[3+k]-(h[d].camps[j]?.[3+k]??0))/2400)
          if(arrived.some(n=>n<0 || !Number.isFinite(n)))throw Error('Invalid food intake')
          arrived.forEach((v,k)=>basket[k]+=v)
          catchTotal+=total(arrived)
          if(total(arrived)>0)peaks.push(total(arrived)/(end-d))
        }
        const work=total(h.slice(d,end).map(r=>r.work))*(gross-care)/gross
        if(work>0)weeks.push(catchTotal/work)
      }
    }
    start+=days
    // Fishing time is included in this mixed food return. Do not assign
    // another full day to hunting, plants or the central river fishery.
    const rate=total(basket)/(gross-care)
    if(!(rate>0 && Number.isFinite(rate) && weeks.length))throw Error('Invalid seasonal returns')
    return {days,rate,novice:Math.min(rate,quantile(weeks,.25)),
      upper:Math.max(rate,quantile(weeks,.75)),peak:quantile(peaks,.95),
      mix:basket.map(n=>n/total(basket))}
  })
}

export function startCorridor(w,histories,mobile){
  const s=w.weekly
  if(!s.panel.expanded || !s.rangeStudy?.residence || s.corridor)
    throw Error('Expected mainland C at handoff')
  s.corridor={mobile,fit:fitCorridor(histories,s.catchment.effort),
    available:0,unused:0,harvest:[0,0,0],packed:0,foundings:0,refused:0}
}

// New banks start with the low-quartile return for their first occupied
// season. A vacated site keeps its exploitation history. Unused opportunities
// expire at season end. Weather is applied once to effort and once to its cap.
export function addBankFlow(model,k,n){
  const harvest=typeof k==='number',totals=harvest?model.harvest:model
  const offsets=model.roundoff
  if(!offsets){totals[k]+=n;return}
  const inc=n-(offsets[k]??0),next=totals[k]+inc
  offsets[k]=(next-totals[k])-inc
  totals[k]=next
}

export function provisionBank(w,r,work,week){
  const {c,span}=r,model=w.weekly.corridor
  const fit=model.fit[w.quarter%4]
  if(c.bankQuarter!==w.quarter){
    c.bankQuarter=w.quarter
    const cap=Math.min(20,fit.peak*c.potential/12)*r.weatherFactor*r.supply
    c.ceiling=cap
    c.remaining=cap*fit.days
    addBankFlow(model,'available',c.remaining)
    c.learnedAt??=c.depth>4?w.quarter:w.quarter-1
  }
  const short=Math.max(0,1-(c.stock+c.preserved)/(7*Math.max(.001,r.need)))
  const rate=c.learnedAt===w.quarter?fit.novice:fit.rate+short*(fit.upper-fit.rate)
  const amount=Math.max(0,Math.min(c.remaining,c.ceiling*span,rate*work*r.weatherFactor*r.weights[week]*span))
  const parts=fit.mix.map((fraction,i)=>{
    // Shared plots must see all requests before settling any harvest.
    if(i===0 && w.weekly.basin?.shared){
      r.request=amount*fraction
      if(r.carryFactor>1)r.request=Math.min(r.request*r.carryFactor,
        r.request+Math.max(0,Math.min(c.remaining,c.ceiling*span)-amount))
      if(r.dig)r.dig.cap=Math.min(c.remaining,c.ceiling*span)-amount*(1-fraction)
      return 0
    }
    const n=i===0 && w.weekly.basin ? w.weekly.basin.take(c,amount*fraction) :
      w.weekly.landscape?takeWild(w,c,i,amount*fraction):amount*fraction
    addBankFlow(model,i,n)
    return n
  })
  c.remaining-=w.weekly.landscape?total(parts):amount
  r.plants=parts[0]
  r.game=parts[1]/span
  r.bankFish=parts[2]/span
}

export function closeBanks(w,rows){
  const model=w.weekly.corridor
  for(const {c} of rows)if(c.outside && c.bankQuarter===w.quarter){
    addBankFlow(model,'unused',c.remaining)
    c.remaining=0
  }
  if(!(Math.abs(model.available-model.unused-total(model.harvest))<.001))
    throw Error('Unbalanced exterior harvest')
}

// Require two working adults to remain at the source. The
// previous nominal minimum of three people could leave only dependants.
export function canSplit(band,party,eligible){
  return party.length<=band.length/2 && band.filter(p=>!party.includes(p) && eligible(p)).length>=2
}

// Transfer existing stores at the season boundary. The daily stocks and
// seasonal representation are two views of the same three food lots.
export function packStores(w,source,target,party,carriers,residents){
  const days=quarterDays[w.quarter%4]
  const available=source.stock+source.preserved
  if(!(available>0 && carriers>0))return 0
  const load=Math.min(4*carriers,available*party/residents)
  const fraction=load/available
  if(!source.lots || Math.abs(total(source.lots)-available)>1e-6)throw Error('Missing source stores')
  carryLots(source,target,fraction,false)
  for(const c of [source,target]){
    c.stock=c.lots[0]+c.lots[2]
    c.preserved=c.lots[1]
    c.store=c.stock/days
    c.dried=c.preserved/days
  }
  w.weekly.corridor.packed+=load
  return load
}
