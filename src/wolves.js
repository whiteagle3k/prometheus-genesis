import { clamp, clearPath, dist, move, rand, spot } from './island.js'
import { DAY, YEAR, breedingYear, month, species } from './species.js'

import { fieldMeatKcal, wolfMean } from './calibration.js'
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
  if (w.packs && carcass.origin) w.packs.meat[carcass.origin][consumer] += taken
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
    move(a, b, a.pace * 1.35)
    return true
  }
  a.pack = b.pack
  a.partner = b.uid
  b.partner = a.uid
  a.seek = b.seek = null
  w.packs.dispersals++
  return true
}

// Replace a missing mate through dispersal. Pairing still requires walking,
// surviving to maturity and meeting within the normal interaction radius.
export function breedPacks(w, wolves) {
  if (w.time % (YEAR / 4) === 0) disperse(w, wolves)
  if (month(w.time) > 3) return
  const year = breedingYear(w.time)
  const reserved = new Set()
  const groups = families(wolves)
  for (const group of groups.values()) {
    if (group.some((a) => a.pregnancy || a.cycle === year)) continue
    const females = group.filter((a) => a.sex && a.canMate(w.time))
    let best
    for (const dam of females) {
      for (const sire of wolves) {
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
      ? wolfMean / fieldMeatKcal
      : w.nutrition ? wolfDailyKcal / meatKcal : 1
    const feed = food / (food + ((group.length * YEAR) / DAY) * portionsPerDay)
    if (rand(w.packs) >= 0.25 * dam.condition * feed * (1 - pressure ** 2)) continue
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
  if (dist(dam, sire) > dam.pairRange) {
    move(a, a.sex ? sire : dam, a.pace * 1.1)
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
  for (const group of families(adults).values()) {
    let leader
    for (const a of group) {
      if (a.partner && !herd.has(a.partner)) a.partner = null
      if (a.flee > w.time || a.pursuit || a.mate || a.approach || (a.seek && a.travelling)) continue
      if (w.time - a.born < YEAR) continue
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
  const id = w.packs.targets[wolf.pack]
  return id && w.animals.find((a) => a.uid === id && !a.dead && !(a.evade > w.time))
}

export function huntTogether(w, a, party, near, Carcass, people) {
  const { leader, group } = party
  if (!leader || leader.dead || leader.pack !== a.pack) return
  if (a !== leader) {
    if (dist(a, leader) > 2.6) move(a, leader, a.pace * 1.55)
    return
  }
  const nearby = group.filter((b) => !b.dead && b.flee <= w.time && dist(b, a) < 8 && clearPath(a, b))
  const hungry = nearby.some((b) => b.fedUntil <= w.time)
  if (hungry) {
    const remains = near(
      a,
      w.carcasses,
      15,
      (c) => c.available && c.expires > w.time && clearPath(a, c),
    )
    if (remains) {
      if (move(a, remains, a.pace))
        feedPack(
          w,
          nearby.filter((b) => dist(b, remains) < 8 && clearPath(b, remains)),
          remains,
        )
      return
    }
    if ((w.packs.rest?.[a.pack] ?? 0) > w.time) return
  }
  if (w.ranges) {
    if (rangeMove(w, a, hungry)) return
  } else if (!a.dest || dist(a, a.dest) < 1 || rand(w.packs) < 0.026) {
    const trail = hungry ? near(a, w.animals, 48, (b) => game(b) && !(b.evade > w.time)) : null
    if (trail) a.home = { x: trail.x, z: trail.z }
    else if (hungry) a.home = spot(w.packs, a, 60, 30)
    a.dest = spot(w.packs, a.home, trail ? 8 : 25)
  }
  const prey =
    hungry &&
    (w.foodWeb
      ? quarry(w, a, nearby.length)
      : near(a, w.animals, 13, (b) => game(b) && !(b.evade > w.time) && clearPath(a, b)))
  if (prey) w.packs.targets[a.pack] = prey.uid
  if (!move(a, prey || a.dest, prey ? 2.45 : a.pace * 0.56) || !prey) return
  const present = group.filter(
    (b) => !b.dead && b.pack === a.pack && b.flee <= w.time && dist(b, a) < 8 && clearPath(a, b),
  )
  const hunters = present.filter((b) => w.time - b.born >= YEAR).length
  w.packs.attempts++
  w.packs.rest ??= {}
  w.packs.rest[a.pack] = w.time + 4
  const chance = 0.205 + 0.064 * clamp(hunters - 1, 0, 3)
  const miss = rand(w.packs) >= chance / (prey.kind === 5 && hunters < 2 ? 3 : 1)
  if (w.foodWeb) {
    w.foodWeb.outcomes ??= {}
    w.foodWeb.outcomes[a.pack] = { at: w.time, kind: prey.kind, caught: !miss }
  }
  if (miss) {
    prey.evade = w.time + DAY
    prey.flee = w.time + 8
    prey.dest = spot(w.packs, prey, 15, 7)
    return
  }
  prey.take(1)
  w.wildlife[prey.kind].lost++
  if (w.ranges) rememberKill(w, a)
  claim(w, 'wolf', prey, people)
  const meat = new Carcass(w, prey, edible(w, prey), 'wolf')
  if (feedPack(w, present, meat) > 1) w.packs.shared++
  if (meat.available) w.carcasses.push(meat)
}

export function feedPack(w, present, meat) {
  // Hungry wolves first. Top up other hunters' reserves in turn with
  // what remains rather than leaving a large kill after one portion.
  const eaters = [...present].sort((a, b) => a.fedUntil - b.fedUntil || a.condition - b.condition)
  let served = 0
  for (let turn = 0; turn < (w.nutrition ? 10 : 4) && meat.available; turn++) {
    for (const a of eaters) {
      if (a.dead || a.fedUntil > w.time + 3 * DAY || !meat.available) continue
      const n = takeMeat(w, meat, 1, 'wolf')
      if (turn === 0) served++
      a.fedUntil = Math.max(a.fedUntil, w.time) + wolfHours(w, a) * n
    }
  }
  return served
}

// Survival to den emergence is density and condition dependent. The litter
// stays in the birth ledger even when some pups fail to survive.
export function pupLoss(w, pup, mother, groupSize) {
  if (!mother || mother.dead || !pup.dependent(w.time)) return false
  const crowd = clamp((groupSize - 5) / 10)
  const risk = 0.025 + 0.086 * crowd + 0.13 * (1 - mother.condition)
  return rand(w.packs) < risk
}
