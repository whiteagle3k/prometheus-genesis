import { create, tick, YEAR } from '../src/world.js'
import { energyBalance, totalKcal, pantry } from '../src/nutrition.js'
import { balance } from '../src/wolves.js'
import { hydrate } from '../src/resources.js'
import { readFileSync, writeFileSync, renameSync } from 'node:fs'
import assert from 'node:assert/strict'
const [profile, seedArg, period, file, resume] = process.argv.slice(2)
const seed = Number(seedArg),
  years = Number(period)
assert.ok(Number.isInteger(seed) && Number.isInteger(years) && years > 0)
const vacant = profile === 'empty'
const rules = vacant ? 'combined' : profile
const w = resume
  ? hydrate(JSON.parse(readFileSync(resume, 'utf8')))
  : create(seed, 12, {
      climate: true,
      demography: true,
      calibration: rules,
      specialize: true,
      innovation: true,
    })
const f = w.calibration
assert.equal(f.profile, rules)
if (vacant && !resume) {
  w.people = []
  w.nutrition.initial = 0
  for (const c of w.tribes) {
    c.food = c.fire = c.water = c.wood = c.size = 0
    c.diet = pantry(c.diet)
  }
}
if (vacant) assert.equal(w.people.length, 0)
assert.equal(w.origin, seed)
const start = (w.time - 8) / YEAR
assert.ok(Number.isInteger(start) && start < years)
const sum = (fn) => w.tribes.reduce((s, c) => s + fn(c), 0)
const food = (key) => [0, 1, 2].map((i) => sum((c) => c.diet[key][i]))
for (let year = start + 1; year <= years; year++) {
  for (let i = 0; i < YEAR; i++) tick(w)
  assert.equal(energyBalance(w), 0)
  const animals = w.wildlife.map(() => 0)
  for (const a of w.animals) if (!a.dead) animals[a.kind]++
  assert.deepEqual(
    animals,
    w.wildlife.map((s) => s.initial + s.born - s.lost - s.hunted),
  )
  for (const origin in w.packs.meat) assert.equal(balance(w, origin), 0)
  const people = w.people.filter((p) => !p.died)
  assert.equal(people.length, (vacant ? 0 : 72) + w.counts.births - w.counts.deaths)
  assert.ok(w.tribes.every((c) => c.diet.stock.every((k) => Number.isSafeInteger(k) && k >= 0)))
  const row = {
    profile,
    seed,
    year,
    weather: w.climate.seed,
    pop: people.length,
    births: w.counts.births,
    deaths: w.counts.deaths,
    hunger: w.people.filter((p) => p.died && p.reason === 'Hunger').length,
    clash: w.people.filter((p) => p.died && p.reason.startsWith('Clash')).length,
    camps: new Set(people.map((p) => p.tribe)).size,
    gen: Math.max(0, ...people.map((p) => p.generation)),
    innovations: Object.keys(w.innovation.first).length,
    animals,
    hunts: w.counts.hunts,
    wolfHunts: w.packs.kills,
    meat: Object.values(w.packs.meat).reduce((s, c) => s + c.wolf, 0),
    wolfHours: f.wolfHours,
    turns: w.ranges.turns,
    offered: f.offered.map(Math.round),
    grown: f.grown.map(Math.round),
    mast: f.oakYears,
    delivered: food('delivered'),
    eaten: food('eaten'),
    lost: sum((c) => totalKcal(c.diet.waste)),
    stored: sum((c) => totalKcal(c.diet.stock)),
    work: f.hours,
    adultHours: f.adultHours,
    adultEnergy: f.adultEnergy,
    adultMass: f.adultMass.map(Math.round),
    days: sum((c) => c.ledger.monitored),
    severe: sum((c) => c.ledger.hungryDays),
  }
  console.log(JSON.stringify(row))
  if (file && (year % 25 === 0 || year === years)) {
    writeFileSync(file + '.partial', JSON.stringify(w))
    renameSync(file + '.partial', file)
  }
}
