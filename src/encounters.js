import { hearthReport } from './community.js'
import { attackMemory, historyEffect, raidMemory } from './exchange.js'
import { competing, mediation } from './crystalCulture.js'
import { defuse } from './seasons.js'
import { eat, provisions, returnRations, withdraw, dayFood } from './nutrition.js'
import { clamp, dist, rand, move } from './island.js'
import { yearHours } from './species.js'
import { remember } from './mind.js'
import { injure } from './harvest.js'

export function relations(w) {
  return (w.relations ??= {
    meetings: 0,
    aid: 0,
    internal: 0,
    external: 0,
    retreats: 0,
    raids: 0,
    taken: 0,
    history: [],
  })
}
function record(w, p, q, type, text, log) {
  const r = relations(w)
  r[type]++
  const event = { at: w.time, id: p.id, peer: q?.id, tribe: p.tribe, text, type }
  r.history.unshift(event)
  if (r.history.length > 80) r.history.pop()
  log(w, p, text, type)
}
export function feelings(p) {
  p.anger = clamp(
    (p.anger || 0) * (p.body ? 0.99 - 0.08 * p.genes.composure : 0.95) +
      (p.hunger > 75 || p.thirst > 80 ? 0.035 : 0),
  )
  p.fear = clamp((p.fear || 0) * (p.body ? 0.99 - 0.06 * p.genes.composure : 0.96))
}
export function grievance(w, p, q) {
  const hurt = p.grudges?.[q.id]
  return hurt == null ? 0 : clamp(1 - (w.time - hurt) / yearHours(w))
}
function harm(w, p, q) {
  p.anger = clamp((p.anger || 0) + 0.65)
  p.fear = clamp((p.fear || 0) + 0.45)
  ;(p.grudges ??= {})[q.id] = w.time
  p.bonds[q.id] = Math.max(-100, (p.bonds[q.id] || 0) - 70)
}
function backOff(w, p, q) {
  p.retreat = w.time + 5
  p.trek = null
  p.raiding = false
  p.action = 'withdraw'
  p.reason = 'Avoiding ' + q.name
  p.dest = null
  p.fear = clamp((p.fear || 0) + 0.25)
  const home = w.tribes[p.tribe]
  if (dist(p, home) > 8) p.returning = true
}
// A meeting has to happen in person. Both camps use identical rules.
export function encounter(w, p, q, log) {
  if (p === q || dist(p, q) > 3.8 || [p, q].some((a) => a.died || a.hp <= 0 || a.peace > w.time))
    return false
  const foreign = p.tribe !== q.tribe
  const r = relations(w)
  if (foreign) {
    r.meetings++
    if (!w.contact) {
      w.contact = true
      log(w, p, 'First contact · ' + p.name + ' and ' + q.name, 'contact')
      remember(w, p, 'Met a stranger · ' + q.name, 0.4)
      remember(w, q, 'Met a stranger · ' + p.name, 0.4)
    }
  }
  if ([p, q].some((a) => w.time - a.born < 16 * yearHours(w))) return false
  const c = w.tribes[p.tribe],
    other = w.tribes[q.tribe]
  const home = dist(p, c) < 7 && dist(q, c) < 7,
    visiting = foreign && dist(q, other) < 7 && dist(p, other) < 7
  const grudge = grievance(w, p, q)
  const water = p.thirst > 72 && c.water < 2
  const hungry = p.hunger > 68 && c.food < 2
  const mineral = competing(w, p, q)
  if (mineral) w.magic.society.stats.disputes++
  const contested = mineral ||
    p.work && p.work.uid === q.work?.uid && p.work.at >= w.time - 1 && q.work.at >= w.time - 1
  const wants = water ? 'water' : 'food'
  const threat = foreign && home && (q.raiding || q.action === 'raid')
  const scarce = (water || hungry) && (home || contested || q.load || visiting)
  const border = foreign && (home || visiting)
  if (!scarce && !grudge && !contested && !border) return false
  const bond = clamp((p.bonds[q.id] || 0) / 100)
  const kin =
    p.parents.includes(q.id) || q.parents.includes(p.id) || p.parents.some((i) => q.parents.includes(i))
  const strain = clamp((Math.max(p.hunger, p.thirst) - 48) / 48)
  const restraint = 0.46 * p.genes.empathy + 0.36 * bond + (kin ? 0.4 : 0)
  const history = foreign && w.exchange ? historyEffect(w, c.id, other.id) : 0
  const pressure =
    -0.12 * history +
    0.51 * grudge +
    0.28 * (p.anger || 0) +
    0.26 * strain +
    (threat ? 0.65 : scarce ? 0.34 : contested ? 0.22 : border ? 0.13 : 0)
  const fear =
    (p.fear || 0) +
    0.4 * (1 - p.hp / 100) +
    0.24 * ((q.body?.power ?? q.genes.strength) - (p.body?.power ?? p.genes.strength)) +
    (p.body ? 0.16 * (p.genes.caution - 0.525) : 0)
  const aggression =
    pressure + 0.19 * p.mood.confidence + 0.18 * p.genes.strength - restraint - 0.32 * fear
  // Offer one real portion from the local camp. The guest can remember the encounter.
  if (foreign && home && !threat && Math.max(q.hunger, q.thirst) > 51) {
    const key = q.thirst > q.hunger ? 'water' : 'food'
    if (c[key] > c.size && rand(w) < p.genes.empathy * (1 - grudge)) {
      if (key === 'food' && c.diet) eat(c, q)
      else {
        c[key]--
        if (key === 'water') q.thirst = 0
        else q.hunger = Math.max(0, q.hunger - 62)
      }
      q.bonds[p.id] = Math.min(100, (q.bonds[p.id] || 0) + 30)
      if (q.grudges) delete q.grudges[p.id]
      remember(w, q, p.name + ' shared ' + key, 0.5)
      record(w, p, q, 'aid', p.name + ' shared ' + key + ' with ' + q.name, log)
      p.peace = q.peace = w.time + 5
      return true
    }
  }
  if ((threat || grudge || border || scarce) && fear + 0.2 * rand(w) > 0.39 + aggression * 0.35) {
    backOff(w, p, q)
    p.peace = w.time + 10
    record(w, p, q, 'retreats', p.name + ' withdrew from ' + q.name, log)
    return true
  }
  const impulse = aggression + rand(w) * 0.33
  if (impulse < 0.71 || p.energy < 16 || p.wound > w.time || p.load) return false
  if (impulse - mediation(w,p,q) < 0.71) {
    w.magic.society.stats.mediated++
    p.peace = q.peace = w.time + 12
    return false
  }
  if (defuse(w, p, q, threat, grudge, aggression, kin, bond)) return false
  if (mineral) w.magic.society.stats.fights++
  const cause = mineral ? 'crystal dispute' : threat
    ? 'camp defence'
    : grudge
      ? 'reprisal'
      : scarce
        ? 'scarce ' + wants
        : contested
          ? 'disputed supplies'
          : 'camp boundary'
  p.action = 'attack'
  p.reason = cause + ' · ' + q.name
  p.energy = Math.max(0, p.energy - 12)
  p.peace = q.peace = w.time + 12
  move(p, q, 3.8)
  if (dist(p, q) > 1.5) return true
  harm(w, q, p)
  p.bonds[q.id] = Math.max(-100, (p.bonds[q.id] || 0) - 25)
  remember(w, p, 'Attacked ' + q.name + ' · ' + cause, -0.24)
  record(
    w,
    p,
    q,
    foreign ? 'external' : 'internal',
    p.name + ' attacked ' + q.name + ' · ' + cause,
    log,
  )
  const win =
    rand(w) <
    clamp(
      0.5 +
        0.32 * ((p.body?.power ?? p.genes.strength) - (q.body?.power ?? q.genes.strength)) +
        0.002 * (p.hp - q.hp) +
        0.2 * (p.skills.spear - q.skills.spear),
      0.15,
      0.85,
    )
  const loser = win ? q : p,
    winner = win ? p : q
  if (!win) harm(w, p, q)
  if (foreign && w.exchange) attackMemory(w, loser.tribe, winner.tribe)
  const violence = w.region ?? (w.exchange && w.provisioning)
  injure(
    w,
    loser,
    violence?.restraint && rand(violence) < (threat ? 0.12 : 0.025)
      ? 110
      : Math.round(9 + rand(w) * 33 + 13 * (winner.body?.power ?? winner.genes.strength)),
    'Clash with ' + winner.name,
    log,
  )
  if (loser.hp <= 0) {
    loser.fatal = 'Clash with ' + winner.name
    if (w.exchange) w.exchange.stats[foreign ? 'interFatal' : 'localFatal']++
  }
  backOff(w, loser, winner)
  return true
}

// Scouts take finite provisions. Only someone who has seen a second hearth can seek it out.
export function travel(w, p, c, atHome, log) {
  if (atHome && (p.returning || (w.provisioning && !p.trek && p.provisions))) {
    if (c.diet) returnRations(c, p)
    else c.food = Math.min(180, c.food + (p.rations || 0))
    c.water = Math.min(110, c.water + (p.flask || 0))
    p.rations = p.flask = 0
    p.returning = false
    p.raiding = false
    p.trek = null
  }
  if (p.trek && w.time >= p.untilTrek) {
    p.trek = null
    p.returning = true
    p.raiding = false
  }
  if (!atHome) {
    if (p.thirst > 54 && p.flask) {
      p.thirst = 0
      p.flask--
    }
    if (p.hunger > 53 && p.rations) {
      if (c.diet) eat(c, p, true)
      else {
        p.hunger = 0
        p.rations--
      }
    }
    const other = p.raiding
      ? w.tribes[p.raidTarget]
      : w.tribes.find((a) => a !== c && a.size && Math.abs(a.x - p.x) < 8 && dist(p, a) < 8)
    if (other && other.size && dist(p, other) < 8) {
      if(w.bands && !p.raiding && !other.relocation){
        // The traveller takes a dated address home. No remote inventory.
        p.heardRoute=hearthReport(w,other)
      }
      p.knownCamp = other.id
      p.sawCamp = true
      if (p.raiding && !p.load && dist(p, other) < 3) {
        if (!p.arrived) {
          p.arrived = w.time
          return
        }
        if (w.time - p.arrived < 2) return
        const portions = Math.min(5, Math.floor(other.food))
        if (portions) {
          if (c.diet) p.loot = withdraw(other, portions * dayFood)
          else other.food -= portions
          p.load = portions
          p.cargo = 'stolen'
          if (w.exchange) raidMemory(w, other.id, c.id)
          relations(w).taken += portions
          record(w, p, null, 'raids', p.name + ' took ' + portions + ' food from ' + other.name, log)
        }
        p.returning = true
        p.trek = null
        p.raiding = false
      }
    }
  }
}
export function depart(w, p, c, goal, raid) {
  if (p.errand || p.returning || p.trek || c.food < 2 || c.water < 3 || (raid && !p.sawCamp)) return
  // An interrupted trek may still have supplies. Settle them at the hearth
  // before issuing a new pack, including visits scheduled at midnight.
  if (w.provisioning && p.provisions) {
    if (dist(p, c) >= 5) return
    returnRations(c, p)
    c.water = Math.min(110, c.water + (p.flask || 0))
    p.flask = 0
  }
  if (c.diet) provisions(c, p)
  else {
    c.food -= 2
    p.rations = 2
  }
  c.water -= 3
  p.flask = 3
  p.trek = { x: goal.x, z: goal.z }
  p.arrived = null
  p.raidTarget = raid ? goal.id : null
  p.raiding = raid
  p.untilTrek = w.time + 72
}
