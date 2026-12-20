import { affinity, receptive, seedAffinities, threshold } from './affinity.js'
import { yearHours } from './species.js'
import { clearPath, dist, land, rand } from './island.js'
import { remember } from './mind.js'
import { Deposit, stimulus } from './resources.js'

export const effects = ['Sparks from impact', 'Light from friction', 'Heat from water']
export const colors = [0xffab46, 0x5feaff, 0xff749f]

// Use a separate stream and the active terrain. The same seed gives both
// competitors the same geology when they share the same starting sites.
export function seedMinerals(w, mutation) {
  const magic = {
    seed: w.origin ^ 0x2410ab71,
    trials: 0,
    pulses: 0,
    lessons: 0,
    burns: 0,
    ignitions: 0,
  }
  w.magic = magic
  seedAffinities(w, mutation)
  w.deposits = []
  const anchors = w.tribes
  for (let i = 0; i < Math.max(3, anchors.length); i++) {
    const home = anchors[i % anchors.length]
    const bearing = rand(magic) * Math.PI * 2
    for (let j = 0; j < 80; j++) {
      const r = 9 + (j % 6),
        a = bearing + j * 2.4
      const pos = {
        x: Math.round(home.x + r * Math.sin(a)),
        z: Math.round(home.z + r * Math.cos(a)),
      }
      if (
        !land(pos.x, pos.z) ||
        !clearPath(home, pos) ||
        anchors.some((c) => dist(c, pos) < 7) ||
        w.deposits.some((d) => dist(d, pos) < 5)
      )
        continue
      w.deposits.push(new Deposit(w, pos, i % effects.length))
      break
    }
  }
}

export const specialistUses = 8
export const uses = (p, k) => p.crystalUses?.[k] ?? 0
const oldEnough = (w, p) => w.time - p.born >= 12 * yearHours(w)
const mastery = (p, k) => Math.min(1, uses(p, k) / specialistUses)

// Probability of controlling a correct stimulus. Knowledge selects the stimulus
// but neither teaching nor practice can bypass an inherited limit.
export function controlChance(w, p, k) {
  if (!receptive(w, p, k)) return 0
  const sensitivity = (affinity(w, p, k) - threshold) / (100 - threshold)
  const weather = w.weather ? [0, -0.12, 0.08][k] : 0
  return Math.min(0.98, 0.37 + 0.36 * sensitivity + 0.24 * mastery(p, k) +
    0.09 * p.genes.dexterity + weather)
}

export function proposeStudy(w, p, c, options, winter) {
  if (p.ember > w.time) {
    if (c.fire < 16 && (c.fire > 0 || c.wood > 0))
      options.push(['kindle', 1.25, 'Carrying a spark', c])
    return
  }
  if (p.energy < 43 || p.thirst > 55 || p.hunger > 60 || p.ill || p.wound > w.time || p.trek) return
  const continuing = p.action === 'study'
  if (!continuing && rand(w.magic) >= 0.13 + (p.crystalUses ? 0.12 : 0)) return
  const hour = w.time % 24
  let chosen, best = 0
  for (const d of w.deposits) {
    const k = d.kind
    if (d.charge < 360 || !d.available || (continuing && d.uid !== p.mineral)) continue
    const known = p.methods?.includes(k)
    if (p.unresponsive?.[k] || (known && !receptive(w, p, k))) continue
    const skill = mastery(p, k)
    const gap = dist(p, d)
    if (gap > 8 + 5 * skill || !clearPath(p, d)) continue
    const useful = [
      c.fire < 10 && (c.fire > 0 || c.wood > 0),
      hour >= 16 && !(p.lit > w.time),
      winter && (hour >= 17 || hour < 6) && !(p.warm > w.time),
    ][k]
    if (known && !useful) continue
    const value = (known ? 1.04 + 0.16 * skill : 0.39 + 0.49 * p.genes.curious) - gap * 0.018
    if (value > best) {
      best = value
      chosen = d
    }
  }
  if (chosen) options.push(['study', best, 'Drawn to the glow', chosen])
}

function learn(w, p, kind, log, teacher) {
  p.methods ??= []
  p.methods.push(kind)
  if (teacher) {
    w.magic.lessons++
    p.crystalMentors ??= {}
    p.crystalMentors[kind] = teacher.id
  }
  remember(w, p, effects[kind], teacher ? 0.35 : 0.72)
  log(w, p, p.name + ' · ' + effects[kind], teacher ? 'mineralLesson' : 'mineral')
}

// Social encounters precede the infant action check in the main loop.
// Only someone who has repeated a technique can demonstrate it.
export function teachMineral(w, p, other, log) {
  if (!other.methods || !oldEnough(w, p) || !oldEnough(w, other)) return
  const kind = other.methods.find(k => uses(other, k) >= 2 && !p.methods?.includes(k))
  if (kind == null) return
  const trust = p.tribe === other.tribe ? 1 : 0.3
  const school = w.magic.society?.schools.some(s =>
    s.id === other.id && s.camp === p.tribe && p.tribe === other.tribe && s.k === kind)
  const chance = trust * (0.008 + 0.024 * mastery(other, kind)) * (school ? 1.5 : 1)
  if (rand(w.magic) < chance) learn(w, p, kind, log, other)
}

export function study(w, p, d, log) {
  if (!oldEnough(w, p) || dist(p, d) > 0.1 || !d.available || d.charge < 360 || p.energy < 7) return
  const k = d.kind
  const known = p.methods?.includes(k)
  // Once a stimulus has failed to match this mineral, try another one.
  const tried = p.crystalTests?.[k] ?? 0
  const choices = [0, 1, 2].filter(m => !(tried & (1 << m)))
  const method = known ? stimulus[k] : choices[Math.floor(rand(w.magic) * choices.length)]
  w.magic.trials++
  p.energy -= 7
  if (method === 1) p.thirst += 6
  if (method !== stimulus[k]) {
    p.crystalTests ??= {}
    p.crystalTests[k] = tried | (1 << method)
    return
  }
  if (!receptive(w, p, k)) {
    p.unresponsive ??= {}
    p.unresponsive[k] = true
    remember(w, p, 'No response from the crystal', -0.1)
    return
  }
  if (rand(w.magic) >= controlChance(w, p, k)) {
    // A highly charged deposit can discharge into an unsteady hand.
    if (k !== 1 && rand(w.magic) < (d.charge / 1000) * (1 - p.genes.dexterity) * (1 - mastery(p, k))) {
      w.magic.burns++
      p.hp = Math.max(1, p.hp - 6)
      p.wound = Math.max(p.wound, w.time + 8)
      d.charge -= 360
      remember(w, p, 'Burned by a mineral', -0.35)
    }
    return
  }
  if (!d.release(w.time, method)) return
  d.lastUser = p.id
  w.magic.pulses++
  if (k === 0) p.ember = w.time + 8
  if (k === 1) p.lit = w.time + 9
  if (k === 2) p.warm = w.time + 12
  if (!known) {
    if (rand(w.magic) < 0.075 + p.genes.learn * 0.18) learn(w, p, k, log)
    return
  }
  p.crystalUses ??= [0, 0, 0]
  p.crystalUses[k]++
}
