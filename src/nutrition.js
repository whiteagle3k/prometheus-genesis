import { newDietMemory, rawRootEnergy, recordMeal } from './winterDiet.js'
import { frost } from './winterAccess.js'
import { berryEnergy, nutEnergy, fieldMeatKcal, adultReference, watchDemand } from './calibration.js'
import { clamp } from './island.js'
import { DAY, yearHours } from './species.js'
import { classify, decayStorage, splitStorage } from './seasonalStorage.js'

// Integer metabolizable kcal per field unit. A unit is a food-specific load,
// not a universal mass. Only the stores below are debited when someone eats.
export const dayFood = 2400
export const hungerKcal = dayFood / 50
export const meatKcal = 2200
const plants = [1150, 1080, 800, 2300, 1420, 3900, 1440, 1260, 3100, 1300, 2120, 1320, 2100, 3300, 4200]
export const plantKcal = (kind, diet) => {
  if (diet?.forest && kind === 11) return berryEnergy
  if (diet?.forest && kind === 8) return nutEnergy
  return plants[kind] ?? 850
}
export const gameKcal = (w) => (w.calibration?.packs ? fieldMeatKcal : meatKcal)
export const totalKcal = (a) => a[0] + a[1] + a[2]
const empty = () => [0, 0, 0]
const source = { fruit: 0, meat: 1, fish: 2, marine: 2 }
const activity = { forage: 0, hunt: 1, butcher: 1, fish: 2 }
export function pantry(parent) {
  return {
    ...(parent?.mix ? {mix:newDietMemory()} : {}),
    ...(parent?.workCost ? {mix:{...newDietMemory(),detailed:true},workCost:empty()} : {}),
    ...(parent?.onStoredReturn ? {onStoredReturn:parent.onStoredReturn} : {}),
    ...(parent?.onReturn ? {onReturn:parent.onReturn} : {}),
    ...(parent?.onRation ? {onRation:parent.onRation} : {}),
    ...(parent?.forest ? { forest: true } : {}),
    ...(parent?.kg ? { kg: true } : {}),
    ...(parent?.proteinLimit ? {proteinLimit:true} : {}),
    ...(parent?.learnedRates ? { learnedRates: true } : {}),
    // Optional sensitivity study. Affects net plant yield on arrival only.
    ...(parent?.plantYield == null ? {} : { plantYield: parent.plantYield }),
    stock: parent?.stock?.length > 3 ? classify(empty()) : empty(),
    delivered: empty(),
    eaten: empty(),
    waste: empty(),
    hours: empty(),
    returns: empty(),
    weights: parent ? parent.weights.map((v) => 1 + (v - 1) * 0.6) : [1, 1, 1],
    focus: -1,
    shifts: 0,
    expense: 0,
    spill: 0,
  }
}
export function startNutrition(w) {
  w.nutrition = { initial: 0 }
  for (const c of w.tribes) {
    c.diet = pantry()
    if (w.calibration?.forest) c.diet.forest = true
    if (w.calibration?.packs) c.diet.kg = true
    if (w.calibration?.meals && w.calibration.profile !== 'pilot') c.diet.learnedRates = true
    c.diet.stock[0] = Math.round(c.food * dayFood)
    w.nutrition.initial += c.diet.stock[0]
  }
}
// Split a mixed ration without duplicating calories or introducing rounding debt.
export function draw(stock, amount) {
  let left = totalKcal(stock),
    need = clamp(Math.round(amount), 0, left)
  const result = empty()
  for (let i = 0; i < 3 && need; i++) {
    const n = Math.min(need, Math.round((need * stock[i]) / left))
    left -= stock[i]
    stock[i] -= n
    need -= n
    result[i] = n
  }
  if (stock.length > 3) splitStorage(stock, result)
  return result
}
function add(to, food) {
  for (let i = 0; i < 3; i++) to[i] += food[i]
}
const sync = (c) => {
  c.food = totalKcal(c.diet.stock) / dayFood
  if (c.diet.stock.length > 3) c.diet.dried = c.diet.stock[6]
}
export function withdraw(c, kcal) {
  const out = draw(c.diet.stock, kcal)
  // Legacy worlds lose the drying benefit on transfer.
  if (c.diet.dried) c.diet.dried = Math.min(c.diet.dried, c.diet.stock[1])
  sync(c)
  return out
}
export function deposit(c, food, external = false) {
  const kept = draw(food, 180 * dayFood - totalKcal(c.diet.stock))
  add(c.diet.stock, kept)
  if (kept.length>9)c.diet.stock[9]??=0
  if (c.diet.stock.length > 3)
    for (let i = 3; i < kept.length; i++) c.diet.stock[i] += kept[i]
  if (external) c.diet.spill += totalKcal(food)
  else add(c.diet.waste, food)
  sync(c)
  return kept
}
export function spoil(c, units) {
  add(c.diet.waste, withdraw(c, units * dayFood))
}
// Under the logistics rules, dry a limited surplus with fuel and labour.
// Dried meat is a subset of stock, never a second source of calories.
export function storeFood(w, c, alive, rate) {
  const d = c.diet
  let dry = d.dried || 0
  // Only process a real surplus. Each additional rack uses another worker,
  // another fuel unit and the same preparation loss as the first batch.
  const capacity=w.habitat?.store ? 3 : 1
  const workers=capacity>1 ? new Set() : null
  for(let i=0;i<capacity;i++){
    const fresh=d.stock[1]-dry
    const spare=Math.min(fresh,totalKcal(d.stock)-c.size*dayFood)
    if(!(c.fire>0 && c.wood>=2 && spare>=fieldMeatKcal))break
    const keeper = alive.find(
      (p) =>
        p.tribe === c.id &&
        p.energy >= 15 &&
        (!i || (!workers.has(p) && !p.ill && !p.errand && !p.trek && !p.load &&
          !(p.wound>w.time) && p.energy>=30 && p.stamina>=35)) &&
        w.time - p.born >= 14 * yearHours(w) &&
        (p.x - c.x) ** 2 + (p.z - c.z) ** 2 <= 25,
    )
    if(!keeper)break
    workers?.add(keeper)
    const batch = Math.min(spare, (keeper.know?.rack ? 12 : 4) * fieldMeatKcal)
    c.wood--
    keeper.energy -= 4
    const waste = Math.round(0.1 * batch)
    d.stock[1] -= waste
    d.waste[1] += waste
    w.onChain?.('meatPrep',waste)
    w.fieldwork.campMeatWaste += waste
    dry += batch - waste
    w.fieldwork.driedKcal += batch - waste
    if(i){
      w.habitat.stats.extraBatches++
      w.habitat.stats.extraDry+=batch-waste
    }
  }
  if (d.stock.length > 3) {
    d.stock[6] = dry
    const frozen=frost(w)
    if(frozen)w.winter.stats.coldKcalDays+=d.stock[1]+d.stock[2]
    const before = w.onPantryWeather && d.stock.slice()
    const lost = decayStorage(d.stock, rate / 0.1, false, frozen)
    w.onPantryWeather?.(d.stock, before)
    add(d.waste, lost)
    w.onChain?.('pantryRot',lost[1])
    w.fieldwork.campMeatWaste += lost[1]
    sync(c)
    return
  }
  const dryLoss = Math.min(dry, Math.round(dry * rate * 0.08))
  for (let i = 0; i < 3; i++) {
    const lost = Math.min(
      d.stock[i],
      Math.round((d.stock[i] - (i === 1 ? dry : 0)) * rate) + (i === 1 ? dryLoss : 0),
    )
    d.stock[i] -= lost
    d.waste[i] += lost
    if (i === 1) w.fieldwork.campMeatWaste += lost
  }
  d.dried = dry - dryLoss
  sync(c)
}
export function divideFood(c, dest, share) {
  dest.diet = pantry(c.diet)
  deposit(dest, withdraw(c, totalKcal(c.diet.stock) * share))
}
export function deliver(c, p) {
  const d = c.diet
  if (p.cargo === 'stolen') {
    deposit(c, p.loot)
    p.loot = null
  } else {
    const i = source[p.cargo]
    const food = empty()
    food[i] =
      p.load * (i === 0 ? plantKcal(p.plant, d) : i === 1 ? (d.kg ? fieldMeatKcal : meatKcal) : 1550)
    if(p.cargo==='fish' && p.catchKcal){
      food[i]=p.catchKcal
      delete p.catchKcal
    }
    // A partial basket represents integral kcal. Remove division roundoff.
    if (i === 0 && !Number.isInteger(p.load)) food[i]=Math.round(food[i])
    if (i === 0 && d.plantYield != null) food[i] = Math.round(food[i] * d.plantYield)
    if (d.stock.length > 3) classify(food, p.plant)
    // Acorns lose a fraction during processing before the pantry boundary.
    if(d.mix?.detailed && p.plant===8 && i===0)
      food[9]=food[4]=food[0]=Math.round(food[0]*.90)
    if(d.mix && food[3] && c.fire<=0)food[0]=food[3]=rawRootEnergy(food[0])
    if(i===1 && p.boneShare && food.length>3){
      food[6]=Math.floor(food[1]*p.boneShare)
      p.boneShare=0
    }
    const kept = deposit(c, food, true)
    d.onStoredReturn?.(kept,c.id)
    d.onReturn?.(p,i,kept[i])
    d.delivered[i] += kept[i]
    d.returns[i] += kept[i]
    c.ledger[p.cargo] = (c.ledger[p.cargo] || 0) + p.load
  }
  p.load = 0
  p.cargo = null
  p.plant = null
}
export function provisions(c, p) {
  p.provisions = withdraw(c, 2 * dayFood)
  p.rations = totalKcal(p.provisions) / dayFood
}
export function returnRations(c, p) {
  if (p.provisions) deposit(c, p.provisions)
  p.provisions = null
  p.rations = 0
}
export function abandonFood(c, p) {
  if (p.provisions) add(c.diet.waste, p.provisions)
  if (p.loot) add(c.diet.waste, p.loot)
  p.provisions = p.loot = null
  p.rations = 0
}
// Hunger is an interface to the decision engine. One point represents
// 48 kcal of shortfall. No meal can pay for more than the current debt.
export function eat(c, p, onTrail = false, limit = dayFood) {
  const need = Math.min(limit, dayFood, Math.round(p.hunger * hungerKcal))
  const meal = onTrail ? draw(p.provisions, need) : withdraw(c, need)
  if (onTrail) p.rations = totalKcal(p.provisions) / dayFood
  const usable=totalKcal(meal)-recordMeal(c.diet,meal)
  add(c.diet.eaten, meal)
  c.onMeal?.(p.recipient ?? p, usable, onTrail ? "trail" : "pantry")
  p.hunger = Math.max(0, p.hunger - usable / hungerKcal)
}
export function expenditure(w, p, distance, winter, haul = p) {
  const age = (w.time - p.born) / yearHours(w)
  if(w.households && age<18){
    // FAO/WHO/UNU total daily expenditure already includes activity.
    // Include growth in infancy and a small deposition allowance thereafter.
    const kg = p.body.mass
    const kcal=age<.5 ? 500+140*age : age<.75 ? 615 : age<1 ? 686 : age<2 ? 894 :
      (p.sex?263.4+65.3*kg-.454*kg*kg:310.2+63.3*kg-.263*kg*kg)+25
    return Math.round(kcal*winter/DAY)
  }
  const growth = age < 3 ? 0.48 + 0.1 * age : age < 16 ? 0.78 + (0.22 * (age - 3)) / 13 : 1
  const budget=w.households?.energy
  const base = budget
    ? adultReference(p,w.calibration,true)*(p.body?.demand ?? 1)*winter
    : w.calibration?.meals && age >= 18
      ? adultReference(p, w.calibration, w.access?.people) * (p.body?.demand ?? 1) * winter
      : 2050 * (p.body?.demand ?? 1) * growth * (p.sex ? 0.96 : 1.04) * winter
  const pregnancy = p.due ? 450 * clamp(1 - (p.due - w.time) / (0.75 * yearHours(w))) : 0
  // During a persistence hunt, price the route actually run instead of
  // charging both the displacement allowance and a separate run.
  const walk = p.tracking?.at===w.time ? .97*(p.body?.mass??60)*p.tracking.metres/1000 :
    age < 3
      ? 0
      : distance *
        (budget ? 30*(w.region?.km ?? 0.22) : w.access?.people ? 30*w.region.km : 14 + (w.region ? 36 * w.region.km * (1-1/w.region.strip) : 0)) *
        ((p.body?.mass ?? 60) / 60) *
        (w.fieldwork?.logistics && haul?.cargo === 'meat'
          ? 1 + (1.6 * haul.load) / (p.body?.mass ?? 60)
          : w.returns && haul?.cargo==='fish'
            ? 1+1.6*haul.load/(p.body?.mass??60)
          : haul?.load
            ? 1.32
            : 1) *
        (w.weather ? 1.1 : 1)
  return Math.round(
    (base + pregnancy) / DAY + walk + (p.action === 'hunt' ? 24 : p.action === 'forage' ? 9 : 0),
  )
}
// Learn delivered energy per hour from all work hours, including failed pursuits
// and the loaded return journey. Smooth rare catches toward a shared prior.
export function spend(w, c, p, distance, winter, haul = p) {
  let cost = expenditure(w, p, distance, winter, haul)
  if(w.recovery && p.brushLeg){
    const brush=Math.round(distance*w.region.km*30*1.6*2/60)
    cost+=brush
    w.recovery.brushCost+=brush
    delete p.brushLeg
  }
  if(p.carriedMass){
    cost+=Math.round(distance*w.region.km*30*1.6*p.carriedMass/60)
    delete p.carriedMass
  }
  if(w.foodAccess && p.dugAt===w.time-1 && w.time-p.born>=18*yearHours(w)){
    // Gross cost replaces, rather than adds to, the stationary hourly rate.
    const stationary=expenditure(w,p,0,winter,haul)
    const timed=w.returns??w.timedDig
    const ticks=timed ? p.digTicks : 4
    if(timed)timed.adultTicks+=ticks
    let extra=Math.round(Math.max(0,Math.round(4.54*p.body.mass)-stationary)*ticks/4)
    if(w.overlapTest){
      // Sensitivity bound only. Two historical calibrations leave
      // different amounts of ordinary work implicit in daily expenditure.
      // Credit the difference once per active day, never against walking.
      const day=Math.floor((w.time-1)/DAY)
      if(p.digDay!==day){
        p.digDay=day
        const delta=adultReference(p,w.calibration,true)-adultReference(p,w.calibration,false)
        p.includedDig=Math.max(0,Math.round(delta*p.body.demand))
      }
      const included=Math.min(extra,p.includedDig)
      p.includedDig-=included
      w.overlapTest.included+=included
      extra-=included
    }
    w.foodAccess.digExpense+=extra
    cost+=extra
  }
  c.diet.expense += cost
  p.lastKcal = cost
  const i = p.action === 'home' ? source[haul?.cargo] : activity[p.action]
  if (w.calibration) watchDemand(w.calibration, p, (w.time - p.born) / yearHours(w), cost, i)
  w.onCost?.(p, cost, i, distance, haul)
  if (i !== undefined){
    c.diet.hours[i]++
    if(c.diet.workCost)c.diet.workCost[i]+=cost
  }
  return cost / hungerKcal
}
export function learnDiet(c,study) {
  const d = c.diet
  // Compare each task with a reference return for that task. A rare but
  // productive fishing ground can matter even when plants supply most energy.
  const reference = d.learnedRates ? [605, 577, 180] : [600, 400, 300]
  // Learn from successful and failed work, including pursuit and haul.
  // The expense was paid in spend(). This ranking never debits it again.
  const rates = d.returns.map((v,i)=>{
    const net=d.workCost?Math.max(0,v-d.workCost[i]):v
    return (net/reference[i]+24)/(d.hours[i]+24)
  })
  // Compare absolute net returns on the same scale. Treat a short
  // history as uncertain. Keep a floor so poor options can be revisited.
  const adaptive=study?.diet && d.workCost && c.size
  if(adaptive){
    study.stats.dietUpdates++
    for(let i=0;i<3;i++){
      const prior=24*reference[i]
      rates[i]=Math.max(1,(prior+d.returns[i]-d.workCost[i])/(24+d.hours[i]))
    }
  }
  const mean = totalKcal(rates) / 3
  let best = 0
  for (let i = 0; i < 3; i++) {
    const target = adaptive?clamp(rates[i]/mean,.6,1.5):clamp(rates[i]/mean,0.8,1.28)
    d.weights[i] += (adaptive?.25:.12) * (target - d.weights[i])
    if (d.weights[i] > d.weights[best]) best = i
    const retention=adaptive?Math.pow(.5,1/7):.93
    if(d.workCost)d.workCost[i]*=retention
    d.hours[i] *= retention
    d.returns[i] *= retention
  }
  const next = d.weights[best] > 1.09 && d.hours[best] >= 8 ? best : -1
  if (next !== d.focus) d.shifts++
  d.focus = next
}
export function prefer(c, options) {
  for (const option of options) {
    const i = activity[option[0]]
    if (i !== undefined) option[1] *= c.diet.weights[i]
  }
}
// Boundary starts when food arrives at a camp. Exclude overflow and field
// losses before delivery. Transfers, raids and provisions are internal.
export function energyBalance(w) {
  let kcal = w.nutrition.initial
  const stores = w.region ?? w.provisioning
  if (stores) {
    kcal -= stores.rot
    for (const a of stores.caches) kcal -= totalKcal(a.stock)
  }
  for (const { diet: d } of w.tribes)
    kcal += totalKcal(d.delivered) - totalKcal(d.eaten) - totalKcal(d.stock) - totalKcal(d.waste)
  for (const p of w.people) {
    if (p.provisions) kcal -= totalKcal(p.provisions)
    if (p.loot) kcal -= totalKcal(p.loot)
  }
  return kcal
}
