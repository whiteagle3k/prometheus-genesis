// Matched continuations after two hourly years. Inventories are in 2,400
// kcal portions, personal balances in kcal and account limits in days.
const kcal=2400
const lengths=[92,92,91,90]
function quantile(samples,p){
  if(!samples.length)return 0
  samples.sort((a,b)=>a-b)
  return samples[Math.floor(p*(samples.length-1))]
}

// Fit hazards by calendar week, with exposure as the denominator, using
// both completed years. No extrapolation from future arrivals or deaths.
export function fitProvisioning(histories,stores,cacheDays){
  if(histories.length!==2 || stores.length!==4 || ![60,90].includes(cacheDays))
    throw Error('Expected two calibration years and a known cache size')
  for(const days of histories){
    if(days.length!==366 || days.some((d,i)=>d.day!==i || !d.inventory))
      throw Error('Incomplete calibration year')
  }
  const autumn=[],protectedDays=[]
  for(const days of histories){
    for(const d of days.slice(1))for(const [size,pantry,cache] of d.camps){
      if(!size)continue
      protectedDays.push(cache/(size*kcal))
      if(d.day>261 && d.day<=275)autumn.push((pantry+cache)/(size*kcal))
    }
  }
  let offset=0
  const rates=lengths.map((n,q)=>{
    const weeks=[]
    for(let i=0;i<13;i++){
      const end=offset+(i===12?n-84:7)
      weeks.push(stores[q].rates.map((fallback,j)=>{
        let loss=0,risk=0
        for(const h of histories){
          const a=h[offset].inventory,b=h[end].inventory
          loss+=b.loss[j]-a.loss[j]
          risk+=b.risk[j]-a.risk[j]
        }
        if(!(loss>=0 && loss<=risk))throw Error('Invalid observed decay')
        return risk?loss/risk:fallback
      }))
      offset=end
    }
    return weeks
  })
  // Visible capacity is not current inventory. The same combined ceiling
  // persists through winter. No remote cache is part of the opening lots.
  const protectedLimit=Math.min(cacheDays,quantile(protectedDays,.95))
  const target=Math.min(cacheDays,quantile(autumn,.5))
  return {rates,protectedLimit,target}
}

export function startProvisioning(w,years,arm,cacheDays){
  if(!w.weekly.daily?.irregular || w.weekly.provision || !['A','S','R','B'].includes(arm))
    throw Error('Invalid provisioning trial')
  w.weekly.provision={
    arm,stores:'SB'.includes(arm)?fitProvisioning(years,w.weekly.stores,cacheDays):null,
    reserves:'RB'.includes(arm),
  }
  Object.assign(w.weekly.stats,{redirectedDays:0,quickDraw:0,slowDraw:0,
    quickGain:0,slowGain:0,debtCleared:0,uncovered:0})
}

// A short-term pool is a subset of existing energy. The 400 kcal adult
// ceiling is a scale estimate. For younger people cap it by demand, too.
// Hold accounting units fixed across changes in age or family demand.
export function settleReserves(accounts,surplus,residents,stats){
  const opening=surplus
  for(const x of accounts){
    const u=x.unit*kcal
    const cap=Math.min(400,u/6)
    const positive=Math.max(0,x.start*u)
    const quick=Math.min(cap,positive,x.p.quickKcal??positive)
    const used=Math.min(positive,x.gap*u)
    const short=Math.min(quick,used)
    x.p.quickKcal=quick-short
    stats.quickDraw+=short
    stats.slowDraw+=used-short
    stats.uncovered+=Math.max(0,x.gap*u-used)
    x.gain=0
    // Milk-only children have no solid food allocation.
    const room=Math.max(0,x.limit-x.start)
    x.arrears=Math.min(room,Math.max(0,-x.start))
    const refill=Math.min(.25,Math.max(0,room-x.arrears)/.8)
    x.quickInput=Math.min(refill,(cap-x.p.quickKcal)/(u*.8))
    x.slowInput=refill-x.quickInput
  }
  // Serve outstanding deficits across ALL households before depositing
  // tissue. Only the storage stages must leave a 1.5 ration pantry buffer.
  for(const stage of ['arrears','quickInput','slowInput']){
    const debt=stage==='arrears'
    let ask=0
    for(const x of accounts)ask+=x[stage]*x.unit
    if(!ask)continue
    const spend=Math.min(ask,Math.max(0,surplus-(debt?0:1.5*residents)))
    if(!spend)break
    for(const x of accounts){
      const gain=x[stage]*(spend/ask)*(debt?1:.8)
      x.gain+=gain
      const amount=gain*x.unit*kcal
      if(debt)stats.debtCleared+=amount
      else if(stage==='quickInput'){
        x.p.quickKcal+=amount
        stats.quickGain+=amount
      }else stats.slowGain+=amount
    }
    surplus-=spend
  }
  return opening-surplus
}
