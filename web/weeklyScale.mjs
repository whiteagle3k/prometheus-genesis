// Experimental bridge between a completed hourly year and future weeks.
// Quantities are in 2,400 kcal rations except explicit kcal fields.
import {clamp} from '../src/island.js'

const kcal=2400
const lengths=[92,92,91,90]
const sum=(list,f)=>list.reduce((s,x)=>s+f(x),0)
const stock=c=>c[1]+c[2]
const plant=d=>sum(d.camps,c=>c[3])
const waste=d=>sum(d.camps,c=>c[9]+c[10]+c[11])

export function fitSeasons(days){
  if(days.length!==366 || days.some((x,i)=>x.day!==i || !(x.work>=0)))throw Error('Missing local work history')
  let start=0
  return lengths.map(length=>{
    const before=days[start],after=days[start+length]
    const observed=days.slice(start,start+length)
    const labour=sum(observed,d=>d.work)
    const landed=plant(after)-plant(before)
    // Daily census inventory is the exposure proxy. Track calorie losses
    // separately from the cap on how much can be kept for the next week.
    const exposure=sum(observed,d=>sum(d.camps,stock))
    const lost=waste(after)-waste(before)
    const decay=exposure>0?clamp(lost/exposure):0
    const peaks=after.camps.map((_,i)=>{
      const rates=[]
      for(let t=0;t<length;t+=7){
        const n=Math.min(7,length-t)
        const a=days[start+t].camps[i], b=days[start+t+n].camps[i]
        if(a?.[0] && b)rates.push((b[3]-a[3])/(kcal*n))
      }
      rates.sort((a,b)=>a-b)
      return rates.length>=4?rates[Math.floor(.9*rates.length)]:0
    })
    start+=length
    return {rate:labour>0?landed/(kcal*labour):0,decay,peaks}
  })
}

export function startScale(w,days,arm){
  if(!w.weekly?.logistics?.sharing || w.weekly.scale || !['L','R','S','B'].includes(arm))
    throw Error('Expected a new travel and sharing study')
  const seasons=fitSeasons(days)
  w.weekly.scale={seasons,sites:w.camps.map(c=>[c.x,c.z]),
    land:'LB'.includes(arm),storage:'SB'.includes(arm),reserves:'RB'.includes(arm)}
}

// Convert the observed work rate once. The historical year already
// includes seasonality and resource abundance. Keep new weather shocks,
// current effort, trips and the per-site ceiling. No guaranteed catch.
export function plantBudget(w,r,work,legacy){
  const cfg=w.weekly.scale
  if(!cfg?.land || r.c.outside)return legacy
  const q=w.quarter%4
  const sample=cfg.seasons[q]
  const [x,z]=cfg.sites[r.i]??[]
  const observed=x===r.c.x && z===r.c.z ? sample.peaks[r.i] : 0
  const cap=Math.max(Math.max(0,r.potential-r.game),(observed??0)*r.weatherFactor)
  return Math.min(cap,20*r.supply*r.yieldFactor,work*sample.rate*r.weatherFactor)
}

export function storageLoss(w,r){
  const cfg=w.weekly.scale
  const {c,span}=r
  const dry=c.preserved*(1-2**(-span/60))
  if(!cfg?.storage || c.outside)return dry+c.stock*(1-.7**(span/91.25))
  const keep=1-cfg.seasons[w.quarter%4].decay
  // New arrivals can be eaten the same day. Only the part carried
  // across a midnight has a chance to spoil. No negative inventory.
  const held=Math.max(0,r.production+r.fish-r.need*span)
  return dry+c.stock*(1-keep**span)+held*(1-keep**((span-1)/2))
}

// Deficits are negative kcal. Keep the actual saved energy across changes
// in age-specific daily demand. A falling capacity cannot erase a balance.
export function energyAccount(p,base,nominal){
  const opening=p.netKcal??p.reserve??(nominal*.8*base)
  p.openingClass??=nominal
  const limit=p.openingClass===nominal && p.fatLimit!=null?p.fatLimit:nominal*base
  const cap=Math.max(opening,limit,1)/base
  return {start:opening/base,cap}
}

export function refillAccounts(accounts,surplus){
  // Clear outstanding meal debt before storing tissue. The same 80%
  // conversion is used by storeSurplus. Milk-only infants have limit=start.
  let cost=0
  for(const a of accounts){
    const room=Math.max(0,a.limit-a.start)
    a.debt=Math.min(room,Math.max(0,-a.start))
    a.room=room-a.debt
    cost+=a.unit*(a.debt+a.room/.8)
  }
  const fraction=cost?Math.min(1,surplus/cost):0
  for(const a of accounts){
    const input=(a.debt+a.room/.8)*fraction
    a.gain=Math.min(input,a.debt)+.8*Math.max(0,input-a.debt)
  }
  return cost*fraction
}
