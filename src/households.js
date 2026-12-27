import { partners } from './alliances.js'
import { donorReserve } from './community.js'
import { familyClaim } from './leanSeason.js'
import { nursingBudget, mobilise } from './winterAccess.js'
import { familyStarts } from './founders.js'
import { dist, clearPath } from './island.js'
import { yearHours, DAY } from './species.js'
import {
  eat,
  dayFood,
  hungerKcal,
  totalKcal,
  draw,
  deposit,
  withdraw,
  returnRations,
} from './nutrition.js'

export function householdRules(profile, seed) {
  const level = [
    'care',
    'energy',
    'stores',
    'local',
    'open',
    'family',
    'packed',
    'foster',
    'protected',
    'shared',
    ...familyStarts,
  ].indexOf(profile)
  if (level < 0) throw Error('Unknown household profile')
  return {
    profile,
    energy: level >= 1,
    stores: level >= 2,
    local: level >= 3,
    open: profile === 'open',
    family: level >= 5,
    packed: level >= 6,
    foster: level >= 7,
    protected: level >= 8,
    ...(level >= 9
      ? {
          care: {
            otherMilk: 0,
            withMother: 0,
            helpers: 0,
            grandmothers: 0,
            peers: 0,
            lessons: 0,
            grandLessons: 0,
            drinks: 0,
          },
        }
      : {}),
    seed: seed ^ 0x545277,
    stats: { milk: 0, cost: 0, childMeals: 0, rescued: 0, joins: 0, arrivals: 0 },
  }
}

// WHO complementary feeding estimates through 23 months. The third year
// is an explicit taper hypothesis. No milk production by arbitrary adults.
export function milkTarget(age) {
  return age < 0.5
    ? Infinity
    : age < 0.75
      ? 413
      : age < 1
        ? 379
        : age < 2
          ? 346
          : Math.max(0, 346 * (3 - age))
}

// A carried infant and carrier occupy the same end of a walking leg.
// Only a handoff recorded on the preceding tick can move the infant here.
// Independent travel, a missed hour or a change of camp breaks the link.
export function followCarrier(w,p){
  const link=p.carriedBy
  if(!link)return
  delete p.carriedBy
  const adult=w.people[link.id]
  if(link.at!==w.time-1 || w.time-p.born>=yearHours(w)/2 ||
     p.died || p.passage || !adult || adult.died || adult.hp<=0 || adult.passage ||
     adult.tribe!==p.tribe || p.tribe!==link.camp ||
     dist(link,p)>.21 || Math.hypot(adult.lastX-link.x,adult.lastZ-link.z)>.01 ||
     !Number.isFinite(adult.lastX) || !Number.isFinite(adult.lastZ))return
  const moved=dist(adult,p)
  if(moved>5)w.logisticsStudy.separated++
  p.x=adult.x
  p.z=adult.z
  w.logisticsStudy.carriedHours++
}

export function nurse(w, p, alive) {
  const a = (w.time - p.born) / yearHours(w)
  const target = milkTarget(a)
  if (!target || !p.hunger) return
  let mother = w.people[p.parents[0]]
  if (w.households.care) return sharedNursing(w, p, alive, mother, target)
  if (!mother || mother.died || mother.hp <= 0 || dist(mother, p) > 5) {
    mother = alive.find(
      (m) =>
        m.sex &&
        !m.died &&
        m.hp > 0 &&
        m.lactatingUntil > w.time &&
        dist(m, p) <= 3 &&
        m.hunger < 70,
    )
  }
  if (!mother) return
  if (w.households.family && mother.hunger > 48 && atTable(w,mother,w.tribes[mother.tribe]))
    eat(w.tribes[mother.tribe], mother)
  // One shared production limit per mother per hour, including wet nursing.
  if (mother.milkAt !== w.time) {
    mother.milkAt = w.time
    mother.milkUsed = 0
  }
  // Older children are processed first in the census. Hold the milk-only
  // infant's turn until it has had a chance to feed, regardless of birth order.
  if (w.households.protected && a >= 0.5) {
    const infant = w.people[mother.youngest]
    if (
      infant &&
      !infant.died &&
      w.time - infant.born < yearHours(w) / 2 &&
      dist(infant, mother) <= 5 &&
      infant.fedAt !== w.time
    )
      return
  }
  if (w.households.protected && a < 0.5) p.fedAt = w.time
  const capacity = Math.min(
    30 - mother.milkUsed,
    Math.floor(Math.max(0, 85 - mother.hunger) * hungerKcal * 0.8),
  )
  const quota = Number.isFinite(target)
    ? Math.floor((target * ((w.time % DAY) + 1)) / DAY) -
      Math.floor((target * (w.time % DAY)) / DAY)
    : capacity
  const amount = Math.min(Math.floor(p.hunger * hungerKcal + 1e-8), quota, capacity)
  if (amount <= 0) return
  transferMilk(w, p, mother, amount)
}

function transferMilk(w, p, mother, amount, reserveCost=0) {
  const cost = amount / 0.8
  w.onIntake?.(p, amount, 'milk')
  w.onIntake?.(mother, cost, 'nursing')
  if(w.returns && mother.id===p.relief)w.returns.careFeeds+=amount
  mother.milkUsed += amount
  mother.hunger += (cost-reserveCost) / hungerKcal
  p.hunger = Math.max(0, p.hunger - amount / hungerKcal)
  const s = w.households.stats
  s.milk += amount
  s.cost += cost
}

// Withdraw only at the occupied hearth, from the camp's own cache.
// A present keeper must spend effort to open the store.
function serve(w, c, p, alive) {
  const stores = w.region ?? w.provisioning
  const debt = Math.min(dayFood, Math.floor(p.hunger * hungerKcal))
  if (debt <= 0) return
  let food = totalKcal(c.diet.stock)
  if (food < debt) {
    const cache = stores.caches.find(
      (a) => a.owner === c.id && a.x === c.x && a.z === c.z && totalKcal(a.stock),
    )
    const keeper =
      cache &&
      alive.find(
        (a) =>
          !a.died &&
          a.hp > 0 &&
          a.tribe === c.id &&
          w.time - a.born >= 14 * yearHours(w) &&
          atTable(w,a,c) &&
          a.energy >= 1,
      )
    if (keeper) {
      const ration = draw(cache.stock, debt - food)
      stores.retrieved += totalKcal(ration)
      deposit(c, ration)
      keeper.energy--
      food = totalKcal(c.diet.stock)
    }
  }
  if (!food) return
  const was = p.hunger
  eat(c, p, false, debt)
  const paid = food - totalKcal(c.diet.stock)
  w.households.stats.childMeals += paid
  if (was > 95 && p.hunger <= 95) w.households.stats.rescued++
  w.provisioning.shared += paid
  w.provisioning.children++
  w.provisioning.recipients++
}

// Pantry meals require local attendance. A carried ration and lactation
// remain separate transactions.
export function atTable(w,p,c){
  return dist(p,c)<=(w.logisticsStudy?.sharing ? .15/w.region.km : 6)
}

// A bounded bid for the next six hours of food when reserves run out.
// This changes queue order only. It never raises anyone's intake limit.
export function reserveClaim(p){
  const horizon=Math.min(dayFood,Math.max(0,6*(p.lastKcal??dayFood/DAY)))
  return Math.floor(Math.max(0,horizon-(p.reserve??horizon)))
}

// Equalise unmet need from the highest hunger score down. Partial
// portions are integer kcal, with vulnerability breaking the last ties.
function byNeed(w,c,queue,keeper){
  let required=0
  for(const entry of queue){
    entry.debt=Math.floor(entry.p.hunger*hungerKcal)
    entry.limit=Math.min(dayFood,entry.debt)
    if(w.lean)entry.debt+=entry.claim
    if(w.logisticsStudy?.sharing)entry.debt+=reserveClaim(entry.p)
    required+=entry.limit
  }
  let stock=totalKcal(c.diet.stock)
  if(stock<required && !c.relocation){
    const a=w.region.caches.find(s=>s.owner===c.id && s.x===c.x && s.z===c.z && totalKcal(s.stock))
    if(a && keeper){
      const ration=draw(a.stock,Math.min(required,180*dayFood)-stock)
      w.region.retrieved+=totalKcal(ration)
      deposit(c,ration)
      keeper.energy--
      stock=totalKcal(c.diet.stock)
    }
  }
  if(!stock)return
  let cutoff=0
  if(stock<required){
    w.range.stats.shortMeals++
    let high=Math.max(...queue.map(r=>r.debt))
    while(cutoff<high){
      const mid=Math.floor((cutoff+high)/2)
      const need=queue.reduce((n,r)=>n+Math.min(r.limit,Math.max(0,r.debt-mid)),0)
      if(need>stock)cutoff=mid+1
      else high=mid
    }
  }
  for(const r of queue){
    r.kcal=Math.min(r.limit,Math.max(0,r.debt-cutoff))
    stock-=r.kcal
  }
  if(cutoff && stock){
    const ties=queue.filter(r=>r.debt-r.kcal===cutoff && r.kcal<r.limit)
    ties.sort((a,b)=>b.priority-a.priority || (a.p.reserve??0)-(b.p.reserve??0) || a.p.id-b.p.id)
    for(const entry of ties){
      if(!stock)break
      entry.kcal++
      stock--
    }
  }
  for(const {p,kcal,child,claim} of queue){
    if(!kcal)continue
    const before=p.hunger
    eat(c,p,false,kcal)
    if(claim && cutoff)w.lean.stats[child?'familyKcal':'nursingKcal']+=kcal
    w.provisioning.shared+=kcal
    w.provisioning.recipients++
    if(before>82)w.range.stats.urgentKcal+=kcal
    if(child){
      if(w.limits?.child && before<12)w.limits.stats.earlyFeeds++
      w.provisioning.children++
      w.households.stats.childMeals+=kcal
      if(before>95 && p.hunger<=95)w.households.stats.rescued++
    }
  }
}

// Complementary food per day with average nursing, not a limit on meals.
export function complement(age){
  return age<.5?0:age<.75?200:age<1?300:age<2?550:1000
}

function communalMeal(w,alive,only){
  const year=yearHours(w),groups=new Map()
  for(const p of alive){
    if(p.died || p.hp<=0)continue
    const c=w.tribes[p.tribe]
    if((only && only!==c) || !atTable(w,p,c))continue
    const age=(w.time-p.born)/year
    if(age<.5)continue // Milk uses the caregiver's real energy.
    let group=groups.get(c)
    if(!group)groups.set(c,group={queue:[]})
    if(age>=14 && p.energy>=1 && !group.keeper)group.keeper=p
    const child=age<18
    const claim=w.lean?familyClaim(w,p,hungerKcal):0
    const trigger=w.limits?.child && age<12 ?
      (age<3?complement(age)/3/hungerKcal:6) : (child || claim ? 12 : 48)
    if(p.hunger>=trigger)
      group.queue.push({p,child,claim,priority:Number(child || p.lactatingUntil>w.time)})
  }
  for(const [c,{queue,keeper}] of groups)if(queue.length)byNeed(w,c,queue,keeper)
}

// A visitor can be fed at the fire only after residents have eaten.
// A lactating visitor may eat, but an infant still needs actual milk.
export function guestMeals(w,alive){
  const adults=alive.filter(p=>!p.died && p.hp>0 && !p.raiding &&
    w.time-p.born>=16*yearHours(w) && dist(p,w.tribes[p.tribe])<4)
  const guests=alive.filter(p=>!p.died && !p.raiding && p.hp>0 &&
    w.time-p.born>=yearHours(w)/2 && p.hunger>=60)
  guests.sort((a,b)=>b.hunger-a.hunger)
  for(const p of guests){
    const keeper=adults.find(q=>q.tribe!==p.tribe && partners(w,p.tribe,q.tribe) &&
      dist(q,p)<3 && dist(p,w.tribes[q.tribe])<4)
    if(!keeper)continue
    const host=w.tribes[keeper.tribe]
    if(host.relocation || (w.logisticsStudy?.sharing && (!atTable(w,p,host)||!atTable(w,keeper,host))))continue
    const spare=totalKcal(host.diet.stock)-donorReserve(w,host)
    if(spare<1)continue
    const portion=Math.min(spare,dayFood/3)
    eat(host,p,false,portion)
    w.winter.stats.guestMeals++
    w.winter.stats.guestKcal+=portion
  }
}

export function childrenFirst(w, alive, only) {
  if(w.range?.needFirst)return communalMeal(w,alive,only)
  const year = yearHours(w)
  const queue = []
  for (const p of alive) {
    if (
      p.died ||
      p.hp <= 0 ||
      p.hunger < 12 ||
      w.time - p.born >= 18 * year ||
      w.time - p.born < year / 2
    )
      continue
    const c = w.tribes[p.tribe]
    if ((!only || c === only) && atTable(w,p,c)) queue.push(p)
  }
  queue.sort((a, b) => b.hunger - a.hunger || b.born - a.born)
  for (const p of queue) serve(w, w.tribes[p.tribe], p, alive)
}

export function emergencyMeal(w, p, c, alive) {
  if (p.hunger > 95 && atTable(w,p,c) && w.time - p.born >= yearHours(w) / 2) serve(w, c, p, alive)
}

// Supply a dependent from a carried ration before turning home. The food
// already left the pantry at departure. A child cannot draw it remotely.
export function trailMeal(w, child, carer) {
  if (
    !carer.provisions ||
    child.hunger < 12 ||
    dist(child, carer) > 3 ||
    w.time - child.born < yearHours(w) / 2
  )
    return
  const c = w.tribes[carer.tribe]
  const before = totalKcal(carer.provisions)
  const donor = { recipient:child, hunger: child.hunger, provisions: carer.provisions }
  eat(c, donor, true)
  child.hunger = donor.hunger
  carer.rations = donor.rations
  w.households.stats.childMeals += before - totalKcal(carer.provisions)
}

// A small portable supplement stays with the dependent, even when the
// caregiver changes. Unused portions return to the pantry at weaning.
export function packMeal(w, p, c) {
  const age = (w.time - p.born) / yearHours(w)
  if(p.passage)return
  if (age >= 3) {
    if (p.provisions && atTable(w,p,c)) returnRations(c, p)
    else if (p.rations && p.hunger > 12) eat(c, p, true)
    return
  }
  if (age < 0.5) return
  if (p.rations && p.hunger >= (w.limits?.child?complement(age)/3/hungerKcal:12)) {
    const before = totalKcal(p.provisions)
    eat(c, p, true)
    w.households.stats.childMeals += before - totalKcal(p.provisions)
  }
  if (!p.rations && atTable(w,p,c) && c.food > c.size + 0.5) {
    p.provisions = withdraw(c, w.limits?.child?complement(age):age < 1 ? 300 : age < 2 ? 550 : 1000)
    p.rations = totalKcal(p.provisions) / dayFood
  }
}

// Re-evaluate the *feeding* role, without replacing identity or parentage.
// A transfer requires a local handoff. No distant stock or milk is used.
export function checkCare(w,p,alive){
  const c=w.tribes[p.tribe],age=(w.time-p.born)/yearHours(w)
  if(age>=.5){
    delete p.relief
    if(age<12 && p.hunger>=70 && !atTable(w,p,c)){
      const carer=w.people[p.guardian??p.parents[0]]
      if(age<3 && carer && !carer.died && carer.tribe===p.tribe && dist(p,carer)<3)
        carer.bringChild=w.time+12
      else if(age>=3 && !p.refuge && !p.settling && !c.relocation && dist(p,c)<=14 && clearPath(p,c)){
        p.settling=true
        w.returns.recalls++
      }
    }
    return
  }
  const eligible=q=>q && !q.died && q.sex && q.hp>0 && !q.ill && !q.raiding &&
    !q.errand && !q.expedition && q.lactatingUntil>w.time && q.hunger<70 &&
    q.tribe===p.tribe && dist(p,q)<=3 && clearPath(p,q)
  if(eligible(w.people[p.parents[0]])){delete p.relief;return}
  if(eligible(w.people[p.relief]))return
  delete p.relief
  if(p.hunger<2)return
  w.returns.missedMilk++
  let best,score=-Infinity
  for(const q of alive){
    if(!eligible(q))continue
    const own=w.people[q.youngest]
    const busy=own && own!==p && !own.died && w.time-own.born<yearHours(w)/2
    const value=(busy?0:4)-dist(q,p)
    if(value>score){best=q;score=value}
  }
  if(best){
    p.relief=best.id
    w.returns.careChanges++
  }else{
    const carer=w.people[p.guardian??p.parents[0]]
    if(carer && !carer.died && carer.tribe===p.tribe && dist(carer,p)<=3 && !atTable(w,p,c))
      carer.bringChild=w.time+12
  }
}

// A carer must first encounter the child. Keep a nearby carer as long
// as possible, favouring a nursing adult for an infant. No pedigree edits.
export function fosterCarer(w, child, alive) {
  const travelling = w.persistence?.mobility && w.tribes[child.tribe].relocation
  const valid = (a) =>
    a &&
    (!travelling || a.tribe === child.tribe) &&
    !a.died &&
    a.hp > 0 &&
    !a.raiding &&
    w.time - a.born >= 18 * yearHours(w) &&
    dist(a, child) <= 5
  const previous = w.people[child.guardian]
  const needsMilk = w.time - child.born < yearHours(w) / 2
  const nurseReady=a=>a.lactatingUntil>w.time && a.sex && a.hunger<70 && !a.ill &&
    !a.errand && !a.expedition && a.tribe===child.tribe
  const ready=a=>w.foodAccess?nurseReady(a):a.lactatingUntil>w.time
  if (valid(previous) && (!needsMilk || ready(previous))) return previous
  const rank = (a) =>
    (needsMilk && ready(a) ? 40 : 0) +
    (w.foodAccess && needsMilk && ready(a) && w.time-(w.people[a.youngest]?.born??-Infinity)>=yearHours(w)/2 ? 15 : 0) +
    (a.tribe === child.tribe ? 10 : 0) -
    dist(a, child)
  let best
  for (const a of alive) if (valid(a) && (!best || rank(a) > rank(best))) best = a
  if(w.foodAccess && needsMilk && best && best!==previous && ready(best))w.foodAccess.nursingMatches++
  child.guardian = best?.id
  return best
}

export function fosterMeal(w, p, alive) {
  const a = w.people[p.guardian]
  if (
    !a ||
    a.died ||
    a.hp <= 0 ||
    dist(a, p) > 5 ||
    p.hunger < 12 ||
    w.time - p.born < yearHours(w) / 2
  )
    return
  const host = w.tribes[a.tribe]
  if (atTable(w,p,host) && atTable(w,a,host)) {
    if (p.tribe !== a.tribe) serve(w, host, p, alive)
  } else if (p.hunger > 24) a.bringChild = w.time + 12
}

// Both maternal and paternal grandmothers. Unknown founder pedigrees are
// kept unknown. Co-residence or age alone never establishes grandparenthood.
export function grandmother(w, p, q) {
  return !!q.sex && p.parents.some((id) => w.people[id]?.parents[0] === q.id)
}

function priority(w, p, q) {
  return (
    (grandmother(w, p, q) && w.households.profile !== 'neutral'
      ? 12
      : p.parents.includes(q.id)
        ? 9
        : q.parents.some((id) => p.parents.includes(id))
          ? 6
          : 0) +
    Math.min(4, (p.bonds[q.id] || 0) / 20) -
    dist(p, q)
  )
}

// Repeated milk removal signals demand. A second infant can stimulate
// additional supply over days, never a second independent hourly quota.
export function milkCapacity(w,m,p,need){
  if(!w.lactation || !need)return 30
  const day=Math.floor(w.time/DAY)
  const s=m.supply??={day,capacity:30,requests:{},at:-1}
  if(day!==s.day){
    const target=Math.min(56,Math.max(30,s.demand??0))
    s.capacity=30+(.65*(s.capacity-30)+.35*(target-30))*.65**(day-s.day-1)
    s.demand=0
    s.day=day
  }
  if(s.at!==w.time){
    s.at=w.time
    s.requests={}
  }
  // An end-of-hour retry must never stimulate supply twice.
  const prior=s.requests[p.id]??0
  s.requests[p.id]=Math.max(prior,need)
  s.demand=(s.demand??0)+Math.max(0,need-prior)/DAY
  const reserves=Math.min(1,(m.reserve??0)/Math.max(1,m.fatLimit??24000))
  const stress=Math.max(0,Math.min(1,(m.hunger-60)/25))*(1-reserves)
  return Math.round(s.capacity*(1-.35*stress))
}

// A second nursing adult may cover unmet demand even if the mother is
// present. Limit total intake by child AND total production by donor.
function sharedNursing(w, p, alive, mother, target) {
  const close = mother && !mother.died && mother.hp > 0 && dist(mother, p) <= 5
  const hour = w.time % DAY
  let need = Math.min(
    Math.floor(p.hunger * hungerKcal + 1e-8),
    Number.isFinite(target)
      ? Math.floor((target * (hour + 1)) / DAY) - Math.floor((target * hour) / DAY)
      : 30,
  )
  let waiting=false
  let firstDonor,shared=false
  function give(m) {
    if (m.milkAt !== w.time) {
      m.milkAt = w.time
      m.milkUsed = 0
    }
    const infant = w.people[m.youngest]
    if (
      infant &&
      infant !== p &&
      !infant.died &&
      w.time - infant.born < yearHours(w) / 2 &&
      dist(infant, m) <= 5 &&
      infant.fedAt !== w.time
    ){
      if(w.nursingQueue && !Number.isFinite(target) && m!==mother)waiting=true
      w.onMilkOffer?.(p,m,need,0,'reserved')
      return 0
    }
    const headroom=Math.max(0,85-m.hunger)*hungerKcal
    const allowance=nursingBudget(w,m,p)
    const capacity=milkCapacity(w,m,p,need)
    const amount=Math.max(0,Math.min(need,capacity-m.milkUsed,Math.floor((headroom+allowance)*.8)))
    w.onMilkOffer?.(p,m,need,amount,amount?'fed':capacity<=m.milkUsed?'capacity':'energy')
    if(w.lactation)w.lactation.extra+=Math.max(0,amount-Math.max(0,30-m.milkUsed))
    if (amount > 0) {
      const debit=Math.min(allowance,Math.max(0,amount/.8-headroom))
      mobilise(w,m,debit)
      transferMilk(w,p,m,amount,debit)
      if(w.reliefFirst){
        firstDonor??=m.id
        if(m.id!==firstDonor && !shared){
          shared=true
          w.reliefFirst.multiHours++
        }
      }
      need -= amount
    }
    return amount
  }
  if (close) {
    if (mother.hunger > 48 && atTable(w,mother,w.tribes[mother.tribe]))
      eat(w.tribes[mother.tribe], mother)
    // A designated neighbour can nurse before a depleted mother.
    // The donor's own child keeps first claim through give().
    const q=w.limits?.care && !Number.isFinite(target) && mother.hunger>=60 && w.people[p.backup]
    if(q && q!==mother && !q.died && q.hp>0 && q.sex && q.lactatingUntil>w.time &&
       !q.ill && !q.passage && !q.errand && !q.expedition && !q.raiding &&
       q.tribe===p.tribe && q.hunger<48 && dist(q,p)<=3 && clearPath(p,q)){
      w.limits.stats.helperKcal+=offer(q)
    }
    // Reset the hourly counter even when the remaining milk demand is zero.
    give(mother)
  }
  if (!Number.isFinite(target)) p.fedAt = w.time
  if (need <= 0) return
  const helpers = alive.filter(
    (q) =>
      q !== mother &&
      (q.tribe===p.tribe || (w.foodAccess && !Number.isFinite(target) &&
        partners(w,q.tribe,p.tribe) && (q.id===p.guardian || (w.reliefFirst && grandmother(w,p,q))))) &&
      q.sex &&
      !q.died &&
      q.hp > 0 &&
      q.lactatingUntil > w.time &&
      q.hunger < 70 &&
      !q.raiding &&
      dist(q, p) <= 3 && (!w.reliefFirst || clearPath(p,q)),
  )
  if(w.reunion && !helpers.length && !Number.isFinite(target) && mother?.died && !w.reunion.after)
    w.reunion.waiting.push(p.id)
  w.onNursingSearch?.(p,helpers.length,need)
  const rank=q=>priority(w,p,q)+(w.foodAccess && q.id===(p.relief??p.guardian) ? 20 : 0)
  helpers.sort((a, b) => rank(b)-rank(a))
  function offer(q){
    const donated = give(q)
    if (donated > 0) {
      const care = w.households.care
      if(w.recovery && p.backup===q.id && mother?.died)w.recovery.backupMilk+=donated
      p.lastNurse = q.id
      care.otherMilk += donated
      if (close) care.withMother += donated
    }
    return donated
  }
  for(const q of helpers){
    if(offer(q) && (!w.foodAccess || (!w.reliefFirst && Number.isFinite(target)) || !need))break
  }
  // Optional follow-up. Keep this hour's residual allowance in the
  // closure, never a second full quota. The queue drains before tick ends.
  if(waiting && need>0)w.nursingQueue.push(()=>{
    if(p.died || p.hp<=0)return
    if(w.reliefFirst){
      need=Math.min(need,Math.floor(p.hunger*hungerKcal+1e-8))
      w.reliefFirst.retries++
    }
    for(const q of helpers){
      if(!need)break
      if(q.died || q.hp<=0 || q.hunger>=70 || q.raiding || dist(q,p)>3 || !clearPath(p,q))continue
      const amount=offer(q)
      if(amount && w.reliefFirst)w.reliefFirst.retryMilk+=amount
      if(amount)w.onRelief?.(p,q,amount)
    }
  })
}

// Sample three opportunities each day, not three hours of continuous care.
// A helper attends at most one child per window and pays in effort.
export function supervise(w, alive) {
  const care = w.households.care
  const y = yearHours(w)
  for (const p of alive) {
    const age = (w.time - p.born) / y
    if (p.died || p.hp <= 0 || age >= 12 || p.action === 'sleep') continue
    const c = w.tribes[p.tribe]
    if (dist(p, c) > 6) continue
    let best,
      score = -Infinity
    for (const q of alive) {
      if (
        q === p ||
        q.id === p.parents[0] ||
        q.tribe !== p.tribe ||
        q.died ||
        q.hp <= 0 ||
        q.ill ||
        q.busyAt === w.time ||
        q.energy < 25 ||
        q.hunger > 65 ||
        q.thirst > 65 ||
        q.raiding ||
        q.trek ||
        q.load ||
        q.errand ||
        !['play', 'social', 'rest', 'fire', 'eat', 'drink', 'idle', 'talk'].includes(q.action) ||
        w.time - q.born < Math.max(age + 3, age < 3 ? 16 : 8) * y ||
        dist(q, c) > 6 ||
        dist(p, q) > 4
      )
        continue
      const value = priority(w, p, q)
      if (value > score) {
        best = q
        score = value
      }
    }
    if (!best) continue
    p.lastHelper = best.id
    best.busyAt = w.time
    best.energy--
    const gran = grandmother(w, p, best)
    care.helpers++
    if (gran) care.grandmothers++
    if (w.time - best.born < 18 * y) care.peers++
    p.bonds[best.id] = Math.min(100, (p.bonds[best.id] || 0) + 1)
    if (p.thirst > 38 && c.water >= 1) {
      c.water--
      p.thirst = 0
      care.drinks++
    }
    if (age >= 3 && w.time % DAY === 13) {
      const skill =
        best.skills.gather - p.skills.gather > best.skills.fire - p.skills.fire ? 'gather' : 'fire'
      if (best.skills[skill] > p.skills[skill]) {
        p.skills[skill] = Math.min(best.skills[skill], p.skills[skill] + 0.012)
        care.lessons++
        if (gran) care.grandLessons++
      }
    }
  }
}
