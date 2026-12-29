// Opt-in clock comparison. Always start from the same closed E handoff.
import {rand} from '../src/island.js'
import {excluded,fertile} from './weeklyFamilies.mjs'
import {backgroundRisk} from '../src/demography.js'
import {dayFood,expenditure,hungerKcal} from '../src/nutrition.js'
import {reserveThreshold} from '../src/provisioning.js'
import {zoneFor} from '../src/scenarios.js'
import {DAY,yearHours} from '../src/species.js'
import {capacity} from '../src/stamina.js'
import {develop} from '../src/traits.js'

export function startClock(w,arm){
  if(!w.weekly?.reunion?.sites || w.yearDays!==365 || w.weekly.clock ||
    !['E','M','F','B','G','P','S','T','U','V'].includes(arm))throw Error('Invalid clock comparison')
  w.weekly.clock={arm,life:'MBGTV'.includes(arm),meals:'FBGTV'.includes(arm),growth:'GTV'.includes(arm),
    suppressShocks:arm==='S' || arm==='T',
    deferred:0,served:0,opening:0,departed:0,legacyRisk:0,sharedRisk:0,
    hungerRisk:0,background:0,other:0}
  if(arm==='U' || arm==='V')w.weekly.clock.events={seed:(w.seed^0x45564e54)>>>0,calendar:[]}
  if(arm==='P')w.weekly.clock.restored=coParents(w)
}

// Preserve the two historical draws. U and V sample a separate pair on
// every calendar boundary, even if a single camp cannot have a clash.
export function quarterEvents(weekly,multiple){
  const first=rand(weekly),second=multiple?rand(weekly):1
  const stream=weekly.clock?.events
  const outbreak=(stream?rand(stream):first)<.015
  const clash=(stream?rand(stream):second)<.012
  if(stream)stream.calendar.push(Number(outbreak)+2*Number(clash))
  return {epidemic:outbreak && !weekly.clock?.suppressShocks,
    conflict:multiple && clash && !weekly.clock?.suppressShocks}
}

// Diagnostic hypothesis only. Shared parenthood is observable at handoff,
// continuing partnerships are not. Require mutual most recent parenthood
// and the usual residence, age and pedigree constraints. No forced moves.
export function coParents(w){
  const present=new Map(w.people.map(p=>[p.id,p]))
  const recent=new Map()
  function note(a,b,time){
    if(a==null || b==null)return
    const old=recent.get(a)
    if(!old || time>old.time)recent.set(a,{other:b,time})
    else if(time===old.time && old.other!==b)old.other=null
  }
  for(const [,born,[m,f]] of w.lineage){
    note(m,f,born)
    note(f,m,born)
  }
  for(const p of w.people)if(p.delivery){
    note(p.id,p.sire.id,w.time)
    note(p.sire.id,p.id,w.time)
  }
  let n=0
  for(const m of w.people){
    if(!m.sex || m.partner!=null || !fertile(w,m))continue
    const f=present.get(recent.get(m.id)?.other)
    if(!f || f.sex || f.partner!=null || !fertile(w,f) || recent.get(f.id)?.other!==m.id ||
       m.tribe!==f.tribe || excluded(w,m,f))continue
    m.partner=f.id
    f.partner=m.id
    m.paired=f.paired=true
    n++
  }
  return n
}

// At a block boundary w.time is already the closing hour. Compose the same
// midnight checks as tick(), including leap across an age-band boundary.
export function blockBackground(w,p,span){
  const closing=Math.floor(w.time/DAY)*DAY
  let survival=1
  for(let i=0;i<span;i++){
    const midnight=closing-i*DAY
    if(midnight<=p.born)break
    const age=Math.max(0,(midnight-p.born-DAY)/yearHours(w))
    survival*=1-backgroundRisk(age,w)
  }
  return 1-survival
}

// Sample the hourly growth curve on the work calendar. The first reserve
// of a newborn is an endowment. Existing tissue is never reset on growth.
export function growRoster(w){
  for(const p of w.people){
    if((w.camps[p.tribe].outside && !w.weekly?.corridor) || !p.alleles)continue
    develop(w,p)
    p.fatLimit=capacity(w,p)
    if(p.reserve==null && p.netKcal==null && p.born===w.time)
      p.reserve=Math.floor(.8*p.fatLimit)
    delete p.openingClass
  }
}

export function youthCost(w,p){
  const winter=w.quarter%4===3?zoneFor(w).winter:1
  return DAY*expenditure({time:w.time,yearDays:365,households:true},p,0,winter)
}

// Only the audit totals use compensation. Keep each person's debt and
// every daily repayment untouched. Retain the old sums for diagnosis.
export function trackMeals(clock){
  clock.audit={deferred:0,served:0,departed:0,opening:0,peak:0,rawPeak:0,
    raw:{deferred:clock.deferred,served:clock.served,opening:clock.opening,departed:clock.departed}}
}

export function mealFlow(clock,k,value){
  if(value===0)return
  const a=clock.audit
  if(!a){clock[k]+=value;return}
  a.raw[k]+=value
  const change=value-a[k],sum=clock[k]+change
  a[k]=(sum-clock[k])-change
  clock[k]=sum
}

// Separate missed meals from tissue draw. A meal carried into tomorrow
// is a liability, never extra energy. Current intake and milk production
// have already been assigned. Repayment is a solid meal, never a deposit.
export function settleMeals(accounts,surplus,clock){
  let claim=0
  for(const x of accounts){
    const p=x.p
    if(p.mealDue==null){
      p.mealDue=Math.min(reserveThreshold,Math.max(0,p.hunger??0))*hungerKcal
      mealFlow(clock,'opening',p.mealDue)
    }
    const base=x.unit*dayFood
    x.solidGap=x.gap
    const deferred=Math.min(Math.max(0,x.gap*base),Math.max(0,reserveThreshold*hungerKcal-p.mealDue))
    p.mealDue+=deferred
    mealFlow(clock,'deferred',deferred)
    x.gap=Math.max(0,x.gap-deferred/base)
    x.mealClaim=x.a<.5?0:p.mealDue
    claim+=x.mealClaim
  }
  const fraction=claim?Math.min(1,surplus*dayFood/claim):0
  let paid=0
  for(const x of accounts){
    const served=x.mealClaim*fraction
    x.p.mealDue-=served
    x.mealPaid=served
    paid+=served
  }
  mealFlow(clock,'served',paid)
  return paid/dayFood
}

export function checkClock(w){
  const clock=w.weekly.clock
  const outstanding=w.people.reduce((s,p)=>s+(p.mealDue??0),0)
  const error=clock.opening+clock.deferred-clock.departed-clock.served-outstanding
  if(clock.audit){
    const a=clock.audit,r=a.raw
    a.peak=Math.max(a.peak,Math.abs(error))
    a.rawPeak=Math.max(a.rawPeak,Math.abs(r.opening+r.deferred-r.departed-r.served-outstanding))
    if(a.rawPeak>.001 && a.first==null)a.first=w.time
  }
  if(!Number.isFinite(error) || Math.abs(error)>.001)throw Error('Meal debt imbalance')
  return {...clock,outstanding}
}
