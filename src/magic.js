import { clearPath, dist, land, rand } from './island.js'
import { remember } from './mind.js'
import { Deposit } from './resources.js'

export const effects = ['Sparks from impact', 'Light from friction', 'Heat from water']
export const colors = [0xffab46, 0x5feaff, 0xff749f]

// Use a separate stream and the active terrain. The same seed gives both
// competitors the same geology when they share the same starting sites.
export function seedMinerals(w) {
  const magic = {
    seed: w.origin ^ 0x2410ab71,
    trials: 0,
    pulses: 0,
    lessons: 0,
    burns: 0,
    ignitions: 0,
  }
  w.magic = magic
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

export function proposeStudy(w, p, c, options, winter) {
  if (p.ember > w.time) {
    if (c.fire < 16 && (c.fire > 0 || c.wood > 0))
      options.push(['kindle', 1.25, 'Carrying a spark', c])
    return
  }
  if (p.energy < 43 || p.thirst > 55 || p.hunger > 60 || p.ill || p.wound > w.time || p.trek) return
  const continuing = p.action === 'study'
  if (!continuing && rand(w.magic) >= 0.13) return
  const hour = w.time % 24
  let chosen,
    best = 0
  for (const d of w.deposits) {
    if (d.charge < 360 || !d.available || (continuing && d.uid !== p.mineral)) continue
    const gap = dist(p, d)
    if (gap > 8 || !clearPath(p, d)) continue
    const known = p.methods?.includes(d.kind)
    const useful = [
      c.fire < 10 && (c.fire > 0 || c.wood > 0),
      hour >= 16 && !(p.lit > w.time),
      winter && !(p.warm > w.time),
    ][d.kind]
    if (known && !useful) continue
    const value = (known ? 1.04 : 0.39 + 0.49 * p.genes.curious) - gap * 0.018
    if (value > best) {
      best = value
      chosen = d
    }
  }
  if (chosen) options.push(['study', best, 'Drawn to the glow', chosen])
}

function learn(w, p, kind, log, taught) {
  p.methods ??= []
  p.methods.push(kind)
  if (taught) w.magic.lessons++
  remember(w, p, effects[kind], taught ? 0.35 : 0.72)
  log(w, p, p.name + ' · ' + effects[kind], taught ? 'mineralLesson' : 'mineral')
}

// Called during an actual encounter, after the normal social learning check.
export function teachMineral(w, p, other, log) {
  const kind = other.methods?.find((k) => !p.methods?.includes(k))
  if (kind != null && rand(w.magic) < 0.055) learn(w, p, kind, log, true)
}

export function study(w, p, d, log) {
  if (dist(p, d) > 0.1 || !d.available || d.charge < 360 || p.energy < 7) return
  const known = p.methods?.includes(d.kind)
  const method = known ? [2, 0, 1][d.kind] : Math.floor(rand(w.magic) * 3)
  w.magic.trials++
  p.energy -= 7
  if (method === 1) p.thirst += 6
  if (!d.release(w.time, method)) return
  d.lastUser = p.id
  w.magic.pulses++
  if (d.kind === 0) p.ember = w.time + 8
  if (d.kind === 1) p.lit = w.time + 9
  if (d.kind === 2) p.warm = w.time + 12
  if (known) return
  if (rand(w.magic) < 0.075 + p.genes.learn * 0.18) {
    learn(w, p, d.kind, log, false)
  } else if (d.kind !== 1 && rand(w.magic) > p.genes.dexterity) {
    w.magic.burns++
    p.hp = Math.max(1, p.hp - 6)
    remember(w, p, 'Burned by a mineral', -0.35)
  }
}
