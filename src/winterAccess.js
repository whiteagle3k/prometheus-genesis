// W is a sensitivity experiment on the temperate 365-day islands.
// All tunable choices and their evidential limits are in docs/winter-access.
import { DAY, season, yearHours } from './species.js'
import { dist } from './island.js'

export const winterAccess=()=>({stats:{
  cuts:0,partialLoads:0,marrowKcal:0,frostDays:0,coldKcalDays:0,
  winterFish:0,winterRoots:0,urgentTrips:0,urgentArrivals:0,urgentDelivered:0,
  winterParties:0,winterGuests:0,guestArrivals:0,guestReturns:0,guestDays:0,
  lactationReserve:0,guestMeals:0,guestKcal:0
}})

export function leanSeason(w){
  return season(w)===3 || (season(w)===0 && w.time%yearHours(w)<45*DAY)
}

// The island has no thermometer. A dry midwinter day is a cold-storage
// scenario, never an assumption of permanent permafrost or safe raw food.
export function frost(w){
  const day=Math.floor(w.time/DAY)%365
  return !!w.winter && w.setup.zone==='temperate' && day>=305 && day<336 && !w.weather
}

// Prefer a recoverable meal to a fresh pursuit. Scores operate only on
// existing candidates. Visibility, risk, travel and depletion still apply.
export function winterChoices(w,p,c,options){
  if(p.energy<20 || p.thirst>75 || p.stamina<20)return
  const lean=leanSeason(w) && c.food<2*c.size
  for(const choice of options){
    const target=choice[3]
    if(choice[0]==='butcher' && target.expires>w.time && target.kind!=null){
      const cut=target.dressing>0 || target.available>0
      if(cut && dist(p,target)<3)choice[1]+=.45
    }
    if(!lean)continue
    if(choice[0]==='fish' && target.available>0 && target.capacity)
      choice[1]+=.5*Math.sqrt(target.available/target.capacity)
    if(choice[0]==='forage' && [3,10,12].includes(target.kind))choice[1]+=.2
    if(choice[0]==='home' && p.cargo==='meat')choice[1]+=.25
  }
}

// A fixed share of the existing edible energy is carried in protected
// long bones. It uses the preserved meat compartment and is never added
// to the edible yield. Hares and small carcasses do not get this benefit.
export function cutPortion(w,p,site,limit,take){
  const prior=p.load||0
  const kg=Math.min(Math.max(0,limit-prior),Math.floor(2+2*p.genes.dexterity))
  const n=kg>0 ? take(w,site,kg,'human') : 0
  if(n){
    w.winter.stats.cuts++
    if(!prior)p.boneShare=site.capacity>=20 && site.kind!==2 ? .05 : 0
    p.cuttingUid=site.available>0 && prior+n<limit ? site.uid : null
  }else p.cuttingUid=null
  return prior+n
}
export function nextCut(w,p,night){
  if(!p.cuttingUid || p.cargo!=='meat' || !p.load || night ||
    p.hunger>82 || p.energy<25 || p.stamina<25 || p.thirst>60 || p.wound>w.time)return
  return w.carcasses.find(k=>k.uid===p.cuttingUid && k.available && dist(k,p)<.75 &&
    k.expires>w.time+1+Math.ceil(dist(k,w.tribes[p.tribe])/(p.body?.pace??2)))
}

// Milk cannot be produced twice from one reserve. A well-nourished
// reference of 170 kcal/day is scaled down toward exhaustion. A single
// hourly allowance is shared across dependent infants, including visitors.
export function nursingBudget(w,m,infant){
  if(!w.winter || w.time-infant.born>=yearHours(w)/2 || !(m.reserve>0))return 0
  const fraction=Math.min(1,m.reserve/Math.max(1,m.fatLimit??24000))
  // Optional 42-hour stress test. Same milk capacity, every extra
  // calorie paid immediately from the actual mother's remaining reserve.
  const used=m.reserveMilkAt===w.time?m.reserveMilkCost:0
  if(w.milkWindow && w.milkWindow.mother===m.id && w.time<=w.milkWindow.until)
    return Math.max(0,Math.min(m.reserve,30/.8-used))
  if(w.milkStress){
    // Energy available to a donor is shared across all requests this hour.
    // 84% at 42 hours for full stores, extrapolate towards chronic support.
    const h=m.deficitHours??0
    const base=170*fraction/DAY
    const acute=30/.8*Math.pow(.84,h/42)*Math.sqrt(fraction)
    return Math.max(0,Math.min(m.reserve,Math.max(base,acute)-used))
  }
  return Math.max(0,Math.min(m.reserve,170*fraction/DAY-used))
}
export function mobilise(w,m,amount){
  if(!amount)return
  if(m.reserveMilkAt!==w.time){m.reserveMilkAt=w.time;m.reserveMilkCost=0}
  m.reserveMilkCost+=amount
  m.reserve-=amount
  w.provisioning.used+=amount
  w.winter.stats.lactationReserve+=amount
}
