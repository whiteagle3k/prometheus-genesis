import { linePit } from './riverFood.js'
import { fishRatio, storeTarget, storageLives, smokeBatch } from './stewardship.js'
import { frost } from './winterAccess.js'
// Scenario assumptions and comparisons are documented in docs/seasons/README.md.
import { fishingValue } from './leanSeason.js'
import { dist, gridFor, returnSteps, clearPath, rand, clamp } from './island.js'
import { catchment, winterStock } from './calibration.js'
import { DAY, season, yearHours } from './species.js'
import { dayFood, totalKcal, withdraw, deposit, draw } from './nutrition.js'
import { decayStorage, packStorage, drawPerishable } from './seasonalStorage.js'
import { dailyDemand, riskDays } from './foodOutlook.js'
import { estimateCache } from './cacheTrips.js'

export function regionalRules(mode, layout, seed, range=false) {
  if (!['regional', 'compact', 'settled', 'fresh', 'hostile'].includes(mode))
    throw Error('Unknown regional model')
  const cells = gridFor(layout).cells.length
  // Scale dry cells, not the rectangular bounding box. Keep the existing
  // strip model for river length, vegetation and fish habitat.
  const area = range==='C' ? cells * (70/280)**2 :
    range && range!=='S' ? 72 / .0444 : mode === 'compact' ? catchment : 72 / 0.11
  // The grid is a projection. Valley strips grow with length, not total area.
  const strip = Math.sqrt(area / catchment)
  // Hold starting deer and boar counts fixed across paired runs.
  // Breeding capacity still depends on the new area and actual browse.
  const founders = range ? Math.sqrt(72 / .11 / catchment) : strip
  return {
    mode,
    area,
    km: Math.sqrt(area / Math.max(1, cells)),
    strip,
    herds: winterStock.map((n) => Math.round(n * Math.max(1, 0.1 * founders * founders))),
    mobile: mode !== 'settled',
    storage: mode !== 'fresh',
    restraint: mode !== 'hostile',
    seed: seed ^ 0x116c0ae,
    personHours: 0,
    campDays: 0,
    walkKm: 0,
    moves: 0,
    moveKm: 0,
    moveDays: [0, 0, 0, 0],
    caches: [],
    saved: 0,
    retrieved: 0,
    rot: 0,
    processed: 0,
    disputes: 0,
    defused: 0,
  }
}
export const cached = (w) => (w.region ?? w.provisioning)?.caches.reduce((n, a) => n + totalKcal(a.stock), 0) ?? 0
const here = (a, c) => a.x === c.x && a.z === c.z && a.owner === c.id
const local = (w, c) => (w.region ?? w.provisioning).caches.find((a) => here(a, c))
export function weatherCaches(w) {
  const f = w.region ?? w.provisioning
  for (const a of f.caches) {
    if (a.stock.length > 3) {
      const exposure = (season(w) === 3 ? 0.4 : 1) * (w.conditions?.spoil ?? 1)
      const before=w.onCacheWeather && a.stock.slice()
      f.rot += totalKcal(decayStorage(a.stock, exposure, true, false,
        w.steward?storageLives(w,a,frost(w)):undefined))
      w.onCacheWeather?.(a,before)
      continue
    }
    for (let i = 0; i < 3; i++) {
      const lost = Math.ceil(
        a.stock[i] * (season(w) === 3 ? 0.001 : 0.0025) * (w.conditions?.spoil ?? 1),
      )
      a.stock[i] -= lost
      f.rot += lost
    }
  }
  f.caches = f.caches.filter((a) => totalKcal(a.stock))
}
// A winter of local storage capacity, not a guaranteed quantity of food.
function cacheDays(w) {
  return w.households?.stores ? (w.yearDays ? 90 : 12) : (w.yearDays ? 60 : 8)
}
export function preserve(w, c, alive) {
  const f = w.region ?? w.provisioning
  if (!f.storage || !c.size) return
  let a = local(w, c)
  // Use measured consumption to release a forecast deficit before
  // a lean day. Never re-pack the withdrawal in the same shift.
  const winter=w.lean && season(w)===3
  const gap=c.outlook?.gap??0
  const daily = winter ? Math.ceil(dailyDemand(c)*(1+Math.min(.5,gap/7))) : c.size * dayFood
  const stock = totalKcal(c.diet.stock)
  const keeper = alive.find(
    (p) =>
      p.tribe === c.id &&
      !p.died &&
      w.time - p.born >= 14 * yearHours(w) &&
      dist(p, c) < 6 &&
      p.energy >= 10,
  )
  if (!keeper) return
  const stored = a ? totalKcal(a.stock) : 0
  // During a predicted shortfall keep one measured day at the hearth.
  // Never draw and re-pack the withdrawal in the same shift.
  const buffer=w.limits?.store && !winter && gap>=1 && !c.relocation
  const refill=buffer?Math.ceil(dailyDemand(c)):w.steward ? Math.max(daily,Math.ceil(1.35*dailyDemand(c))) : daily
  if (stored && stock < refill) {
    const requested=Math.min(stored, refill - stock, 180 * dayFood - stock)
    const priority=w.trophic?.cache && a.stock.length>=9
    const food=priority?drawPerishable(a.stock,requested,storageLives(w,a,frost(w),false)):draw(a.stock,requested)
    if(priority){
      w.trophic.stats.priorityDraws++
      w.trophic.stats.rootDraw+=food[3]
    }
    if(w.steward)w.steward.stats.pantryDraw+=totalKcal(food)
    deposit(c, food)
    f.retrieved += stored - totalKcal(a.stock)
    if(winter)w.lean.stats.winterDraw+=stored-totalKcal(a.stock)
    keeper.energy -= 1
    return
  }
  if (w.resilience?.retrieval && c.noRecacheUntil > w.time) return
  if(w.riverAccess && storeRiverSurplus(w,c,keeper,Math.max(daily,refill)))return
  if(!w.riverAccess && winter && c.fire>0 && c.wood>=1 && stock>daily){
    // Dry surplus fish in small batches at the hearth. The preserved
    // subset remains in pantry stock and the loss enters normal waste.
    const food=c.diet.stock
    const n=Math.floor(Math.min(food[2]-food[8],stock-daily,dayFood*2))
    if(n>=dayFood/2){
      const loss=Math.ceil(n*.1)
      food[2]-=loss
      food[8]+=n-loss
      c.food=totalKcal(food)/dayFood
      c.diet.waste[2]+=loss
      w.lean.stats.dryFish+=n-loss
      c.wood--
      keeper.energy-=5
    }
  }
  if (season(w) === 3 || c.fire <= 0 || c.wood < 1) return
  const autumn=w.lean && season(w)===2 && stored<(w.winterDiet && !w.fixedAutumn?storeTarget(w,c):14)*dailyDemand(c)
  const keep=buffer?refill:autumn?Math.min(daily*1.5,Math.max(daily,1.15*dailyDemand(c))):daily*1.5
  if(w.steward && stored>=storeTarget(w,c)*dailyDemand(c))return
  const batch = Math.floor(
    Math.min(stock - keep, cacheDays(w) * daily - stored, (keeper.know?.rack ? 10 : 5) * dayFood),
  )
  if (batch < (buffer?dayFood/2:dayFood)) return
  if(buffer && batch<dayFood)w.limits.stats.smallBatches++
  if(autumn)w.lean.stats.autumnBatches++
  if (!a) {
    a = { owner: c.id, x: c.x, z: c.z, stock: [0, 0, 0] }
    f.caches.push(a)
  }
  const food = withdraw(c, batch)
  if(buffer)w.limits.stats.packedKcal+=totalKcal(food)
  if(w.riverFood)linePit(w,c,a,food,keeper)
  if(w.steward)smokeBatch(w,c,a,food,keeper)
  if (food.length > 3) {
    const before=c.diet.waste[1]
    packStorage(food, a.stock, c.diet.waste, f)
    w.onChain?.('meatPrep',c.diet.waste[1]-before)
  }
  else for (let i = 0; i < 3; i++) {
    const loss = Math.ceil(food[i] * 0.1)
    a.stock[i] += food[i] - loss
    c.diet.waste[i] += loss
    f.saved += food[i] - loss
    f.processed += loss
  }
  c.wood--
  keeper.energy -= 5
}
export function gatherNeed(w, c, need) {
  if(w.limits?.store && c.size && c.outlook?.gap>=1 && riskDays(w,c)<2)
    need=Math.max(need,1+.2*Math.min(1,c.outlook.gap/7))
  // Build reserves while durable crops are available. No change to
  // harvest rates, capacity, fuel cost, processing losses or spoilage.
  if(w.winterDiet && !w.fixedAutumn && season(w)===2 && c.size){
    const target=storeTarget(w,c)
    const days=totalKcal(local(w,c)?.stock ?? [0,0,0])/dailyDemand(c)
    if(days>=target)return c.outlook?.warning?Math.max(need,1.08):need
    if(c.food<5*c.size)return Math.max(need,1+.2*(1-days/target))
  }
  if(w.lean && season(w)===2 && c.size && c.food<5*c.size){
    const stored=local(w,c)
    if(!stored || totalKcal(stored.stock)<14*dailyDemand(c))
      need=Math.max(need,1.12)
  }
  if(w.range?.adaptive && season(w)===2 && c.size && c.food<3.5*c.size){
    const stock=local(w,c)
    if((!stock || totalKcal(stock.stock)<14*dailyDemand(c)) && need<1.12){
      need=1.12
      w.range.stats.autumnEffort++
    }
  }
  if (w.resilience?.planning && c.outlook?.warning) need=Math.max(need,1.08)
  if (!(w.region ?? w.provisioning)?.storage || season(w) === 3 || !c.size) return need
  const a = local(w, c)
  const days = a ? totalKcal(a.stock) / (c.size * dayFood) : 0
  if(w.steward && a && totalKcal(a.stock)>=storeTarget(w,c)*dailyDemand(c))return need
  if (days >= cacheDays(w) || c.food >= 3.5 * c.size) return need
  if(w.households?.stores && season(w)===2)
    return Math.max(need,0.94+0.18*(1-days/cacheDays(w)))
  return Math.max(need, season(w) === 2 ? 0.94 : 0.78)
}

// Nearby scouts remember a snapshot. Later decisions cannot see the current
// state of a distant clearing. Only the camp's own caches have known locations.
function survey(w, s) {
  let value = 0,
    hardy = 0
  for (const g of w.groves) {
    if (Math.abs(g.x - s.x) > 11 || dist(g, s) > 11 || !clearPath(s, g)) continue
    value += g.available
    if ([3, 5, 8, 10, 12, 13, 14].includes(g.kind)) hardy += g.available
  }
  for (const a of w.animals)
    if (a.kind <= 2 && !a.dead && dist(a, s) < 11) value += a.kind === 2 ? 2 : 7
  let shallows=0
  for (const r of w.fish) if (dist(r, s) < 11) {
    value += r.available * 0.5 * (w.steward?fishRatio:1)
    if(w.lean && clearPath(s,r))shallows+=r.available
  }
  const bank = w.springs.find((r) => s.spring && r.x === s.spring.x && r.z === s.spring.z)
  return { at: w.time, value, hardy, ...(w.lean?{shallows}:{}), water: bank?.available || 0 }
}
export function scout(w, p, c) {
  if ((c.scanned ?? 0) > w.time) return
  for (const index of c.known) {
    const s = w.sites[index]
    if (dist(s, p) > 9 || !clearPath(p, s)) continue
    if (c.reports?.[index]?.at > w.time - 7 * DAY) continue
    const report = survey(w, s)
    if (w.persistence?.mobility) report.cache = cacheValue(w, s, c.id)
    ;(c.reports ??= {})[index] = report
    c.scanned = w.time + 12
    break
  }
}
function cacheValue(w,s,id) {
  const a = local(w, { ...s, id })
  return a ? Math.min(180, totalKcal(a.stock) / dayFood * 2) : 0
}
// Keep the same seasonal foods, scarcity response and value of nearby caches
// for both the archived regional run and the physical walking experiment.
export function regionalDestination(w,c,urgent) {
  const f = w.region
  const cacheAt = (s) => cacheValue(w,s,c.id)
  const winter = season(w) === 3
  const late = season(w) === 2 || winter
  const worth = (r) => fishingValue(w,r) + (late ? r.value * (winter ? 0.25 : 0.75) + r.hardy : r.value)
  const plan=w.resilience?.migration
  const hungry=plan && riskDays(w,c)<2
  const cacheScore=s=>Math.min(14,estimateCache(w,c,s)/dailyDemand(c))*(hungry?9:4)
  let score = worth(survey(w, c)) * (urgent ? 0.8 : 1.15) + (plan?cacheScore(c):cacheAt(c))
  let best
  for (const [id, r] of Object.entries(c.reports)) {
    const s = w.sites[id]
    if (!s || r.water < c.size || dist(c, s) < 14) continue
    const recent = w.time - r.at <= 90 * DAY
    if (!recent && !(plan && hungry && estimateCache(w,c,s)>=dailyDemand(c)*2 && w.time-r.at<yearHours(w)) &&
        (w.persistence?.mobility || !winter || !cacheAt(s))) continue
    if (w.tribes.some((other) => other !== c && other.size && dist(other, s) < 17)) continue
    if (w.persistence?.mobility && w.tribes.some(other =>
      other !== c && other.relocation && !other.relocation.returning &&
      dist(w.sites[other.relocation.site],s) < 17)) continue
    const path = returnSteps(s, c)
    if (w.campNetwork ? Math.max(dist(c,s),path)*f.km>15 : path>44) continue
    const cache = plan?cacheScore(s):w.persistence?.mobility ? (r.cache ?? 0) : cacheAt(s)
    const value =
      (recent ? worth(r) * (1 - (w.time - r.at) / (360 * DAY)) : 0) + cache - path * f.km * 2
    if (value > score) {
      best = s
      score = value
    }
  }
  if(best && w.lean && fishingValue(w,c.reports[best.index]))w.lean.stats.fishSites++
  if(plan && best && estimateCache(w,c,best)>0) {
    const stats=w.resilience.stats
    stats.cacheDestinations=(stats.cacheDestinations??0)+1
  }
  return best
}
export function migrateCamp(w, c, members, log) {
  const f = w.region
  if (
    w.persistence?.mobility || !f.mobile ||
    !members.length ||
    !c.reports ||
    members.some((p) => p.settling && w.time - p.born >= 3 * yearHours(w))
  )
    return
  const age = (w.time - (c.relocated ?? c.founded)) / DAY
  const urgent = c.ledger.leanStreak >= 2
  if (age < (urgent ? 18 : 55) || w.time % (7 * DAY)) return
  const carrying = members.filter(
    (p) => w.time - p.born >= 14 * yearHours(w) && p.hp > 30 && !p.load && dist(p, c) < 7,
  )
  if (!carrying.length || carrying.length < Math.ceil(c.size / 4)) return
  const portable = carrying.length * 4 * dayFood
  if (totalKcal(c.diet.stock) > portable) return
  const best = regionalDestination(w,c,urgent)
  if (!best) return
  // The departure site remains known, including its buried supplies.
  const previous = w.sites.findIndex((s) => s.x === c.x && s.z === c.z)
  if (previous >= 0) c.reports[previous] = survey(w, c)
  const from = { x: c.x, z: c.z },
    to = { x: best.x, z: best.z }
  const km = returnSteps(best, c) * f.km
  f.moves++
  f.moveDays[season(w)]++
  f.moveKm += km
  w.movements.push({
    at: w.time,
    kind: 'seasonal',
    from: c.id,
    to: c.id,
    origin: from,
    destination: to,
    km,
    ids: members.map((p) => p.id),
  })
  Object.assign(c, to, {
    spring: { ...best.spring },
    relocated: w.time,
    fire: 0,
    wood: Math.min(c.wood, carrying.length),
    water: Math.min(c.water, 2 * carrying.length),
  })
  for (const p of members) {
    p.settling = w.time - p.born >= 3 * yearHours(w)
    p.dest = p.bed = p.patch = p.path = p.work = p.trek = p.trail = p.killSite = p.hunting = null
    p.raiding = false
    if (p.provisions || p.flask) p.returning = true
    if (carrying.includes(p)) p.energy = Math.max(0, p.energy - 6)
  }
  log(w, carrying[0], c.name + ' · seasonal move · ' + km.toFixed(1) + ' km', 'migration')
  return true
}

// Distinguish a stressful encounter from an attack. A dispute is a single
// episode, even when both people continue working next to each other.
export function defuse(w, p, q, threat, grudge, aggression, kin, bond) {
  const r = w.region ?? w.provisioning
  if (!r?.restraint) return false
  if (p.truce > w.time || q.truce > w.time) return true
  r.disputes++
  const odds =
    (threat ? 0.14 : grudge ? 0.025 : 0.004) *
    clamp(aggression, 0.15, 1.5) *
    (kin ? 0.25 : 1) *
    (1 - 0.65 * bond)
  p.truce = q.truce = w.time + (threat ? 12 : 3 * DAY)
  // A short year has fewer opportunities for escalation. Match cumulative
  // exposure using the same conversion as the other calendar hazards.
  const risk = w.exchange && !w.yearDays ? -Math.expm1(Math.log1p(-odds) * 365 / 48) : odds
  if (rand(r) < risk) return false
  r.defused++
  p.anger = (p.anger || 0) * 0.4
  if (p.grudges && rand(r) < 0.5) delete p.grudges[q.id]
  return true
}

// Process only fresh fish, never another share of previously dried stock.
// Debit the same fuel, effort and yield loss as the ordinary cache path.
export function storeRiverSurplus(w,c,keeper,daily){
  const pantry=c.diet.stock
  if(pantry.length<9 || c.fire<=0 || c.wood<1 || keeper.energy<15)return false
  let a=local(w,c)
  const stored=a?totalKcal(a.stock):0
  const batch=Math.floor(Math.min(pantry[2]-pantry[8],totalKcal(pantry)-daily,
    cacheDays(w)*daily-stored,(keeper.know?.rack?4:2)*dayFood))
  if(batch<600)return false
  if(!a){
    a={owner:c.id,x:c.x,z:c.z,stock:[0,0,0]}
    w.region.caches.push(a)
  }
  const food=[0,0,batch,0,0,0,0,0,0]
  pantry[2]-=batch
  c.food=totalKcal(pantry)/dayFood
  const fuel=c.wood
  if(w.steward)smokeBatch(w,c,a,food,keeper)
  const smoked=c.wood<fuel
  packStorage(food,a.stock,c.diet.waste,w.region)
  w.riverAccess[smoked?'smoked':'dried']+=food[2]
  c.wood--
  keeper.energy-=5
  return true
}
