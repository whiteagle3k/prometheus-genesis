import {packPreference} from './foragingRisk.js'
import {contested} from './habitat.js'
import { strikeChance } from './access.js'
import { boarWeight } from './riverFood.js'
import { dietWeight, hareReach, huntingKey } from './dynamics.js'
import { terrain, screened, migrationSeason, rememberPasture, selectivity } from './herds.js'
import { edibleKg, fieldMeatKcal, preyWeight } from './calibration.js'
import { clamp, clearPath, dist, height, land, move, rand, spot } from './island.js'
import { DAY, yearHours, season } from './species.js'
import { zoneFor } from './scenarios.js'

// Older worlds share abstract portions. Field profiles share edible kilograms.
const portions = [48, 36, 2, 135, 23, 100, 0, 0, 0, 320]
export function yieldOf(w, a) {
  if (w.calibration?.packs) return edibleKg(w, a)
  if (!w.foodWeb) return a.profile.meat * a.body
  const growth = clamp((w.time - a.born) / a.maturity)
  return portions[a.kind] * a.body * (0.12 + 0.88 * growth)
}
export const edible = (w, a) => Math.max(1, Math.round(yieldOf(w, a)))

// Browse is vegetation people cannot gather. Roots and fruit remain a shared
// fallback when grazing fails. Spring and summer replenish the same stores.
export function growBrowse(w, patch) {
  const warmth = zoneFor(w).growth[season(w)]
  const moisture = w.weather ? 1.2 : 0.85
  // Long winter. Store a fraction of growth as dormant woody forage.
  // Never create a new food pulse when the growing season ends.
  if (w.fieldwork?.winter && w.setup?.zone !== 'tropics') {
    const growth =
      warmth * moisture * (0.24 + 0.28 * patch.genes.growth) * w.harvest * (w.region?.strip??1) * (w.conditions?.growth ?? 1) * (w.foraging?.climate?.growth ?? 1)
    // Phenology uses production per unit area, before grazing or storage caps.
    if (w.herds && season(w)===0) patch.flushRate=growth/(w.region?.strip??1)
    const habitat=w.region?.woodland??1
    // Limit winter carry-over to half the 90-day season per patch.
    // Wider strips still have to accumulate this from real growth.
    const cap=w.balance?Math.min(45,36*w.region.strip):36
    const reserve = Math.min(cap*habitat - (patch.dormant || 0), growth * habitat * 0.27)
    patch.dormant = (patch.dormant || 0) + reserve
    w.fieldwork.winterGrowth += reserve
    patch.browse = Math.min(7, (patch.browse ?? 0) + growth * habitat - reserve)
    return
  }
  patch.browse = Math.min(
    7,
    (patch.browse ?? 0) +
      warmth * moisture * (0.24 + 0.28 * patch.genes.growth) * w.harvest * (w.region?.strip??1) * (w.conditions?.growth ?? 1) * (w.foraging?.climate?.growth ?? 1),
  )
}

// One summer ration is the intake of a reference 117 kg hind. Use
// live mass rather than edible yield for both grazing and winter cover.
export function deerUnits(w,a){
  return (edibleKg(w,a,true)/117)**.75
}

// Normalize each species to its own reference adult. The standing
// browse budget, daily grazing and breeding pressure use the same units.
export function feedingUnits(w,a){
  if(w.trophic?.herd && a.kind===0)return deerUnits(w,a)
  if(w.habitat?.herd && a.kind===1)return (edibleKg(w,a,true)/80)**.75
  return 1
}

export function graze(w, a, patches) {
  // Winter/summer dry matter intake in red deer. Retain the old summer unit.
  let demand = w.winterDiet && a.kind===0 && season(w)===3 ? 59/89 : [1, 1, 0.35, 2, 1, 1.5, 0, 0, 0, 3][a.kind]
  let best,
    value = 0
  demand*=feedingUnits(w,a)
  if(w.trophic?.herd && a.kind===0)w.trophic.stats.herdDays++
  if(w.habitat?.herd && a.kind===1)w.habitat.stats.boarDays++
  const winter = w.fieldwork?.winter && season(w) === 3
  for (const g of patches) {
    const available = g.browse + (winter ? g.dormant || 0 : 0)
    if (!available) continue
    const d = dist(a, g)
    if (d >= 7) continue
    const score = Math.min(available, demand) / (1 + d)
    if (score <= value || !clearPath(a, g)) continue
    value = score
    best = g
  }
  if (!best) return 0
  if(w.recovery && a.kind===0 && terrain(w,a)===0)w.recovery.coverMeals++
  if(w.herds && a.kind===0) rememberPasture(w,a,best,best.browse+(winter?best.dormant||0:0))
  let n = Math.min(best.browse, demand)
  best.browse -= n
  if (winter && n < demand && best.dormant) {
    const used = Math.min(best.dormant, demand - n)
    best.dormant -= used
    w.fieldwork.winterGrazed += used
    n += used
  }
  w.foodWeb.grazed += n
  return n / demand
}

// After a shortage the animal searches visible neighbouring forage, then
// walks there through the normal movement loop. Never eat the target remotely.
export function seekBrowse(w,a,local){
  const winter=season(w)===3
  let best,score=0
  for(const g of local){
    const food=g.browse+(winter?g.dormant||0:0)
    if(food<1)continue
    const d=dist(a,g)
    if(d>14)continue
    const value=Math.min(food,8)/(d+2)
    if(value>score&&clearPath(a,g)){
      best=g
      score=value
    }
  }
  if(best&&!(a.flee>w.time)){
    if (w.balance || w.links?.mode === 'winterPaths') return { x: best.x, z: best.z }
    a.dest={x:best.x,z:best.z}
    a.home={...a.dest}
    w.region.browseTrips++
  }
}

// Temperate fruit ripens at different times. Underground storage organs are
// available longer. The tropical calendar retains the local wet/dry regime.
export function ripening(w, g) {
  if (w.setup?.zone === 'tropics' || [3, 10, 12].includes(g.kind)) return 1
  const berries = [0, 1, 2, 11].includes(g.kind)
  return (berries ? [0.35, 1, 0.18, 0] : [0.08, 0.28, 1, 0])[season(w)]
}

// Density signal at the start of the breeding day. Abundant foliage can
// support more young, but every animal must still find its own food.
export function browseIndex(w) {
  return w.groves.reduce((sum, g) => sum + g.browse, 0) / (7 * Math.max(1, w.groves.length))
}

// A pursued animal can detect an approaching hunter before contact. Roll
// once per encounter window, then choose a walkable route away from danger.
export function alertPrey(w, herd, people) {
  function warn(id, hunter) {
    const a = herd.get(id)
    if (!a || a.dead || a.flee > w.time || a.alertUntil > w.time || a.dependent(w.time)) return
    const d = dist(a, hunter)
    if (d < 1 || d > 9 || !clearPath(a, hunter)) return
    a.alertUntil = w.time + 12
    const wary=w.competition && a.waryUntil>w.time && hunter.action==='hunt'
    const detect=.18+.38*a.genes.agility
    if(wary)w.competition.waryChecks++
    if (rand(w.packs) > (wary?1-(1-detect)**2:detect)) return
    let best = d
    for (let i = 0; i < 6; i++) {
      const exit = spot(w.packs, a, 15, 7)
      const gap = dist(exit, hunter)
      if (gap <= best || !clearPath(a, exit)) continue
      best = gap
      a.dest = exit
    }
    if (best === d) return
    a.waterhole = null
    a.flee = a.evade = w.time + 8
    w.foodWeb.flights++
  }
  for (const p of people) if (p.action === 'hunt' && p.hunting) warn(p.hunting, p)
  for (const wolf of w.animals)
    if (wolf.kind === 7 && w.packs.targets[huntingKey(wolf)]) {
      const id=w.packs.targets[huntingKey(wolf)]
      if(!w.herds || herd.get(id)?.kind>=2) warn(id, wolf)
    }
}

export function startFoodWeb(w, mode) {
  w.foodWeb = { mode, trips: 0, arrivals: 0, grazed: 0, juvenileKills: 0, flights: 0 }
  for (const g of w.groves) g.browse = 3.5
  if (mode !== 'seasonal' || w.setup?.zone === 'tropics') return
  const stream = { seed: w.origin ^ 0x234d93a }
  let range
  for (const [i, a] of w.animals.filter((a) => a.kind === 0).entries()) {
    if (i % 4 === 0) {
      range = null
      // Candidate ranges within a walkable valley. Some herds stay resident.
      if (rand(stream) > 0.65) continue
      const winter = { ...a.home }
      const h = height(winter.x, winter.z)
      let best = -Infinity
      for (const patch of w.groves) {
        const d = dist(winter, patch)
        if (d < 21 || d > 52 || !land(patch.x, patch.z)) continue
        const rise = height(patch.x, patch.z) - h
        const score = rise + patch.genes.growth
        if (rise < 0.5 || score <= best || !clearPath(winter, patch)) continue
        best = score
        range = { winter, summer: { x: patch.x, z: patch.z } }
      }
    }
    if (range) a.range = range
  }
}

export function migrate(w, a, patches, byId) {
  if (!a.range || a.dependent(w.time)) return false
  const day = Math.floor((w.time % yearHours(w)) / DAY)
  const adaptive=w.herds && w.links.mode!=='fixedRange'
  const destination = adaptive ? migrationSeason(w,a,day,patches,byId) :
    day >= (w.yearDays ? 15 : 2) && day < (w.yearDays ? 245 : 32) ? 'summer' : 'winter'
  if (destination !== (a.rangeName ?? 'winter') && !a.migrating) {
    a.migrating = destination
    a.waterhole = null
    w.foodWeb.trips++
    if(w.herds){
      if(destination==='summer'){
        w.herds.departures++
        w.herds.springDays+=day
      }
      a.recalled=adaptive&&!!a.pastures?.[destination]
      if(a.recalled)w.herds.returns++
    }
  }
  if (!a.migrating || a.flee > w.time) return false
  if (a.migrating !== destination) {
    a.migrating = null
    return false
  }
  const goal = adaptive&&a.recalled ? a.pastures[destination] : a.range[destination]
  if (dist(a, goal) > 4) move(a, goal, a.pace * 0.8)
  if (dist(a, goal) <= 4) {
    a.rangeName = destination
    if(w.herds){
      w.herds.arrivals++
      if(a.recalled)w.herds.revisits++
    }
    a.home = { x:goal.x, z:goal.z }
    a.dest = a.migrating = null
    w.foodWeb.arrivals++
  }
  return true
}

// Compare attainable food with travel and handling. Small prey remain a
// fallback. Visibility and an unbroken path constrain the pack's final rush.
// Short local encounter memory, independent of total island abundance.
// The 10–35 kg window is live mass. Keep guarded piglets and large boar
// in the candidate set, without raising strike probability.
export function preyReturn(boarShare,kg,number){
  if(kg<10)return .65
  if(kg>35)return number<3?.65:.9
  return 1+.8*boarShare
}
export function quarry(w, leader, number, people=[]) {
  let deer=0,boar=0
  const share=leader.localBoarShare??.5
  let best,
    score = 0
  for (const a of w.animals) {
    if (a.dead || a.kind >= 6 || a.kind === 3 || a.evade > w.time) continue
    const d = dist(leader, a)
    if (d >= 13 || screened(w,a,d,13)) continue
    if(w.recovery && a.kind===0 && d>8 && a.shelter?.until>w.time &&
       dist(a,a.shelter)<1 && terrain(w,a)===0)continue
    // A group cannot cover its daily needs by repeatedly pursuing hares.
    // Take small prey opportunistically rather than abandoning a search route.
    if (w.links?.wolves && a.kind===2 && d>hareReach(w,leader)) continue
    const food = Math.min(yieldOf(w, a), (w.links?.wolves ? 12 : 6) * number)
    const risk = a.kind === 5 && number < 2 ? 3 : 1
    if(w.herds&&!clearPath(leader,a))continue
    if(w.habitat?.space && a.kind<2 && contested(w,leader,a,people,true))continue
    // Diminishing benefit of a large carcass when a pack may lose the surplus.
    const reward = w.herds && w.links.mode!=='neutral' && a.kind<2 ? Math.sqrt(food*12*number) : food
    const baseline=dietWeight(w,a.kind)
    const diet=w.riverFood?boarWeight(w,leader,a,baseline):baseline
    let value = (reward * preyWeight(w, a.kind)) / ((3 + d) * risk) * selectivity(w,a) * diet
    if(w.shortfall && a.kind<2){
      if(a.kind===1){
        boar++
        value*=preyReturn(share,edibleKg(w,a,true),number)
      }else deer++
    }
    if(w.winterDiet){
      // Discount distant chases by marginal travel cost, relative to a
      // conservative one-hunter expected share. Actual costs still use GPS.
      const walkKcal=d*w.region.km*(15800-9900)/(17.8*4.184)
      const chance=w.crossing?strikeChance(number):.13
      const expected=food*fieldMeatKcal*chance/(number*risk)
      value*=expected/(expected+walkKcal)
      if(w.crossing && a.kind<2){
        // Estimate a share of a kill, not the live weight of the animal.
        // Large quarry is costly for a solitary wolf. A visible juvenile
        // boar can be attractive even when deer supply more gross energy.
        const mass=edibleKg(w,a,true)
        const resistance=Math.max(1,mass/(35*Math.min(4,number)))
        const preferred=a.kind===1 && mass>=10 && mass<=35
        const yieldFactor=preferred ? (season(w)===3?1.15:1.35) : 1
        value*=yieldFactor/Math.sqrt(resistance)
      }
    }
    if(w.adaptation?.choice && a.kind<2)value*=packPreference(w,a,number)
    if(w.adaptation?.pack && a.kind===2 && w.ranges.packs[leader.pack].scarce){
      value*=number===1?2:1.25
      w.adaptation.stats.smallSearch++
    }
    if (value > score && (w.herds || clearPath(leader, a))) {
      score = value
      best = a
    }
  }
  if(w.shortfall && deer+boar){
    leader.localBoarShare=.8*share+.2*boar/(deer+boar)
    if(best?.kind===1)w.shortfall.boarTargets++
  }
  return best
}
