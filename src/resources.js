import {riverMovement} from './riverAccess.js'
import {recoverReach} from './riverRecovery.js'
import { assignLoad, burden, retainSireLoad } from './recessive.js'
import { intercept } from './running.js'
import {avoidRisk} from './foragingRisk.js'
import {shiftRange} from './habitat.js'
import {shelter} from './recovery.js'
import { driveStep } from './fieldCooperation.js'
import { herdCapacity, herdOpportunity } from './islandHerds.js'
import { seasonalCrop, dormantCrop } from './islandDiet.js'
import { mouseDay } from './woodMice.js'
import { avoidPeople, packStep, occupiedCamps, disturbed, leaveCamp, quietSpot, settleWildlife } from './disturbance.js'
import { seedAffinities } from './affinity.js'
import { packDay, survey, startDispersal, relocate, recruitment, returnScout } from './dynamics.js'
import { regroup, followBand } from './herds.js'
import { recordWalk, wolfStride } from './access.js'
import {
  WOLF,
  claim,
  takeMeat,
  breedPacks,
  pairWolves,
  travel,
  huntingParties,
  huntTogether,
  pupLoss,
} from './wolves.js'
import {
  browseIndex,
  seekBrowse,
  alertPrey,
  edible,
  yieldOf,
  migrate,
  ripening,
  graze as grazePlant, feedingUnits,
  growBrowse,
} from './foodWeb.js'
import { winterStock, growCrop, cropYear } from './calibration.js'
import {metabolicHour, wolfDeath} from './reserves.js'
import { wolfHours } from './territory.js'
import { hypot } from './island.js'
import { soilCapacity, addSoil, growFromSoil, decay } from './field.js'
import { zoneFor, abundance } from './scenarios.js'
import { initialSites } from './settlements.js'
import { layoutFor } from './earth.js'
import { activate } from './island.js'
import { actOnGoal } from './entities.js'
import { predatorStep } from './predators.js'
import { riverbank } from './riverbank.js'
import { sceneMetre } from './sceneScale.js'
import { clamp, dist, rand, spot, water, move, land, poolAt, clearPath, basin } from './island.js'
import {
  species, mammoth, localSpecies,
  dailyChance,
  firstOfMonth,
  season,
  yearHours,
  DAY,
  daysToHours,
  month,
  breedingYear,
} from './species.js'

const between = (w, min, max) => min + Math.floor(rand(w) * (max - min + 1))
export class Resource {
  constructor(w, type, pos, capacity, amount = capacity) {
    this.uid = ++w.lastResource
    this.type = type
    this.x = pos.x
    this.z = pos.z
    this.capacity = capacity
    this.amount = clamp(amount, 0, capacity)
  }
  get available() {
    return Math.floor(this.amount)
  }
  take(quantity) {
    if (!(quantity > 0 && Number.isFinite(quantity))) return 0
    const n = Math.min(this.available, Math.floor(quantity))
    this.amount -= n
    return n
  }
  replenish(n) {
    this.amount = clamp(this.amount + n, 0, this.capacity)
  }
}
export class Spring extends Resource {
  constructor(w, pos) {
    super(w, 'spring', pos, 110, 82)
  }
  daily(w) {
    this.replenish(
      ([27, 15, 23, 17][season(w)] + (w.weather ? 36 : 0)) * abundance(w) * (w.conditions?.water ?? 1),
    )
  }
}
// A reach is a population, so individual parentage is not simulated.
// Cohorts advance in February for trout and June for grayling. Only adults can be caught.
export class TroutReach extends Resource {
  constructor(w, bank) {
    super(w, 'trout', bank, Math.round(36*(w.region?.strip??1)), Math.round(between(w, 21, 30)*(w.region?.strip??1)))
    this.pool = poolAt(bank)
    this.river = basin(bank.x)
    this.eggs = 0
    this.young = [12, 10, 8].map(n=>Math.round(n*(w.region?.strip??1)))
  }
  daily(w) {
    if (!firstOfMonth(w)) return
    const m = month(w.time, w)
    if (w.riverRecovery) return recoverReach(w,this,m)
    if (m === (this.grayling?4:11)) this.eggs = Math.floor(this.available / 2) * 1000
    if (m === (this.grayling?6:2)) {
      const fry = Math.min(Math.floor(this.capacity/2), Math.floor(this.eggs * 0.003))
      this.eggs = 0
      this.take(Math.ceil(this.available * 0.25))
      this.replenish(this.young.pop())
      this.young = this.young.map((n) => Math.floor(n * 0.82))
      this.young.unshift(fry)
    }
  }
}
export class Deadwood extends Resource {
  constructor(w, pos) {
    super(w, 'wood', pos, 6, between(w, 2, 6))
  }
  daily(w) {
    this.replenish(w.weather ? 0.17 : 0.09)
  }
}
// A pulse takes both a chip of rock and stored sunlight. Only light renews.
export const stimulus = [2, 0, 1]
export class Deposit extends Resource {
  constructor(w, pos, kind) {
    super(w, 'mineral', pos, 2400)
    this.kind = kind
    this.charge = 500
    this.pulse = null
  }
  absorb(rain) {
    if (this.available) this.charge = Math.min(1000, this.charge + (rain ? 5 : 24))
  }
  release(time, method) {
    if (method !== stimulus[this.kind] || this.charge < 360 || !this.take(1)) return false
    this.charge = this.available ? this.charge - 360 : 0
    this.pulse = time
    return true
  }
}
export class Carcass extends Resource {
  constructor(w, animal, amount, origin = 'human') {
    super(w, 'carcass', animal, amount)
    if (w.packs) {
      this.origin = origin
      w.packs.meat[origin].created += amount
    }
    this.kind = animal.kind
    if(animal.woolly)this.woolly=true
    this.source = animal.uid
    if (w.frontier && (origin==='human' || origin==='wolf')) {
      if (animal.kind<2 && !animal.adult(w.time)) {
        const key=origin==='human' ? 'youngHuman' : 'youngWolf'
        w.frontier[key]++
        w.frontier[key+'Kg']+=amount
      }
      if (origin==='human' && amount>20) this.dressing=amount>65 ? 2 : 1
    }
    const hours = w.links?.wolves && amount >= 20 ? [60, 30, 72, 120] : [32, 18, 38, 64]
    this.expires = w.time + hours[season(w)]
  }
}
export class LivingResource extends Resource {
  constructor(w, type, pos, capacity, amount, parents, traits) {
    super(w, type, pos, capacity, amount)
    this.parents = parents.map((p) => p.uid)
    this.generation = 1 + Math.max(0, ...parents.map((p) => p.generation))
    this.genes = {}
    for (const key of traits) {
      const mean = parents.length
        ? parents.reduce((sum, p) => sum + p.genes[key], 0) / parents.length
        : 0.5
      this.genes[key] = clamp(mean + (rand(w) - 0.5) * (parents.length ? 0.14 : 0.88), 0.04, 0.96)
    }
    this.born = w.time
  }
}
export class Grove extends LivingResource {
  constructor(w, pos, kind, amount, parents = []) {
    super(w, 'grove', pos, 9*(w.region?.strip??1), amount, parents, ['growth', 'hardiness'])
    this.kind = kind
    if(w.range?.portions && [3,10,12].includes(kind))this.pieces=20
    if (w.field) {
      this.soil = pos.soil ?? soilCapacity
      if (!parents.length) w.field.initialSoil += this.soil
    }
    this.mature = parents.length ? w.time + yearHours(w) / 2 : 0
    this.rest = 0
  }
  get available(){
    return this.pieces ? Math.floor(this.amount*this.pieces+1e-8)/this.pieces : super.available
  }
  take(n){
    if(!this.pieces)return super.take(n)
    if(!(n>0 && Number.isFinite(n)))return 0
    const units=Math.min(this.available,Math.floor(n*this.pieces+1e-8)/this.pieces)
    this.amount=Math.max(0,this.amount-units)
    return units
  }
  harvest(w, n, smallFruit=false) {
    // The rest of a fruit unit stays on the plant. Keep the existing
    // whole-unit visibility threshold for ordinary gathering and grazing.
    const partial=smallFruit && w.subsistence && !this.pieces && (n===.2 || n===.4)
    const units = partial ? (this.available>=1 ? n : 0) : this.take(n)
    if(partial)this.amount-=units
    if (units && !this.available) this.rest = w.time + Math.round(30 - 15 * this.genes.hardiness)
    return units
  }
  daily(w) {
    if (w.field) addSoil(w, this, w.weather ? 0.24 : 0.12, 'weathering')
    if (w.foodWeb) growBrowse(w, this)
    if (w.frontier?.diet && seasonalCrop(w,this)) return
    if (w.calibration?.forest && (this.kind === 8 || this.kind === 11)) return growCrop(w, this)
    if (w.time < this.mature || w.time < this.rest) return
    const yieldRate = zoneFor(w).growth[season(w)] * (w.harvest ?? 1) * (w.conditions?.growth ?? 1) * (w.foraging?.climate?.growth ?? 1)
    const moisture = w.weather ? 1.26 : 0.74 + this.genes.hardiness * 0.35
    if (!yieldRate) {
      if (w.field) addSoil(w, this, Math.min(this.amount, 0.24) * 0.1, 'decay')
      // Buried roots and nuts persist longer than soft fruit.
      const loss = w.fieldwork?.winter && [3, 5, 10, 12, 13, 14].includes(this.kind) ? 0.012 : 0.24
      this.amount = Math.max(0, this.amount - loss)
    }
    const potential =
      yieldRate * moisture * (0.65 + 0.7 * this.genes.growth) * (w.foodWeb ? ripening(w, this) : 1)
    if (w.field) growFromSoil(w, this, potential)
    else this.replenish(potential*(w.region?.strip??1))
  }
}
export class Animal extends LivingResource {
  constructor(w, pos, kind, parents = [], sex) {
    super(w, 'animal', pos, 1, 1, parents, ['size', 'agility', 'stamina'])
    if (w.yearDays) this.yearDays = w.yearDays
    if (w.fieldwork?.kinship && kind === WOLF)
      this.grandparents = parents.flatMap((p) => p.parents ?? [])
    this.kind = kind
    if(w.agency)assignLoad(w,this,parents)
    if(kind===9 && localSpecies(w,kind)===mammoth)this.woolly=true
    // A spring-born wolf can first compete for a mate in its second
    // winter. The breeding season, kinship and pack vacancies still apply.
    if (kind === WOLF && parents.length && w.persistence?.wolves) this.breedingMonths = 22
    this.sex = sex ?? between(w, 0, 1)
    this.angle = rand(w) * Math.PI * 2
    this.home = { x: pos.x, z: pos.z }
    this.condition = 1
    this.cooldown = 0
    this.nextHeat = 0
    this.dest = this.path = this.pursuit = this.mate = this.pregnancy = this.waterhole = null
    this.flee = this.fedUntil = this.attempt = this.litters = 0
    if (!parents.length)
      this.born -= Math.round(
        yearHours(w) * (this.maturity / yearHours(w) + rand(w) * this.profile.life * 0.34),
      )
    this.end = this.born + Math.round(this.profile.life * yearHours(w) * (0.73 + 0.33 * rand(w)))
  }
  get profile() {
    return this.woolly ? mammoth : species[this.kind]
  }
  get maturity() {
    return Math.round(((this.breedingMonths ?? (this.sex ? this.profile.female : this.profile.male)) * yearHours(this)) / 12)
  }
  adult(t) {
    return t - this.born >= this.maturity
  }
  dependent(t) {
    return t - this.born < daysToHours(this.profile.nurse, this)
  }
  get dead() {
    return this.amount === 0
  }
  get pairRange() {
    return Math.max(3, 2.1 * this.profile.scale)
  }
  get body() {
    return 0.8 + 0.4 * this.genes.size
  }
  get pace() {
    return this.profile.speed * (0.8 + 0.4 * this.genes.agility) * (1-burden(this))
  }
  canMate(time) {
    const s = this.profile
    if (
      this.dead ||
      this.pregnancy ||
      this.condition < 0.48 ||
      !this.adult(time) ||
      this.cooldown > time ||
      this.nextHeat > time
    )
      return false
    if (month(time, this) < s.from || month(time, this) > s.to) return false
    return !this.sex || this.cycle !== breedingYear(time, this) || this.litters < s.quota
  }
  accepts(w, male) {
    if (
      !this.sex ||
      male.sex ||
      this.kind !== male.kind ||
      !this.canMate(w.time) ||
      !male.canMate(w.time)
    )
      return false
    return (
      !this.parents.includes(male.uid) &&
      !male.parents.includes(this.uid) &&
      !this.parents.some((id) => male.parents.includes(id))
    )
  }
  conceive(w, male) {
    if (dist(this, male) > this.pairRange || !this.accepts(w, male)) return false
    const s = this.profile
    let days = between(w, s.minDays, s.maxDays)
    if (this.kind === 8) {
      // The interval includes delayed implantation. Births fall in January or February.
      const start =
        (Math.floor(w.time / yearHours(w)) + 1) * yearHours(w) -
        (w.yearDays ? 59 * DAY : yearHours(w) / 6)
      days = clamp(
        between(w, 0, 44) + Math.round(((start - w.time) * 365) / yearHours(w)),
        s.minDays,
        s.maxDays,
      )
    }
    const cycle = breedingYear(w.time, w)
    this.litters = this.cycle === cycle ? this.litters + 1 : 1
    this.cycle = cycle
    const count = between(w, s.minYoung, s.maxYoung)
    this.pregnancy = {
      due: w.time + daysToHours(days, w),
      days,
      count,
      sire: {
        uid: male.uid,
        generation: male.generation,
        genes: { ...male.genes },
        ...(male.loadVariants ? {loadVariants:male.loadVariants} : {}),
        ...(w.fieldwork?.kinship && this.kind === WOLF ? { parents: [...male.parents] } : {}),
      },
    }
    // Minimum gap between conceptions. Annual season windows also apply.
    const gap =
      this.kind === 9
        ? between(w, 3, 9) * 365
        : this.kind === 8
          ? between(w, 2, 4) * 365
          : this.kind === 2
            ? days + 28
            : this.kind === 1
              ? days + 70
              : Math.max(300, days + 40)
    this.cooldown = w.time + daysToHours(gap, w)
    return true
  }
  deliver(w) {
    const pregnancy = this.pregnancy
    if (!pregnancy || this.dead || pregnancy.due > w.time) return []
    if(w.agency)retainSireLoad(w,pregnancy.sire)
    this.pregnancy = null
    this.condition = Math.max(0.35, this.condition - 0.14)
    return Array.from(
      { length: pregnancy.count },
      () => new Animal(w, spot(w, this, 1.6), this.kind, [this, pregnancy.sire]),
    )
  }
}

const collections = {
  groves: Grove,
  animals: Animal,
  springs: Spring,
  fish: TroutReach,
  wood: Deadwood,
  carcasses: Carcass,
}
const restored = new WeakSet()
export function hydrate(w) {
  activate(layoutFor(w.setup))
  if (restored.has(w)) return w
  if (w.ecologyVersion == null) {
    // Upgrade a v1 world in place once. Preserve old stores and never recreate extinct herds.
    const legacy = w.animals.length > 0 || w.series.length > 0
    w.ecologyVersion = 2
    w.lastResource = 0
    w.groves = w.groves.map((g) => new Grove(w, g, g.kind, g.amount))
    const banks = (w.network && !w.riverside && !w.setup?.sites ? initialSites : w.tribes).map((c) => c.spring)
    w.springs = banks
      .filter((p, i) => p && banks.findIndex((b) => b && b.x === p.x && b.z === p.z) === i)
      .map((p) => new Spring(w, p))
    for (const pos of water)
      if (w.springs.every((s) => dist(s, pos) > 12)) w.springs.push(new Spring(w, pos))
    w.fish = w.springs.map((s) => new TroutReach(w, s))
    if (w.riverside) {
      const edge = riverbank(layoutFor(w.setup), sceneMetre(w))
      for (const [i,s] of w.springs.entries()) {
        const {x,z,pool} = edge.at(s)
        for (const c of w.tribes)
          if (c.spring && c.spring.x === s.x && c.spring.z === s.z) c.spring={x,z}
        Object.assign(s,{x,z})
        Object.assign(w.fish[i],{x,z,pool})
      }
    }
    w.wood = w.groves.filter((g, i) => i % 5 === 0).map((g) => new Deadwood(w, g))
    w.carcasses = []
    const sex = species.map(() => 0)
    w.animals = w.animals
      .filter((a) => !a.dead)
      .map((a) => new Animal(w, a, a.kind, [], sex[a.kind]++ % 2))
    for (const [kind, s] of species.entries()) {
      if (legacy && kind < 8) continue
      let anchor
      for (
        let i = 0;
        i < (abundance(w) === 1 ? s.start : Math.max(2, Math.round((s.start * abundance(w)) / 2) * 2));
        i++
      ) {
        if (i % 4 === 0) {
          let attempts = 0
          do {
            const bank = w.springs[Math.floor(rand(w) * w.springs.length)]
            anchor = bank && i % 8 === 0 && kind !== 4 ? spot(w, bank, 8) : spot(w)
          } while (
            (w.setup?.geo !== 'earth' || ++attempts < 40) &&
            w.tribes.some((c) => dist(c, anchor) < 17)
          )
        }
        w.animals.push(new Animal(w, spot(w, anchor, 7), kind, [], i % 2))
      }
    }
    if (w.calibration?.prey) {
      // Draw the extra herds separately, retaining the original founders and map.
      const saved = w.seed
      w.seed = w.origin ^ 0x791a27a
      for (const [kind, density] of (w.region?.herds??winterStock).entries()) {
        const original = w.animals.filter((a) => a.kind === kind)
        const target = Math.round(density * abundance(w))
        let home
        for (let i = original.length; i < target; i++) {
          if (!home || i % 4 === 0) home = spot(w)
          w.animals.push(new Animal(w, spot(w, home, 7), kind, [], i % 2))
        }
      }
      w.seed = saved
    }
    if (abundance(w) !== 1)
      for (const r of [...w.fish, ...w.springs])
        r.amount = clamp(r.amount * abundance(w), 0, r.capacity)
    separate(w, 10)
    if (!legacy) settleWildlife(w)
    w.wildlife = species.map((s, k) => ({
      initial: w.animals.filter((a) => a.kind === k).length,
      born: 0,
      hunted: 0,
      lost: 0,
    }))
    for (const c of w.tribes) {
      c.wood = 8
      c.ledger = {
        attempts: 0,
        escapes: 0,
        kills: 0,
        injuries: 0,
        pursuits: 0,
        attacks: 0,
        maulings: 0,
        predatorDeaths: 0,
        predatorHours: 0,
        leanDays: 0,
        hungryDays: 0,
        monitored: 0,
        leanStreak: 0,
        longestLean: 0,
        meat: 0,
        fish: 0,
        casts: 0,
        caught: 0,
        fruit: 0,
        wood: 0,
        water: 0,
        spoiled: 0,
        shortages: 0,
      }
    }
  } else {
    for (const [key, Type] of Object.entries(collections))
      for (const item of w[key]) Object.setPrototypeOf(item, Type.prototype)
  }
  if (w.magic) {
    if (!w.magic.inheritance) {
      seedAffinities(w)
      w.magic.migratedAt = w.time
    }
    for (const d of w.deposits) Object.setPrototypeOf(d, Deposit.prototype)
  }
  restored.add(w)
  return w
}
export function growRiver(w) {
  if(w.riverAccess && firstOfMonth(w))riverMovement(w)
  for (const reach of w.fish) reach.daily(w)
  if(w.riverAccess)return
  // Spring dispersal moves existing adults within each river.
  if (w.time % yearHours(w) === 0)
    for (const reach of w.fish) {
      if (reach.available >= reach.capacity / 3) continue
      for (const donor of w.fish) {
        if (
          donor.grayling !== reach.grayling || donor.river !== reach.river ||
          donor.available <= donor.capacity / 2 ||
          dist(donor, reach) > 22
        )
          continue
        reach.replenish(donor.take(2))
      }
    }
}
export function grow(w) {
  if (w.frontier?.mice) mouseDay(w)
  if (w.calibration?.forest && w.time > yearHours(w) && w.time % yearHours(w) === DAY) cropYear(w)
  for (const s of w.springs) s.daily(w)
  growRiver(w)
  for (const s of w.wood) s.daily(w)
  for (const g of w.groves) g.daily(w)
  // A seed can replace an exhausted plant only if a mature plant invests fruit.
  for (let i = 0; i < 4; i++) {
    const index = Math.floor(rand(w) * w.groves.length),
      old = w.groves[index]
    if (!old || old.available || w.time < old.mature) continue
    // An exhausted perennial patch can be dormant. Allow competitive
    // replacement again in the growing season. No winter production.
    if(w.range?.adaptive && season(w)===3 && [3,10,12].includes(old.kind)){
      w.range.stats.rootDeferrals++
      continue
    }
    // A depleted perennial can survive below ground. Protect the rest
    // period and first 30 days of regrowth, without adding any biomass.
    if(w.habitat?.flora && old.pieces && old.rest && w.time<old.rest+30*DAY){
      w.habitat.stats.protectedRoots++
      continue
    }
    if (w.frontier?.diet && dormantCrop(w,old.kind)) continue
    if (w.calibration?.forest && (old.kind === 8 || old.kind === 11)) continue
    const donor = w.groves.find((g) => g.available >= 6 && dist(g, old) < 9)
    if (!donor || (w.calibration?.forest && (donor.kind === 8 || donor.kind === 11))) continue
    donor.take(1)
    w.groves[index] = new Grove(w, old, donor.kind, 0, [donor])
    if (old.dormant) w.groves[index].dormant = old.dormant
    if (w.foodWeb) w.groves[index].browse = old.browse
    w.patchRevision = (w.patchRevision || 0) + 1
  }
}
export function breed(w) {
  const groups = species.map(() => [])
  for (const a of w.animals) {
    a.mate = null
    if(w.shortfall && a.kind===0)delete a.rutHind
    if (w.packs && a.kind === WOLF) a.approach = null
    if (!a.dead) groups[a.kind].push(a)
  }
  // Compare actual standing food on 1 December with 90 days of
  // competing demand. Carry that signal into next year's breeding.
  if(w.balance && firstOfMonth(w) && month(w.time,w)===12){
    const food=w.groves.reduce((n,g)=>n+g.browse+(g.dormant??0),0)
    const need=[59/89,1,.35,2,1,1.5,0,0,0,3]
    const demand=groups.reduce((n,g,k)=>n+need[k]*(k<2
      ?g.reduce((sum,a)=>sum+feedingUnits(w,a),0):g.length),0)
    w.balance.winterCoverage=clamp(food/Math.max(1,90*demand))
  }
  const foliage = w.foodWeb ? browseIndex(w) : 0
  for (const [k, group] of groups.entries()) {
    const profile = species[k]
    if (w.packs && k === WOLF) {
      breedPacks(w, group)
      continue
    }
    const capacity = w.frontier?.herds && k<2 ? herdCapacity(w,k,foliage) :
      w.calibration?.prey && k < 2
        ? (w.region?.herds??winterStock)[k] * abundance(w) * (1 + 0.8 * foliage)
        : profile.capacity * (1 + foliage * (k === 2 ? 0.3 : k < 6 && k !== 3 ? 0.8 : 0))
    // Potential offspring still reserve a full slot. Current live
    // browsers contribute their own relative intake to crowding.
    const load=k<2?group.reduce((n,a)=>n+feedingUnits(w,a),0):group.length
    let pressure = (load + group.reduce((n, a) => n + (a.pregnancy?.count || 0), 0)) / capacity
    if (pressure >= 1) continue
    if (k === 7) {
      // The pack's reproduction also depends on the surviving prey base.
      const prey = groups.slice(0, 6).reduce((n, g, i) => n + (i === 3 ? 0 : g.length), 0)
      pressure = Math.max(pressure, (group.length * 22) / Math.max(1, prey))
      if (pressure >= 1) continue
    }
    if (k === 7 && group.some((a) => a.pregnancy || a.cycle === breedingYear(w.time, w))) continue
    for (const dam of group) {
      if (!dam.sex || !dam.canMate(w.time)) continue
      if (
        rand(w) >
        (w.frontier?.herds && k<2 ? herdOpportunity(w,dam,pressure) :
          dailyChance(w, (1 - pressure ** 3) * dam.condition * (k === 1 ? 0.08 : k === 9 ? 0.12 : 0.56)))
      )
        continue
      const range = k === 2 ? 22 : k === 1 ? 30 : 48
      let male,
        best = range
      for (const b of group)
        if (dam.accepts(w, b) && dist(dam, b) < best) {
          best = dist(dam, b)
          male = b
        }
      if (!male) continue
      dam.mate = male.uid
      if(w.shortfall && k===0){
        // A stag can approach only one calling hind at a time. Both must
        // still reach pairing distance before any conception can occur.
        w.shortfall.rutSearches++
        male.rutHind??=dam.uid
      }
      pressure += (profile.minYoung + profile.maxYoung) / 2 / capacity
      if (k === 7 || pressure >= 1) break
    }
  }
}
// Large animals need room, particularly around mothers and feeding areas.
function separate(w, passes) {
  const large = w.animals.filter((a) => !a.dead && a.profile.scale >= 1.4)
  for (let i = 0; i < passes; i++)
    for (let j = 0; j < large.length; j++) {
      const a = large[j]
      for (let k = 0; k < j; k++) {
        const b = large[k],
          dx = a.x - b.x,
          dz = a.z - b.z
        if (Math.abs(dx) > 6 || Math.abs(dz) > 6) continue
        const gap = (a.profile.scale * a.body + b.profile.scale * b.body) * 0.81
        const d = hypot(dx, dz)
        if (d >= gap) continue
        const f = d ? ((gap - d) * 0.51) / d : 0
        const u = d ? dx * f : Math.sin(a.uid),
          v = d ? dz * f : Math.cos(a.uid)
        if (land(a.x + u, a.z + v)) {
          a.x += u
          a.z += v
        }
        if (land(b.x - u, b.z - v)) {
          b.x -= u
          b.z -= v
        }
      }
    }
}
export function wildlifeStep(w, day, patches, near, people, log) {
  if (day) {
    grow(w)
    breed(w)
  }
  const herd = new Map(w.animals.map((a) => [a.uid, a]))
  if(w.links?.wolves){
    const pack=w.animals.filter(a=>a.kind===WOLF&&!a.dead)
    if(w.dynamics && day){
      survey(w)
      packDay(w,pack,herd)
    }
    if(w.access)recordWalk(w,pack)
    for(const a of pack) metabolicHour(w,a,herd.get(a.parents[0]),pack)
  }
  if(w.herds && (!w.herds.grouped || (day && w.time % (7*DAY) === 0))) regroup(w,herd)
  if (w.foodWeb) alertPrey(w, herd, people)
  if (w.packs) w.packs.targets = {}
  const parties = w.packs ? huntingParties(w, herd) : null
  const camps = occupiedCamps(w)
  const births = []
  for (const a of w.animals) {
    if (a.dead) continue
    if (w.fieldwork?.hunting && a.profile.party && (w.time + a.uid) % 3 === 0)
      a.print = { uid: a.uid, x: a.x, z: a.z, at: w.time }
    if (w.calibration && a.kind === WOLF) w.calibration.wolfHours++
    const young = a.dependent(w.time)
    let mother = young ? herd.get(a.parents[0]) : null
    if (young && a.kind===WOLF && w.persistence?.wolves && (!mother || mother.dead) && w.time-a.born>=28*DAY) {
      // Helpers only become an option after the first four weeks. No
      // fostering across packs. Milk transfers still debit the provider.
      mother = near(a,w.animals,5,b=>b.kind===WOLF && b.pack===a.pack && !b.dead && b.adult(w.time) && clearPath(a,b))
    }
    if (w.links?.wolves && a.kind===WOLF) {
      const early=day && young && pupLoss(w,a,mother,w.animals.filter(b=>b.kind===WOLF&&!b.dead&&b.pack===a.pack).length)
      if (early || a.kcal<=0 || w.time>=a.end) {
        if(early)w.packs.pupLosses++
        wolfDeath(w,a,mother,early)
        a.take(1)
        w.wildlife[a.kind].lost++
        continue
      }
    } else if (day) {
      if (
        young &&
        w.packs &&
        a.kind === WOLF &&
        pupLoss(
          w,
          a,
          mother,
          w.animals.filter((b) => b.kind === WOLF && !b.dead && b.pack === a.pack).length,
        )
      ) {
        a.condition = 0
        w.packs.pupLosses++
      } else if (young && (!mother || mother.dead)) a.condition -= 0.28
      else if (!young) {
        const local = patches(w, a)
        const intake = w.foodWeb && (a.kind < 6 || a.kind === 9) ? grazePlant(w, a, local) : 0
        const patch =
          intake >= 1
            ? null
            : near(a, local, 7, (g) => g.available > 0 && (!w.foodWeb || clearPath(a, g)))
        const graze = a.kind !== 7 && (a.kind !== 6 || (!(a.fedUntil > w.time) && a.condition < 0.65))
        let ration = intake
        if (graze && patch) {
          const need = a.kind === 9 ? 3 : 1
          ration += patch.harvest(w, Math.ceil(need * (1 - intake))) / need
        }
        // Carnivores eat from a kill or scavenge a finite carcass.
        if (!graze && !(a.fedUntil > w.time)) {
          const meat = near(
            a,
            w.carcasses,
            4,
            (c) => c.available && c.expires > w.time && clearPath(a, c),
          )
          if (meat)
            a.fedUntil =
              w.time +
              (a.kind === WOLF && w.nutrition ? wolfHours(w, a) : DAY) *
                takeMeat(w, meat, a.kind === 7 ? 2 : 1, a.kind === WOLF ? 'wolf' : 'fox')
        }
        if(a.agent && ration>0)a.agent.meal=w.time
        if(w.region?.browseTrips!=null && a.kind<2 && graze && ration<1) {
          seekBrowse(w,a,local)
        }
        const fed = graze ? (w.foodWeb ? ration >= 1 : !!patch) : a.fedUntil > w.time
        const deficit = -0.095 + 0.045 * a.genes.stamina
        a.condition = clamp(
          a.condition + (fed ? 0.14 : ration ? 0.14 * ration + deficit * (1 - ration) : deficit),
        )
      }
      // Spring recovery partly erases winter loss. A brief meal cannot
      // instantly restore a dam's preceding season of body condition.
      if(w.winterDiet && a.sex && a.kind<2)
        a.seasonCondition=(89*(a.seasonCondition??1)+clamp(a.condition))/90
      if (a.condition <= 0 || w.time >= a.end) {
        w.onUngulateLoss?.(a,a.condition>0?'age':young?'orphan':'food')
        if (w.packs && a.kind < 6 && (w.links?.wolves || (a.adult(w.time) && a.condition > 0))) {
          // A winter death leaves lean carrion. The remainder is inaccessible.
          const fraction=a.condition>0?0.5:0.25
          const remains = new Carcass(w, a, Math.max(1, Math.floor(yieldOf(w, a) * fraction)), 'natural')
          w.carcasses.push(remains)
        }
        a.take(1)
        w.wildlife[a.kind].lost++
        continue
      }
    }
    if (a.pregnancy && w.time >= a.pregnancy.due) {
      const litter = a.deliver(w)
      if(a.kind===1 && (w.returns || w.onLitter)){
        const m=month(w.time,w)
        if(w.returns && m>=3 && m<=5)w.returns.springBirths+=litter.length
        w.onLitter?.(m,litter.length)
      }
      if(w.dynamics && a.kind<2 && litter.length)recruitment(w,a)
      if (w.packs && a.kind === WOLF) {
        w.packs.litters++
        for (const pup of litter) pup.pack = a.pack
      }
      if (a.range)
        for (const calf of litter) {
          calf.range = a.range
          calf.rangeName = a.rangeName ?? 'winter'
          calf.home = { ...a.home }
        }
      births.push(...litter)
      w.wildlife[a.kind].born += litter.length
    }
    // Resolve a prepared shot before allowing the quarry a second full
    // hour of roaming. A dropped approach holds no subsequent hours.
    if(a.aimedAt===w.time-1 && !(a.flee>w.time))continue
    if(w.metricWildlife && (a.ranAt===w.time || (a.tracker?.at===w.time-1 &&
        !w.people[a.tracker.id]?.died && w.people[a.tracker.id]?.hunting===a.uid))) continue
    if (young && mother && !mother.dead) {
      if (mother.range && a.rangeName !== mother.rangeName && mother.rangeName) {
        a.rangeName = mother.rangeName
        a.home = { ...mother.home }
      }
      if (dist(a, mother) > Math.max(1.4, 1.9 * a.profile.scale)) packStep(w,a, mother, a.kind===WOLF && w.access?.packs ? wolfStride(w,mother) : mother.pace * 1.35)
      continue
    }
    // Let active predator encounters resolve below. Nursing young follow
    // the mother instead of scattering independently at the camp edge.
    if (camps && !(w.noWolfBuffer && a.kind===WOLF) && !a.pursuit && leaveCamp(w,camps,a)) continue
    if (a.kind === 8 && season(w) === 3) continue
    // Weaning precedes independence. Young wolves stay with the hunting group.
    if (a.kind === 7 && !a.adult(w.time) && !w.packs) {
      const adult = herd.get(a.parents[0])
      const leader =
        adult && !adult.dead
          ? adult
          : near(a, w.animals, 32, (b) => b.kind === 7 && !b.dead && b.adult(w.time))
      if (leader && dist(a, leader) > 3) {
        move(a, leader, leader.pace * 1.6)
        continue
      }
    }
    // Diagnostic control only. Keep hunting, carcass competition and bear encounters.
    if (
      (a.kind === 8 || (a.kind === WOLF && !w.foodWeb?.skipWolfEncounters)) &&
      predatorStep(w, a, people, log)
    )
      continue
    if (w.wildlifeResponse && avoidPeople(w,camps,a,people)) continue
    if (a.flee > w.time && a.dest && (a.kind === 7 || a.kind === 8)) {
      move(a, a.dest, a.pace * 1.55)
      continue
    }
    if (w.packs && a.kind === WOLF) {
      if (travel(w, a, herd) || pairWolves(w, a, herd)) continue
      if(w.dynamics && returnScout(w,a,wolfStride(w,a)))continue
      if(a.agent && (a.waterhole || a.agent.goal==='water') && !a.pursuit && a.flee<=w.time){
        const bank=near(a,w.springs,12,b=>b.available && !disturbed(camps,b,a.kind,2) && clearPath(a,b))
        if(bank){
          a.waterhole=bank.uid
          if(move(a,bank,a.pace)){
            if(bank.take(1))a.agent.action='drink'
            a.waterhole=null
          }
          continue
        }
        a.waterhole=null
      }
      const party = parties?.get(a.uid)
      if (party) huntTogether(w, a, party, near, Carcass, people, herd)
      continue
    }
    if (w.foodWeb && a.flee > w.time && a.dest && dist(a, a.dest) > 1) {
      move(a, a.dest, a.pace * 1.55)
      continue
    }
    if (w.subsistence && a.pressure && driveStep(w,a)) continue
    if(w.shortfall && a.rutHind!=null && !(a.flee>w.time)){
      const hind=herd.get(a.rutHind)
      if(hind?.mate===a.uid && hind.accepts(w,a) && !(hind.flee>w.time)){
        if(dist(a,hind)>a.pairRange)move(a,hind,a.pace)
        continue
      }
      delete a.rutHind
    }
    if (a.mate && !(a.flee > w.time)) {
      const mate = herd.get(a.mate)
      if (mate && a.accepts(w, mate)) {
        if (dist(a, mate) > a.pairRange) {
          move(a, mate, a.pace * 1.1)
          continue
        }
        a.conceive(w, mate)
      }
      a.mate = null
    }
    if(w.dynamics && a.kind<2){
      if(day)startDispersal(w,a)
      if(relocate(w,a,patches))continue
    }
    if (a.range && migrate(w, a, patches, herd)) continue
    if(w.adaptation?.memory && a.dangerSites && avoidRisk(w,a,patches))continue
    if (w.habitat?.move && a.kind<2 && shiftRange(w,a,patches)) continue
    if(w.agency && !a.waterhole && actOnGoal(w,a,camps,patches,near))continue
    // Stagger visits to nearby water. Calves follow their mothers above.
    if (a.profile.scale >= 1 && !(a.flee > w.time) && (w.time + a.uid) % DAY === 0) {
      const bank = near(a, w.springs, 12, (s) => s.available && !disturbed(camps,s,a.kind,2) && clearPath(a, s))
      if (bank) a.waterhole = bank.uid
    }
    if (a.waterhole) {
      const bank = w.springs.find((s) => s.uid === a.waterhole)
      if (bank?.available && !disturbed(camps,bank,a.kind) && !(a.flee > w.time)) {
        if (!move(a, bank, a.pace)) continue
        bank.take(1)
        if(a.agent){a.agent.action="drink";a.waterhole=null;continue}
      }
      a.waterhole = null
    }
    if(w.recovery && a.kind===0 && !(a.flee>w.time)){
      if(w.time%DAY===9 && !a.migrating)
        shelter(w,a,patches(w,a),g=>disturbed(camps,g,0))
      if(a.shelter?.until>w.time && a.condition>=.6 && !disturbed(camps,a.shelter,0)){
        if(dist(a,a.shelter)>.8)move(a,a.shelter,a.pace)
        continue
      }
    }
    if(w.herds && a.kind<2 && followBand(w,a,herd)) continue
    // Experimental contrast. Search before the next grazing period rather
    // than after going hungry. Do not interrupt flight or migration.
    if ((w.links?.mode === 'winterPaths' || (w.balance && a.condition<.85)) && a.kind < 2 && season(w) === 3 &&
        !(a.flee > w.time) && w.time % DAY >= 16) {
      if (w.time % DAY === 16) {
        a.browseGoal = seekBrowse(w, a, patches(w, a))
      }
      if (a.browseGoal) {
        move(a, a.browseGoal, a.pace)
        if (w.time % DAY === 23) a.browseGoal = null
        continue
      }
    }
    if (!a.dest || dist(a, a.dest) < 1 || rand(w) < 0.035) {
      const range = [16, 12, 8, 20, 11, 18, 17, 28, 21, 23][a.kind]
      if (a.kind === 7 && a.condition < 0.75) {
        const game = near(a, w.animals, 48, (b) => b.kind < 6 && b.kind !== 3 && !b.dead)
        if (game) a.home = { x: game.x, z: game.z }
      }
      a.dest = quietSpot(w,camps,a,spot(w, a.home, range),a.home,range)
    }
    const prey =
      (a.kind === 7 || (a.kind === 6 && a.condition < 0.65)) &&
      (a.adult(w.time) || w.time - a.born > yearHours(w) / 2) &&
      !(a.fedUntil > w.time)
        ? near(
            a,
            w.animals,
            a.kind === 7 ? 16 : 9,
            (q) =>
              !q.dead &&
              (q.kind === 2 || (a.kind === 7 && q.kind < 6 && q.kind !== 3)) &&
              clearPath(a, q),
          )
        : null
    if (
      (prey && w.metricWildlife ? intercept(w,a,prey,2.45) :
        move(a, prey || a.dest, prey ? 2.45 : a.pace * (a.flee > w.time ? 1.55 : 0.56))) &&
      prey &&
      rand(w) < (a.kind === 7 ? 0.07 : 0.025)
    ) {
      w.onUngulateLoss?.(prey,'wolf')
      prey.take(1)
      w.wildlife[prey.kind].lost++
      a.condition = 1
      // Divide the same edible yield used for human kills among nearby
      // hungry pack members. Large kills also leave scavengable remains.
      const origin = a.kind === WOLF ? 'wolf' : 'fox'
      claim(w, origin, prey, people)
      const meat = new Carcass(w, prey, edible(w, prey), origin)
      const pack = [a]
      if (a.kind === 7)
        for (const b of w.animals) {
          if (
            b.kind === 7 &&
            b !== a &&
            !b.dead &&
            !(b.fedUntil > w.time) &&
            dist(b, a) < 14 &&
            clearPath(a, b)
          )
            pack.push(b)
        }
      const portion = Math.min(14, Math.ceil(meat.available / pack.length))
      for (const wolf of pack) {
        const n = takeMeat(w, meat, portion, origin)
        if (n) wolf.fedUntil = w.time + DAY * n
      }
      if (meat.available) w.carcasses.push(meat)
    }
  }
  w.animals = w.animals.filter((a) => !a.dead).concat(births)
  separate(w, 1)
  w.carcasses = w.carcasses.filter((a) => {
    if (w.packs && a.origin && a.expires <= w.time) w.packs.meat[a.origin].spoiled += a.available
    if (w.field && a.expires <= w.time) decay(w, a, a.available)
    return a.available && a.expires > w.time
  })
}
