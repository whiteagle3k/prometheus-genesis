// Local projection for the paired Watch islands. Aggregate food units are
// one 2,400 kcal ration/day throughout a quarter. See docs/river-food.
import {clamp,rand} from '../src/island.js'
import {walkKm} from '../src/riverAccess.js'
import {totalKcal} from '../src/nutrition.js'

export function campHabitat(world,c,occupied){
  const patches=world.groves.filter(r=>walkKm(world,r,c)<=4).length
  // First eight islands, A, first 30 days: landed land foods against patch
  // count. A fixed local residual represents unobserved habitat, not weather.
  const clock={seed:(Math.imul(world.origin,0x9e3779b1)^Math.imul(c.id+1,0x85ebca6b))>>>0}
  const residual=(rand(clock)+rand(clock)+rand(clock)-1.5)*4.82
  const prior=Math.max(0,5.65+.345*patches+residual)
  // At a measured handoff, the observed long-run delivery rate is better
  // evidence than patch count alone. Undo mean seasonality before applying
  // the next season. The rate limits production and never supplies food.
  const years=Math.floor(world.time/8760)
  const delivered=(c.diet.delivered[0]+c.diet.delivered[1])/(Math.max(1,years)*365*2400)
  // The original study divides every camp by the full elapsed history.
  // For a later arrival weight only days at an occupied hearth.
  const partial=occupied && occupied.days<years*365
  const fitted=partial && occupied.days ? delivered*years*365/occupied.weighted : prior
  const potential=partial ? .25*prior+.75*fitted : years ? .25*prior+.75*delivered/1.1325 : prior
  const pantry=totalKcal(c.diet.stock)
  const cache=world.region.caches.reduce((s,r)=>s+(r.owner===c.id && r.x===c.x && r.z===c.z?totalKcal(r.stock):0),0)
  return {patches,potential,store:(pantry+cache)/(2400*92),dried:0}
}

// Use accumulated days of unmet demand, including depletion and replenishment
// of the personal reserve. Death remains a stochastic competing risk.
export function rationQuarter(w,c,band,days,need,land,fish){
  const kept=c.dried*2**(-days/60)
  const stored=c.store*.7+kept
  const base=land+c.store*.7+kept
  const consumed=Math.min(fish,Math.max(0,need-base))
  const excess=Math.max(0,base-need)
  const spare=Math.min(fish-consumed,Math.max(0,need*.65-excess))
  c.store=Math.min(excess,need*.65)
  c.dried=0
  if(w.riverAccess){
    // Dry surplus with a 10% processing charge and a half-quarter of
    // exposure. Current-quarter travel and handling have already been paid.
    c.dried=spare*.9*2**(-days/120)
  }else c.store+=spare
  const gap=(need-base-consumed)/need
  w.onBudget?.(band[0].tribe,need,land,fish,stored,gap)
  for(const p of band){
    const age=(w.time-p.born)/8760
    const capacity=age<3?4:age<12?8:age<18?15:24
    p.reserveDays??=p.reserve!=null?Math.min(capacity,p.reserve/(2400*(age<4?.45:age<13?.72:1))):capacity*.8
    const net=p.reserveDays-days*gap
    p.reserveDays=clamp(net,0,capacity)
    const exposure=Math.max(0,-net)
    p.hungerRisk=1-Math.exp(-((exposure/(age<12?11:16))**2))
    p.hunger=clamp(100*(1-p.reserveDays/capacity)*.7+exposure*3,0,100)
    p.energy=100-p.hunger*.75
    p.stamina=p.energy
  }
  return gap>.25
}
