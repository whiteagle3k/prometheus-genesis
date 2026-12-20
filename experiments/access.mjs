import { accessWorld } from './access-world.mjs'
import { tick } from '../src/world.js'
import { dist } from '../src/island.js'
import { energyBalance } from '../src/nutrition.js'
import { residual } from '../src/reserves.js'
import { balance } from '../src/wolves.js'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const [mode, number, limit, out] = process.argv.slice(2)
const seed = Number(number),
  years = Number(limit)
const { w, empty } = accessWorld(mode, seed)
const sum = (a) => a.reduce((s, n) => s + n, 0)
const m = {
  humanKm: 0,
  adultHours: 0,
  huntHours: 0,
  wolfKm: 0,
  wolfHours: 0,
  packHours: 0,
  nearHours: 0,
  lastWolfDay: 0,
}
const loc = new Map()
const travel = [0, 0]
const huntingDays = new Set()
for (let y = 1; y <= years; y++) {
  const winter = { start: 0, end: 0, births: 0, losses: 0, kills: 0, hunted: 0 }
  const census = () => w.wildlife.slice(0, 2).map((s) => s.initial + s.born - s.lost - s.hunted)
  for (let i = 0; i < 8760; i++) {
    const d = w.time % 8760
    if (d === 275 * 24 - 1 || d === 8759) {
      const sign = d === 8759 ? 1 : -1
      winter[sign > 0 ? 'end' : 'start'] = sum(census())
      for (const k of [0, 1]) {
        winter.births += sign * w.wildlife[k].born
        winter.losses += sign * w.wildlife[k].lost
        winter.hunted += sign * w.wildlife[k].hunted
        winter.kills += sign * w.packs.kills[k]
      }
    }
    tick(w)
    const packs = new Set()
    const track = (p, k) => {
      const last = loc.get(p)
      if (last) {
        const km = dist(last, p) * w.region.km
        m[k] += km
        if (k === 'humanKm') travel[Number(p.sex)] += km
      }
      loc.set(p, { x: p.x, z: p.z })
    }
    for (const p of w.people)
      if (!p.died && w.time - p.born >= 18 * 8760) {
        track(p, 'humanKm')
        m.adultHours++
        if (p.action === 'hunt') {
          m.huntHours++
          huntingDays.add(p.id + '-' + Math.floor((w.time - 9) / 24))
        }
      }
    for (const a of w.animals)
      if (a.kind === 7 && !a.dead) {
        m.lastWolfDay = Math.ceil((w.time - 8) / 24)
        if (w.time - a.born < 8760) continue
        track(a, 'wolfKm')
        m.wolfHours++
        if (packs.has(a.pack)) continue
        packs.add(a.pack)
        m.packHours++
        if (w.animals.some((b) => !b.dead && b.kind < 2 && !(b.evade > w.time) && dist(a, b) < 13))
          m.nearHours++
      }
  }
  const alive = w.people.filter((p) => !p.died)
  const wolves = w.animals.filter((a) => a.kind === 7 && !a.dead).length
  const b = w.links.wolves
  assert.equal(energyBalance(w), 0)
  assert.ok(Math.abs(residual(w)) < 0.1)
  for (const origin in w.packs.meat) assert.equal(balance(w, origin), 0)
  assert.equal(alive.length, (empty ? 0 : 72) + w.counts.births - w.counts.deaths)
  assert.equal(wolves + b.age + b.early + b.starved + b.orphaned, 8 + w.wildlife[7].born)
  const [deer, boar] = census()
  for (const [k, n] of [deer, boar].entries())
    assert.equal(n, w.animals.filter((a) => !a.dead && a.kind === k).length)
  assert.equal(winter.start + winter.births - winter.losses - winter.hunted, winter.end)
  const row = {
    deer,
    boar,
    winter,
    herds: w.herds,
    mode,
    seed,
    y,
    weather: w.climate.seed,
    pop: alive.length,
    children: alive.filter((p) => w.time - p.born < 15 * 8760).length,
    births: w.counts.births,
    deaths: w.counts.deaths,
    hunger: w.people.filter((p) => p.died && p.reason === 'Hunger').length,
    deerBorn: w.wildlife[0].born,
    boarBorn: w.wildlife[1].born,
    otherLoss: w.wildlife[0].lost + w.wildlife[1].lost - w.packs.kills[0] - w.packs.kills[1],
    ...m,
    personHours: w.region.personHours,
    expense: sum(w.tribes.map((c) => c.diet.expense)),
    plant: sum(w.tribes.map((c) => c.diet.delivered[0])),
    meat: sum(w.tribes.map((c) => c.diet.delivered[1])),
    fish: sum(w.tribes.map((c) => c.diet.delivered[2])),
    attempts: sum(w.tribes.map((c) => c.ledger.attempts)),
    kills: w.counts.hunts,
    large: w.wildlife[0].hunted + w.wildlife[1].hunted,
    deliveredKg: w.fieldwork.deliveredKg,
    prey: w.animals.filter((a) => a.kind < 2 && !a.dead).length,
    wolves,
    pups: w.wildlife[7].born,
    yearlings: b.yearlings,
    starved: b.starved,
    wolfAttempts: w.packs.attempts,
    wolfKills: sum(w.packs.kills),
    wolfUngulates: sum(w.packs.kills) - w.packs.kills[2],
    kg: sum(Object.values(w.packs.meat).map((r) => r.wolf)),
    allWolfHours: w.calibration.wolfHours,
    techniques: Object.keys(w.innovation.first).length,
    lessons: w.innovation.lessons,
    ...(empty
      ? {}
      : {
          travel,
          adultBySex: w.calibration.adultHours,
          adultKcal: w.calibration.adultEnergy,
          huntingDays: huntingDays.size,
        }),
    ...w.access,
  }
  console.log(JSON.stringify(row))
  if (out) writeFileSync(out, JSON.stringify(w))
}
