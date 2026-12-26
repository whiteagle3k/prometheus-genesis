// K is a sensitivity experiment. See docs/winter-diet for sources, unit
// conversions and the distinction between intake and behavioural targets.
import {clamp} from './island.js'
import {DAY, month} from './species.js'

export const newDietMemory=()=>({kcal:0,protein:0,fat:0,proteinGap:0,fatGap:0})

// Energy shares in food after preparation. These are subsets of the meal,
// never extra calories. Dried foods retain their original category.
export function countMeal(n,meal,detailed=n.detailed){
  const [plants,meat,fish,roots=0,nuts=0,seeds=0]=meal
  const fruit=plants-roots-nuts-seeds
  n.kcal+=plants+meat+fish
  const oak=meal[9]??0
  const nutProtein=detailed?.05*oak+.09*(nuts-oak):.12*nuts
  const nutFat=detailed?.18*oak+.86*(nuts-oak):.60*nuts
  n.protein+=.04*roots+nutProtein+.15*seeds+.05*fruit+.55*meat+.74*fish
  n.fat+=.02*roots+nutFat+.24*seeds+.04*fruit+.45*meat+.26*fish
}

// The logged meal is gross energy taken from stores. A protein-heavy
// menu can increase the rolling excess. Only a new increment of excess
// is discounted, never a previous meal or the same kcal twice.
export function recordMeal(d,meal){
  const n=d.mix
  const excess=()=>Math.max(0,n.protein-.35*n.kcal)
  const before=d.proteinLimit?excess():0
  if(n)countMeal(n,meal)
  d.onRation?.(meal)
  if(!d.proteinLimit)return 0
  const unused=Math.max(0,Math.floor(excess())-Math.floor(before))
  d.unusedProtein=(d.unusedProtein??0)+unused
  return unused
}

// A week of prior meals, with one day at a time entering the estimate.
// A shortage changes preferences, never directly debits health.
export function updateDiet(n){
  if(n.kcal){
    n.proteinGap=clamp(1-n.protein/(.15*n.kcal))
    n.fatGap=clamp(1-n.fat/(.18*n.kcal))
  }
  n.kcal*=6/7
  n.protein*=6/7
  n.fat*=6/7
}

export function variedDiet(p,c,options){
  const n=c.diet.mix
  if(!n || p.load || p.hunger>=70 || p.stamina<20 || c.food<c.size)return
  for(const o of options){
    if(o[1]<=0 || !o[3])continue
    const action=o[0], k=o[3].kind
    if(action==='hunt'||action==='butcher'||action==='fish'){
      // Prefer an existing kill over another pursuit. Substitute only
      // among feasible actions and retain the urgent hunger override.
      if(c.diet.proteinLimit){
        const lean=action==='fish'
        const surplus=n.kcal?clamp((n.protein/n.kcal-.25)/.10):0
        o[1]*=(1+(action==='butcher'?1.5:.85)*n.proteinGap+(lean?.2:.5)*n.fatGap)*(1-.65*surplus)
      }else o[1]*=1+.32*n.proteinGap+.12*n.fatGap
    }
    else if(action==='forage' && [5,8,13,14].includes(k))
      o[1]*=n.detailed && k===8 ? 1+.04*n.proteinGap+.10*n.fatGap : 1+.10*n.proteinGap+.36*n.fatGap
  }
}

// Only unheated roots receive a further availability discount. Prepared
// basket values are already metabolizable. Apply once, before deposit.
export const rawRootEnergy=kcal=>Math.round(.8*kcal)

// Estimate the deficit until the end of February using completed months
// only. The first autumn uses the previous model's 30-day planning prior.
export function winterPlan(w,f){
  const day=Math.floor(w.time/DAY)%365
  if(day<184 || day>=275)return 0
  let days=0
  for(const [m,length] of [[12,31],[1,31],[2,28]]){
    const ratio=f.observations[m]
    days+=length*(ratio==null ? 1/3 : clamp(1-ratio))
  }
  if(w.shortfall){
    // Retain a month of cover until several winters have been observed.
    // The rolling maximum protects against a run of bad days even when
    // the same month's total deliveries were adequate.
    const worst=Math.max(0,...(f.winters??[]))
    days=Math.max(30,days,worst*1.25)
  }
  return Math.min(90,Math.ceil(days+f.gap))
}

// A daily drawdown in ration-days. Positive balances can offset previous
// shortfalls, never erase a completed winter's maximum. No weather lookahead.
export function observeWinter(f,m,brought,need){
  if(m===12 || m===1 || m===2){
    f.drawdown=Math.max(0,(f.drawdown??0)+1-brought/need)
    f.peakGap=Math.max(f.peakGap??0,f.drawdown)
  }else if(f.peakGap!=null){
    f.winters=[...(f.winters??[]).slice(-4),f.peakGap]
    delete f.drawdown
    delete f.peakGap
  }
}

// Each participant must have worked. A drive can sweep more water when
// fish concentrate, but the swept fraction falls as a pool is depleted.
export function driveAttempts(w,r,run=[10,11].includes(month(w.time,w))){
  // A pair sweeps a finite share of the shoal. Keep the seven-attempt ceiling.
  if(w.balance)return Math.min(7,Math.floor(r.available*(run?.05:.03)))
  return 2+Math.floor((run?5:3)*clamp(r.available/r.capacity))
}
