// K is a sensitivity experiment. See docs/winter-diet for sources, unit
// conversions and the distinction between intake and behavioural targets.
import {clamp} from './island.js'
import {DAY, month} from './species.js'

export const newDietMemory=()=>({kcal:0,protein:0,fat:0,proteinGap:0,fatGap:0})

// Energy shares in food after preparation. These are subsets of the meal,
// never extra calories. Dried foods retain their original category.
export function countMeal(n,meal){
  const [plants,meat,fish,roots=0,nuts=0,seeds=0]=meal
  const fruit=plants-roots-nuts-seeds
  n.kcal+=plants+meat+fish
  n.protein+=.04*roots+.12*nuts+.15*seeds+.05*fruit+.55*meat+.74*fish
  n.fat+=.02*roots+.60*nuts+.24*seeds+.04*fruit+.45*meat+.26*fish
}

export function recordMeal(d,meal){
  if(d.mix)countMeal(d.mix,meal)
  d.onRation?.(meal)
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
    if(action==='hunt'||action==='butcher'||action==='fish')
      o[1]*=1+.32*n.proteinGap+.12*n.fatGap
    else if(action==='forage' && [5,8,13,14].includes(k))
      o[1]*=1+.10*n.proteinGap+.36*n.fatGap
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
  return Math.min(90,Math.ceil(days+f.gap))
}

// Each participant must have worked. A drive can sweep more water when
// fish concentrate, but the swept fraction falls as a pool is depleted.
export function driveAttempts(w,r){
  const run=[10,11].includes(month(w.time,w))
  return 2+Math.floor((run?5:3)*clamp(r.available/r.capacity))
}
