// Research-only mainland diagnostics. Count exposure where people actually
// ate, and deaths at the residence in the mortality step, before marriage.
import {age,fertile} from '../web/weeklyFamilies.mjs'
import {stepKm} from '../web/settlement.mjs'
import {packStores} from '../web/corridor.mjs'
import {linkDistance} from '../web/frontier.mjs'

const total=a=>a.reduce((s,n)=>s+n,0)
export function basinAudit(w){
  const v=w.weekly,land=v.landscape
  const counters={bankDays:0,bankNeed:0,bankReceipts:0,bankShort:0,bankSpoil:0,
    isolatedDays:0,noPairDays:0,bankChildDeaths:0,bankChildHunger:0,bankSmallHunger:0,
    bankAdultHunger:0,firstThreeQuarterHunger:0}
  const week=w.onWeek,death=w.onDeath
  w.onWeek=r=>{
    week?.(r)
    if(!r.c.outside)return
    counters.bankDays+=r.band.length*r.span
    counters.bankNeed+=r.need*r.span
    counters.bankReceipts+=r.production+r.fish
    counters.bankSpoil+=r.spoiled
    counters.bankShort+=Math.max(0,-r.balance)
    if(r.band.length<6)counters.isolatedDays+=r.band.length*r.span
    if(!r.band.some(p=>p.sex && p.partner!=null && fertile(w,p)))counters.noPairDays+=r.band.length*r.span
  }
  w.onDeath=(p,hunger)=>{
    death?.(p,hunger)
    if(!w.camps[p.tribe].outside)return
    if(age(w,p)<18)counters.bankChildDeaths++
    if(hunger){
      if(age(w,p)<18)counters.bankChildHunger++
      else counters.bankAdultHunger++
      if(w.people.filter(q=>q.tribe===p.tribe).length<6)counters.bankSmallHunger++
      if(w.quarter%4<3)counters.firstThreeQuarterHunger++
    }
  }
  return ()=>{
    const outer=w.people.filter(p=>w.camps[p.tribe].outside)
    const banks=w.camps.filter(c=>c.outside)
    const standing=total(banks.map(c=>c.wild[0]))
    const field=v.field.field
    const residual=v.basin?.shared?field.initial+field.grown-field.loss-field.picked-total(field.stock):
      land.opening[0]+land.grown[0]-standing-v.corridor.harvest[0]-(land.shed??0)
    if(!(Math.abs(residual)<.001))throw Error('Exterior crops do not balance')
    return {...counters,bankPairs:outer.filter(p=>p.sex && fertile(w,p) &&
      outer.some(q=>q.id===p.partner && q.partner===p.id && fertile(w,q))).length,
      bankCamps:new Set(outer.map(p=>p.tribe)).size,bankCells:banks.length,
      bankOpening:land.opening[0],bankGrowth:land.grown[0],bankStock:standing,
      bankMiss:land.unmet[0],bankMerges:land.joined??0,bankMoved:land.moved??0,bankLeft:land.leftBehind??0,
      bankBalance:residual}
  }
}

// Extrapolate the central plant inventory to one accessible 12 x 12 km
// cell. A single unharvested reference ages undiscovered sites. Revisiting
// a surveyed site always uses its own stocks, including any depletion.
export function installBasin(w,arm){
  const v=w.weekly,land=v.landscape,field=v.field.field
  if(!['W','M'].includes(arm) || land.policy!=='area' || !v.trial.loss ||
     v.trial.local || v.basin || w.quarter%4!==0 || land.grown[0]!==0)throw Error('Expected initial L basin')
  const scale=stepKm**2/v.catchment.area
  const caps=field.capacity.map(x=>x*scale),cap=total(caps)
  const wild=field.stock.map(x=>x*scale)
  if(!(cap>0 && scale>0))throw Error('Missing plant calibration')
  let rates,share
  function init(c){
    c.basket=wild.slice()
    c.wild[0]=total(wild)
    c.capacity[0]=cap
  }
  land.opening[0]=0
  for(const c of w.camps)if(c.outside){
    init(c)
    land.opening[0]+=c.wild[0]
  }
  // The fit describes actual vacancy replacement. It already reflects
  // grazing and weather in the calibration years. Weather still affects work.
  // Keep the landscape identity precise even after millions of small flows.
  let growErr=0,shedErr=0
  function change(stock,loss){
    let positive=0,negative=0
    for(let i=0;i<stock.length;i++){
      const before=stock[i],rate=loss?-rates[i].loss:rates[i].rate
      const next=before+rate*(rate>=0?caps[i]-before:before)
      stock[i]=Math.max(0,Math.min(caps[i],next))
      if(stock===wild)continue
      const delta=stock[i]-before
      if(delta>0)positive+=delta
      else negative-=delta
    }
    const add=positive-growErr,drop=negative-shedErr
    const grown=land.grown[0]+add,shed=land.shed+drop
    growErr=(grown-land.grown[0])-add
    shedErr=(shed-land.shed)-drop
    land.grown[0]=grown
    land.shed=shed
  }
  function update(loss){
    if(!w.people.length)return
    change(wild,loss)
    for(const c of w.camps)if(c.outside){
      change(c.basket,loss)
      c.wild[0]=total(c.basket)
    }
  }
  function open(week){
    const q=w.quarter%4
    rates=v.trial.crop[q][week]
    share=field.seasons[q].weeks[week].share
    update(false)
  }
  function take(c,request){
    const stock=c.basket
    let need=request,available=0
    for(let i=0;i<stock.length;i++)if(share[i]>0){
      const amount=Math.min(stock[i],share[i]*request,need)
      stock[i]-=amount
      need-=amount
      available+=stock[i]
    }
    // Substitute only foods actually gathered that week in the hourly fit.
    if(available>0 && need>0){
      const f=Math.min(1,need/available)
      for(let i=0;i<stock.length;i++)if(share[i]>0)stock[i]*=1-f
      need=Math.max(0,need-available*f)
    }
    c.wild[0]=total(stock)
    land.unmet[0]+=need
    return request-need
  }
  v.trial.closeCells=null
  v.basin={init,open,take,close:()=>update(true),join:arm==='M'?(bands,busy)=>joinBanks(w,bands,busy):null}
}

// Small exterior camps cannot split into two viable groups. Permit a
// complete move to a known neighbour with real food and vacant capacity.
export function joinBanks(w,bands,busy){
  const {landscape:land,relief}=w.weekly
  const able=p=>age(w,p)>=18 && age(w,p)<65 && p.energy>20
  const reserved=new Set(relief.trips.flatMap(t=>[t.from,t.to]))
  for(const [i,band] of bands.entries()){
    const c=w.camps[i]
    if(!c.outside || reserved.has(i) || busy.has(i) || c.cost>0 || !band.length || band.length>5 || !band.some(able))continue
    const pair=band.some(p=>p.sex && fertile(w,p) && band.some(q=>q.id===p.partner && fertile(w,q)))
    if(pair && c.lastGap<.06)continue
    const options=[]
    for(const [j,group] of bands.entries()){
      const host=w.camps[j],route=c.routes[j]
      if(i===j || !host.outside || reserved.has(j) || busy.has(j) || !group.some(able) || !route || !route.spare ||
         w.weekly.weeks-route.seen>6 || route.x!==host.x || route.z!==host.z ||
         !Number.isFinite(route.seen) || w.social.ties[i+'/'+j]?.hostile>w.quarter ||
         w.social.ties[j+'/'+i]?.hostile>w.quarter)continue
      const n=group.length+band.length,km=linkDistance(w,c,host)
      if(km>2*stepKm || n>host.potential || host.lastGap>.02 || host.stock+host.preserved<7*n)continue
      options.push({j,km,host})
    }
    const choice=options.sort((a,b)=>a.km-b.km)[0]
    if(!choice)continue
    const {j,km,host}=choice
    packStores(w,c,host,band.length,band.filter(able).length,band.length)
    land.leftBehind=(land.leftBehind??0)+c.stock+c.preserved
    c.stock=c.preserved=c.store=c.dried=0
    c.lots?.fill(0)
    host.cost+=band.length*km/(1.7*8)
    for(const p of band)Object.assign(p,{tribe:j,x:host.x,z:host.z,movedAt:w.time})
    w.counts.relocations+=band.length
    w.onSettlement?.(i,j,band.length)
    w.social.stats.mergers++
    land.joined=(land.joined??0)+1
    land.moved=(land.moved??0)+band.length
    busy.add(i)
    busy.add(j)
  }
}

// Collect only synthetic, anonymous outcomes. Look back through the
// preceding fourteen meals. Mortality is resolved at the weekly boundary.
export function traceShortfalls(w){
  const meals=new Map(),output=[]
  const ration=w.onRation,death=w.onDeath
  w.onRation=(p,r,gap,start)=>{
    ration?.(p,r,gap,start)
    if(!r.c.outside)return
    const history=meals.get(p.id)??[]
    const f=r.family.find(a=>a.p===p)
    history.push({milkOnly:f.a<.5,missing:f.a<.5 && f.base-f.milk>1e-6,
      empty:f.a<.5 && f.milk===0,short:r.balance< -1e-6,gap,
      mother:r.band.some(a=>a.id===p.parents[0]),
      separated:f.a<.5 && w.people.some(m=>m.id===p.parents[0] && m.tribe!==p.tribe),net:p.netKcal})
    if(history.length>14)history.shift()
    meals.set(p.id,history)
  }
  w.onDeath=(p,hunger)=>{
    death?.(p,hunger)
    const h=meals.get(p.id)??[]
    meals.delete(p.id)
    if(!w.camps[p.tribe].outside || !hunger)return
    const count=k=>h.filter(a=>a[k]).length
    output.push({ageDays:Math.floor((w.time-p.born)/24),days:h.length,
      shortDays:count('short'),milkOnly:count('milkOnly'),missingMilk:count('missing'),
      noMilk:count('empty'),motherPresent:count('mother'),motherElsewhere:count('separated'),finalKcal:Math.round(h.at(-1).net)})
  }
  return output
}
