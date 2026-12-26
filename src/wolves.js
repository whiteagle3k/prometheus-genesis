import { intercept, breakAway } from './running.js'
import { markHunt } from './competition.js'
import { packStep } from './disturbance.js'
import { markCarcass, handleCarcass } from './wolfResilience.js'
import { huntingKey, partyGroups, observeSearch } from './dynamics.js'
import { ageBin, alarm, terrain, terrainRisk, vulnerability } from './herds.js'
import { revisit, strikeChance, wolfStride } from './access.js'
import { clamp, clearPath, dist, rand, spot } from './island.js'
import { DAY, yearHours, dailyChance, firstOfSeason, breedingYear, month, species } from './species.js'

import { edibleKg, fieldMeatKcal, wolfReference } from './calibration.js'
import {canEat,consume} from './reserves.js'
import { shareWithPup, pounce, chaseHare } from './woodMice.js'
import { meatKcal } from './nutrition.js'
import { rangeMove, rememberKill, wolfHours, wolfDailyKcal } from './territory.js'
import { edible, yieldOf, quarry } from './foodWeb.js'

export const WOLF = 7
const game = (a) => !a.dead && a.kind < 6 && a.kind !== 3

export function startPacks(w) {
  let index = 0
  for (const a of w.animals) if (a.kind === WOLF) a.pack = Math.floor(index++ / 4)
  w.packs = {
    version: 1,
    seed: w.origin ^ 0x7538c981,
    litters: 0,
    attempts: 0,
    kills: species.map(() => 0),
    shared: 0,
    dispersals: 0,
    pupLosses: 0,
    targets: {},
    wolfFirst: 0,
    humanFirst: 0,
    meat: Object.fromEntries(
      ['human', 'wolf', 'fox', 'natural'].map((key) => [
        key,
        { created: 0, human: 0, wolf: 0, fox: 0, spoiled: 0 },
      ]),
    ),
  }
}

// Count a disputed kill once per carcass even if two families or an
// entire hunting party were following that animal. Distinguish collection
// in the field from the quantity that eventually reaches a camp.
export function claim(w, origin, animal, hunters = []) {
  if (!w.packs) return
  if (origin === 'wolf') {
    w.packs.kills[animal.kind]++
    if (w.foodWeb && !animal.adult(w.time)) w.foodWeb.juvenileKills++
    if (hunters.some((p) => !p.died && p.action === 'hunt' && p.hunting === animal.uid))
      w.packs.wolfFirst++
  } else if (origin === 'human' && Object.values(w.packs.targets).includes(animal.uid))
    w.packs.humanFirst++
}

export function takeMeat(w, carcass, n, consumer) {
  const taken = carcass.take(n)
  if (w.resilience?.wolves && consumer==='wolf' && carcass.killedAt<w.time)
    w.resilience.pack.recoveredKg+=taken
  if (w.packs && carcass.origin) w.packs.meat[carcass.origin][consumer] += taken
  if (consumer === 'wolf' && w.wolfDiet && taken) {
    const m = month(w.time,w)
    w.wolfDiet[m>=5 && m<=9 ? 0 : 1][carcass.kind] += taken
  }
  return taken
}

export function balance(w, source) {
  const row = w.packs.meat[source]
  const available = w.carcasses.reduce((n, c) => n + (c.origin === source ? c.available : 0), 0)
  return row.created - row.human - row.wolf - row.fox - row.spoiled - available
}

// Use the same portions as the carcass ledger. Local prey count fully,
// distant prey receive less weight. Field profiles express this stock in kg.
export function preyStock(center, animals, w = {}) {
  let total = 0
  for (const a of animals) {
    if (!game(a)) continue
    const radius = dist(center, a) / 36
    total += yieldOf(w, a) / (1 + radius * radius)
  }
  return total
}

function families(wolves) {
  const groups = new Map()
  for (const wolf of wolves) {
    if (wolf.dead) continue
    if (!groups.has(wolf.pack)) groups.set(wolf.pack, [])
    groups.get(wolf.pack).push(wolf)
  }
  return groups
}

// At breeding age, unpaired offspring can leave a crowded family to
// join another one. Walk to a live, unrelated partner before transferring.
export function disperse(w, wolves) {
  const groups = families(wolves)
  for (const a of wolves) {
    if (a.partner && !wolves.some((b) => b.uid === a.partner && !b.dead)) a.partner = null
    if (a.seek && !wolves.some((b) => b.uid === a.seek && !b.dead)) a.seek = null
  }
  for (const group of groups.values()) {
    const candidates = group.filter(
      (a) => a.adult(w.time) && !a.partner && !a.seek && !a.pregnancy && a.condition > 0.55,
    )
    for (const a of candidates) {
      if (!a.parents.length || a.seek || a.partner || rand(w.packs) > 0.24) continue
      let nearest,
        gap = 135
      for (const b of wolves) {
        if (
          b.sex === a.sex ||
          b.partner ||
          b.seek ||
          b.pack === a.pack ||
          b.pregnancy ||
          !b.adult(w.time)
        )
          continue
        if (related(a, b)) continue
        const d = dist(a, b)
        if (d < gap) {
          nearest = b
          gap = d
        }
      }
      if (!nearest) continue
      a.seek = nearest.uid
      nearest.seek = a.uid
      a.travelling = group.length >= groups.get(nearest.pack).length
      nearest.travelling = !a.travelling
      a.until = nearest.until = w.time + DAY * 5
      break
    }
  }
}

// Include ancestors through grandparents. The extra pedigree travels with
// each pup so deaths of older animals cannot erase known kinship.
export function closeKin(a, b) {
  const ancestors = new Set([a.uid, ...a.parents, ...(a.grandparents ?? [])])
  return [b.uid, ...b.parents, ...(b.grandparents ?? [])].some((id) => ancestors.has(id))
}

export function recruit(w, wolves) {
  const f = w.fieldwork
  const living = new Map(wolves.map((a) => [a.uid, a]))
  for (const a of wolves) {
    if (a.partner && living.get(a.partner)?.partner !== a.uid) {
      a.partner = null
      f.widowed++
    }
    if (a.seek && (living.get(a.seek)?.seek !== a.uid || w.time > a.until)) a.seek = null
  }
  const eligible = wolves.filter(
    (a) => a.adult(w.time) && !a.partner && !a.seek && !a.pregnancy && a.condition > 0.55,
  )
  const occupied = new Set(wolves.filter((a) => a.partner || a.pregnancy || a.seek).map((a) => a.pack))
  if (
    wolves.length &&
    !wolves.some((a) => a.partner || a.seek) &&
    !eligible.some((a) => eligible.some((b) => a.sex !== b.sex && !closeKin(a, b)))
  )
    f.noMateDays++
  for (const a of eligible) {
    if (!a.sex || a.seek) continue
    let best,
      cost = Infinity
    for (const b of eligible) {
      if (b.sex || b.seek || closeKin(a, b)) continue
      const local = a.pack === b.pack
      if (local && occupied.has(a.pack)) continue
      const distance = dist(a, b)
      if (distance > (local ? 55 : 125)) continue
      // Only mature offspring leave two occupied families to form a third.
      const split = occupied.has(a.pack) && occupied.has(b.pack)
      if (split && (!a.parents.length || !b.parents.length)) continue
      const score = distance + (local ? 0 : 55) + (split ? 60 : 0)
      if (score < cost) {
        best = b
        cost = score
      }
    }
    if (!best) continue
    const b = best
    const split = occupied.has(a.pack) && occupied.has(b.pack)
    const traveller = occupied.has(a.pack) ? a : b
    a.seek = b.uid
    b.seek = a.uid
    a.travelling = traveller === a
    b.travelling = traveller === b
    a.splitPair = b.splitPair = split
    a.until = b.until = w.time + 5 * DAY
    occupied.add(a.pack)
    occupied.add(b.pack)
  }
}
function related(a, b) {
  return (
    a.parents.includes(b.uid) ||
    b.parents.includes(a.uid) ||
    a.parents.some((id) => b.parents.includes(id))
  )
}

export function travel(w, a, herd) {
  if (!a.seek) return false
  const b = herd.get(a.seek)
  if (!b || b.dead || a.until < w.time || a.condition < 0.4 || b.seek !== a.uid) {
    a.seek = null
    return false
  }
  if (!a.travelling) return false
  if (dist(a, b) > a.pairRange) {
    packStep(w,a, b, a.pace * 1.35)
    return true
  }
  if (w.fieldwork?.kinship) {
    if (closeKin(a, b) || a.partner || b.partner) {
      a.seek = b.seek = null
      return false
    }
    if (a.pack !== b.pack) w.packs.dispersals++
    if (a.splitPair) {
      const id = w.fieldwork.nextPack++
      w.ranges.packs[id] = { center: { x: b.x, z: b.z }, trail: [], patrols: 0, turns: 0 }
      b.pack = id
      w.fieldwork.newPacks++
    }
    w.fieldwork.pairings++
  } else w.packs.dispersals++
  a.pack = b.pack
  a.partner = b.uid
  b.partner = a.uid
  a.seek = b.seek = null
  return true
}

// Replace a missing mate through dispersal. Pairing still requires walking,
// surviving to maturity and meeting within the normal interaction radius.
export function breedPacks(w, wolves) {
  if (w.fieldwork?.kinship) recruit(w, wolves)
  else if (firstOfSeason(w)) disperse(w, wolves)
  if (month(w.time, w) > 3) return
  const year = breedingYear(w.time, w)
  const reserved = new Set()
  const groups = families(wolves)
  for (const group of groups.values()) {
    if (group.some((a) => a.pregnancy || a.cycle === year)) continue
    const females = group.filter((a) => a.sex && a.canMate(w.time))
    let best
    for (const dam of females) {
      for (const sire of wolves) {
        if (
          w.fieldwork?.kinship &&
          (dam.partner !== sire.uid || sire.partner !== dam.uid || closeKin(dam, sire))
        )
          continue
        if (dam.seek || sire.seek || reserved.has(sire.uid) || !dam.accepts(w, sire)) continue
        const local = dam.pack === sire.pack
        if (
          !local &&
          (sire.partner || groups.get(sire.pack).filter((b) => !b.sex && b.adult(w.time)).length < 2)
        )
          continue
        const distance = dist(dam, sire)
        if (distance > (local ? 56 : 120)) continue
        if ((dam.partner && dam.partner !== sire.uid) || (sire.partner && sire.partner !== dam.uid))
          continue
        const score = distance + (local ? 0 : 60) - (dam.partner === sire.uid ? 70 : 0)
        if (!best || score < best.score) best = { dam, sire, score }
      }
    }
    if (!best) continue
    const { dam, sire } = best
    const food = preyStock(dam, w.animals, w)
    const expected =
      wolves.reduce((n, a) => n + (a.pregnancy?.count || 0), 0) + reserved.size * species[WOLF].minYoung
    const pressure = clamp((wolves.length + expected) / species[WOLF].capacity)
    const portionsPerDay = w.calibration?.packs
      ? wolfReference(w) / fieldMeatKcal
      : w.nutrition
        ? wolfDailyKcal / meatKcal
        : 1
    const feed = food / (food + ((group.length * yearHours(w)) / DAY) * portionsPerDay)
    const baseline=.25*dam.condition*feed*(1-pressure**2)
    const roll=rand(w.packs)
    if(roll>=dailyChance(w,baseline))continue
    const history=w.ranges?.packs[dam.pack]
    if(w.adaptation?.pack && history?.scarce && roll>=dailyChance(w,baseline*history.recentCondition**2)){
      w.adaptation.stats.missedLitters++
      continue
    }
    reserved.add(sire.uid)
    dam.mate = sire.uid
    sire.approach = dam.uid
  }
}

export function pairWolves(w, a, herd) {
  if (!a.mate && !a.approach) return false
  const dam = a.sex ? a : herd.get(a.approach)
  const sire = a.sex ? herd.get(a.mate) : a
  if (!dam || !sire || dam.mate !== sire.uid || !dam.accepts(w, sire)) return false
  if (
    w.fieldwork?.kinship &&
    (dam.partner !== sire.uid || sire.partner !== dam.uid || closeKin(dam, sire))
  )
    return false
  if (dist(dam, sire) > dam.pairRange) {
    packStep(w,a, a.sex ? sire : dam, a.pace * 1.1)
    return true
  }
  if (!dam.conceive(w, sire)) return false
  if (sire.pack !== dam.pack) w.packs.dispersals++
  sire.pack = dam.pack
  dam.partner = sire.uid
  sire.partner = dam.uid
  dam.mate = sire.approach = null
  return true
}

export function huntingParties(w, herd) {
  const adults = w.animals.filter((a) => a.kind === WOLF && !a.dead && !a.dependent(w.time))
  const parties = new Map()
  const groups=w.dynamics?partyGroups(w,adults):families(adults)
  for (const group of groups.values()) {
    let leader
    for (const a of group) {
      if (a.partner && !herd.has(a.partner)) {
        if (w.fieldwork?.kinship) w.fieldwork.widowed++
        a.partner = null
      }
      if (a.flee > w.time || a.pursuit || a.mate || a.approach || (a.seek && a.travelling)) continue
      if (w.time - a.born < yearHours(w)) continue
      if (
        !leader ||
        (a.adult(w.time) && !leader.adult(w.time)) ||
        (a.adult(w.time) === leader.adult(w.time) && a.fedUntil < leader.fedUntil)
      )
        leader = a
    }
    const party = { leader, group }
    for (const a of group) parties.set(a.uid, party)
  }
  return parties
}

// A target can remain in the hourly ledger after a failed rush.
export function chased(w, wolf) {
  const id = w.packs.targets[huntingKey(wolf)]
  return id && w.animals.find((a) => a.uid === id && !a.dead && !(a.evade > w.time))
}

export function huntTogether(w, a, party, near, Carcass, people, herd) {
  const { leader, group } = party
  const key=huntingKey(a)
  // A straggler or an unaccompanied weaned pup can feed at a carcass it
  // has physically reached, even if the party leader has already moved on.
  if (w.persistence?.wolves && a !== leader && canEat(a) && a.fedUntil<=w.time+6) {
    const meal = near(a,w.carcasses,1.5,c=> (!w.privateKills || c.origin!=='human') && c.available && c.expires>w.time && clearPath(a,c))
    if (meal && feedPack(w,[a],meal)) return
  }
  if (w.frontier && a!==leader) {
    if (shareWithPup(w,a,group)) return
    // A depleted follower may leave the formation for a visible carcass.
    // The usual movement, expiry, camp buffer and stomach limits apply.
    if(w.trophic?.prey && w.time-a.born>=yearHours(w) && a.condition<.8 && canEat(a)){
      const meal=near(a,w.carcasses,4,c=>c.origin!=='wolf' && (!w.privateKills || c.origin!=='human') &&
        c.available && c.expires>w.time && clearPath(a,c))
      if(meal){
        w.trophic.stats.scavengeLegs++
        if(packStep(w,a,meal,wolfStride(w,a)))feedPack(w,[a],meal)
        return
      }
    }
    const hare=chaseHare(w,a,near)
    if (hare!==undefined) {
      if (hare) finishKill(w,hare,[a],Carcass,people,a)
      return
    }
    if (pounce(w,a)) return
  }
  if (!leader || leader.dead || leader.pack !== a.pack) return
  if (a !== leader) {
    if (dist(a, leader) > 2.6) packStep(w,a, leader, w.access?.packs ? wolfStride(w,a)*1.25 : a.pace * 1.55)
    return
  }
  const nearby = group.filter((b) => !b.dead && b.flee <= w.time && dist(b, a) < 8 && clearPath(a, b))
  const hungry = w.links?.wolves
    ? nearby.some(b=>canEat(b)&&b.fedUntil<=w.time+6)
    : nearby.some((b) => b.fedUntil <= w.time)
  // Stay at a large kill while it can sustain the group. Other scavengers
  // can still remove portions and the ordinary spoilage clock keeps running.
  const spatial=w.access?.packs
  const stride=spatial ? wolfStride(w,a) : a.pace
  if(w.balance && hungry){
    // Remember a scavenging site only after a local encounter. Never
    // refresh its expiry or count it as a new kill.
    const range=a.scoutSite??w.ranges.packs[a.pack]
    if(!range.mealSite){
      const c=near(a,w.carcasses,4,c=> (!w.privateKills || c.origin!=='human') && c.origin!=='wolf' && c.available>=5 &&
        c.expires>w.time && clearPath(a,c))
      if(c)range.mealSite={x:c.x,z:c.z,source:c.source,expires:c.expires}
    }
  }
  if (w.resilience?.wolves) {
    if (handleCarcass(w,a,nearby,feedPack)) return
    const hour=w.time%DAY
    const urgent=w.winterDiet && hungry && nearby.some(b=>b.condition<.6)
    if (hour>=8 && hour<16 && !(urgent && (hour<10 || hour>=14))) {
      w.access.resting++
      return
    }
  }
  if(spatial && revisit(w,a,hungry,near)) return
  if (w.links?.wolves) {
    const kill=near(a,w.carcasses,4,c=> (!w.privateKills || c.origin!=='human') && c.available&&c.expires>w.time&&clearPath(a,c))
    if(kill){
      if(spatial) w.access.meals++
      if(packStep(w,a,kill,stride))feedPack(w,nearby.filter(b=>dist(b,kill)<5&&clearPath(b,kill)),kill)
      return
    }
  }
  if (hungry) {
    const remains = near(
      a,
      w.carcasses,
      15,
      (c) => (!w.privateKills || c.origin!=='human') && c.available && c.expires > w.time && clearPath(a, c),
    )
    if (remains) {
      if(spatial) w.access.meals++
      if (packStep(w,a, remains, stride))
        feedPack(
          w,
          nearby.filter((b) => dist(b, remains) < 8 && clearPath(b, remains)),
          remains,
        )
      return
    }
    if (w.frontier && pounce(w,a)) return
    if ((w.packs.rest?.[key] ?? 0) > w.time) {
      if(spatial)w.access.resting++
      return
    }
  }
  if(!hungry && a.agent?.goal==='rest'){
    a.agent.action='rest'
    return
  }
  if (w.ranges) {
    if (rangeMove(w, a, hungry)) return
  } else if (!a.dest || dist(a, a.dest) < 1 || rand(w.packs) < 0.026) {
    const trail = hungry ? near(a, w.animals, 48, (b) => game(b) && !(b.evade > w.time)) : null
    if (trail) a.home = { x: trail.x, z: trail.z }
    else if (hungry) a.home = spot(w.packs, a, 60, 30)
    a.dest = spot(w.packs, a.home, trail ? 8 : 25)
  }
  const team=w.crossing?Math.max(1,nearby.filter(q=>w.time-q.born>=yearHours(w)).length):nearby.length
  if(w.crossing && hungry)w.crossing[team>1?'teamSearches':'soloSearches']++
  let prey =
    hungry &&
    (w.foodWeb
      ? quarry(w, a, team, people)
      : near(a, w.animals, 13, (b) => game(b) && !(b.evade > w.time) && clearPath(a, b)))
  if(w.foodAccess && hungry){
    // Changing leaders should not erase a visible, ongoing pursuit.
    const last=w.packs.followAt?.[key]===w.time-1 && chased(w,a)
    if(last && last.kind<2 && last.flee>w.time && dist(a,last)<13 && clearPath(a,last)){
      if(last!==prey)w.foodAccess.heldTargets++
      prey=last
    }
    if(!prey && nearby.length>1){
      // A pack mate can cue a bearing. Only a leader with direct contact
      // can initiate an attack. Limit the search team to four adults.
      const scouts=nearby.filter(q=>q!==a && w.time-q.born>=yearHours(w)).slice(0,3)
      for(const q of scouts){
        const sight=near(q,w.animals,13,b=>b.kind<2 && !b.dead && !(b.evade>w.time) && clearPath(q,b))
        if(!sight)continue
        a.dest={x:sight.x,z:sight.z}
        w.foodAccess.packSignals++
        break
      }
    }
  }
  if(hungry)observeSearch(w,a,prey)
  if (prey) {
    if(w.limits)a.chasingAt=w.time
    w.onPursuePrey?.(a)
    w.packs.targets[key] = prey.uid
    if(w.foodAccess)(w.packs.followAt??={})[key]=w.time
  }
  if(w.riverFood && prey?.kind===1 && a.condition<.9)w.riverFood.stats.boarFallbacks++
  if(spatial)w.access[prey?'pursuits':'search']++
  if(prey && w.herds && alarm(w,prey,a,herd)) {
    packStep(w,a,prey,stride)
    return
  }
  const budget=spatial ? stride : prey ? 2.45 : a.pace * .56
  if(prey && w.metricWildlife){
    if(!intercept(w,a,prey,budget)){
      if(a.ranAt===w.time){
        delete w.packs.targets[key]
        if(w.foodWeb)(w.foodWeb.outcomes??={})[key]={at:w.time,kind:prey.kind,caught:false}
      }
      return
    }
  }else if(!packStep(w,a,prey || a.dest,budget) || !prey)return
  const present = group.filter(
    (b) => !b.dead && b.pack === a.pack && b.flee <= w.time && dist(b, a) < 8 && clearPath(a, b),
  )
  const hunters = present.filter((b) => w.time - b.born >= yearHours(w)).length
  w.packs.attempts++
  w.packs.rest ??= {}
  w.packs.rest[key] = w.time + (spatial ? 2 : 4)
  const chance = spatial ? strikeChance(hunters) : 0.205 + 0.064 * clamp(hunters - 1, 0, 3)
  const site=w.herds && prey.kind<2 ? terrain(w,prey) : null
  const probability=site===null ? chance : clamp(chance*vulnerability(w,prey)*terrainRisk[site])
  const miss = rand(w.packs) >= probability / (prey.kind === 5 && hunters < 2 ? 3 : 1)
  if(w.trophic?.pressure && site!==null)markHunt(w,prey,!miss)
  if(site!==null) {
    for(const row of [w.herds.age[ageBin(w,prey)],w.herds.sites[site]]){
      row.attacks++
      if(!miss)row.kills++
    }
  }
  if (w.foodWeb) {
    w.foodWeb.outcomes ??= {}
    w.foodWeb.outcomes[key] = { at: w.time, kind: prey.kind, caught: !miss }
  }
  if (miss) {
    if(w.metricWildlife)breakAway(w,prey)
    if(w.foodAccess){
      const r=w.ranges.packs[a.pack]
      r.disturbed={x:a.x,z:a.z,at:w.time}
      a.dest=null
      delete w.packs.targets[key]
    }
    prey.evade = w.time + DAY
    prey.flee = w.time + 8
    prey.dest = spot(w.packs, prey, 15, 7)
    return
  }
  if (w.ranges) rememberKill(w, a)
  finishKill(w,prey,present,Carcass,people,a)
}

function finishKill(w,prey,present,Carcass,people,leader) {
  if(w.shortfall && prey.kind===1){
    const kg=edibleKg(w,prey,true)
    if(kg>=10 && kg<=35)w.shortfall.boarKills++
  }
  if(w.riverFood && prey.kind<2)w.riverFood.stats[prey.kind?'wolfBoar':'wolfDeer']++
  w.onPredation?.(prey)
  w.onUngulateLoss?.(prey,'wolf')
  prey.take(1)
  w.wildlife[prey.kind].lost++
  claim(w, 'wolf', prey, people)
  const meat = new Carcass(w, prey, edible(w, prey), 'wolf')
  if (w.resilience?.wolves) markCarcass(w,leader,meat)
  if (feedPack(w, present, meat) > 1) w.packs.shared++
  if (meat.available) w.carcasses.push(meat)
}

export function feedPack(w, present, meat) {
  // Hungry wolves first. Top up other hunters' reserves in turn with
  // what remains rather than leaving a large kill after one portion.
  const eaters = [...present].sort((a, b) => a.fedUntil - b.fedUntil || a.condition - b.condition)
  let served = 0
  for (let turn = 0; turn < (w.nutrition ? 10 : 4) && meat.available; turn++) {
    // Re-rank each pass by relative reserves. A depleted adult gets
    // priority over a well-fed pup, with weaned pups first on ties.
    if(w.balance)eaters.sort((a,b)=>a.kcal/a.normal-b.kcal/b.normal || b.born-a.born)
    for (const a of eaters) {
      if (a.dead || !meat.available || (w.links?.wolves ? !canEat(a) : a.fedUntil > w.time + 3 * DAY)) continue
      // Sensitivity study. When food is scarce, attending adults feed first.
      if (w.links?.mode === 'provision' && w.time-a.born < yearHours(w) &&
          eaters.some(b=>!b.dead && w.time-b.born>=yearHours(w) && b.condition<0.6 && canEat(b)))continue
      const n = takeMeat(w, meat, 1, 'wolf')
      if (turn === 0) served++
      if(w.balance){
        w.balance[w.time-a.born<yearHours(w)?'pupKg':'adultKg']+=n
        // A lean natural death has less fat per edible kg. Keep the
        // whole-prey estimate for fresh kills and the same gut ceiling.
        const lean=meat.origin==='natural'
        if(lean)w.balance.leanKg+=n
        consume(w,a,n,n*(lean?1040:fieldMeatKcal))
      }else if(w.links?.wolves)consume(w,a,n)
      else a.fedUntil = Math.max(a.fedUntil, w.time) + wolfHours(w, a) * n
    }
  }
  return served
}

// Survival to den emergence is density and condition dependent. The litter
// stays in the birth ledger even when some pups fail to survive.
export function pupLoss(w, pup, mother, groupSize) {
  if (!mother || mother.dead || !pup.dependent(w.time)) return false
  if (w.persistence?.wolves) {
    // Bridge mean litter at birth (6.5 in the scenario) to the observed
    // 4.4 at emergence. Orphaning, lack of milk and starvation are separate.
    const expected = (pup.profile.minYoung+pup.profile.maxYoung)/2
    const hazard = 1-Math.pow(4.4/expected,1/pup.profile.nurse)
    return rand(w.packs) < hazard
  }
  const crowd = clamp((groupSize - 5) / 10)
  const risk = 0.025 + 0.086 * crowd + 0.13 * (1 - mother.condition)
  return rand(w.packs) < dailyChance(w, risk)
}
