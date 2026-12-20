import { cached } from '../src/seasons.js'
import { create, tick, DAY } from '../src/world.js'
import { balance } from '../src/wolves.js'
import { energyBalance, pantry } from '../src/nutrition.js'
import assert from 'node:assert/strict'
import { hydrate } from '../src/resources.js'
import { readFileSync, writeFileSync } from 'node:fs'

const [mode, input, limit = '10', checkpoint, resume, prior] = process.argv.slice(2)
const seed = Number(input),
  years = Number(limit)
assert.ok(Number.isInteger(seed) && Number.isInteger(years) && years > 0)
const empty = mode === 'empty' || mode === 'wild'
const regional = ['regional', 'compact', 'settled', 'fresh', 'hostile', 'wild'].includes(mode)
const adaptation = regional && (empty ? 'regional' : mode)
const w = resume
  ? hydrate(JSON.parse(readFileSync(resume, 'utf8')))
  : create(seed, 12, {
      cycle: empty || regional ? 'full' : mode,
      adaptation,
      demography: true,
      climate: true,
      specialize: true,
      innovation: true,
    })
if (empty && !resume) {
  w.people = []
  w.nutrition.initial = 0
  for (const c of w.tribes) {
    c.food = c.fire = c.wood = c.water = c.size = 0
    c.diet = pantry(c.diet)
  }
}
const sum = (list, fn) => list.reduce((s, x) => s + fn(x), 0)
const f = w.fieldwork
const start = (w.time - 8) / DAY
const end = resume ? JSON.parse(readFileSync(prior, 'utf8').trim().split('\n').at(-1)) : null
if (resume) {
  assert.deepEqual([end.seed, end.mode, end.day, end.weather], [seed, mode, start, w.climate.seed])
  assert.equal(w.origin, seed)
  assert.equal(w.region?.mode ?? false, adaptation)
  assert.equal(w.cycle, empty || regional ? 'full' : mode)
  assert.equal(w.counts.births, end.births)
  assert.equal(w.people.length - w.counts.deaths, end.pop)
  assert.ok(start % 365 === 0 && start < 365 * years)
}
let wolfZero = end?.wolfZero ?? null,
  humanZero = end?.humanZero ?? null
for (let d = start + 1; d <= 365 * years; d++) {
  for (let i = 0; i < DAY; i++) tick(w)
  const pop = w.people.length - w.counts.deaths
  const wolves = w.animals.filter((a) => a.kind === 7 && !a.dead)
  if (!pop && !empty) humanZero ??= d
  if (!wolves.length) wolfZero ??= d
  if (d % 365 && ![30, 92, 184, 275, 330].includes(d)) continue
  const animals = w.wildlife.map(() => 0)
  for (const a of w.animals) if (!a.dead) animals[a.kind]++
  assert.deepEqual(
    animals,
    w.wildlife.map((s) => s.initial + s.born - s.lost - s.hunted),
  )
  for (const origin in w.packs.meat) assert.equal(balance(w, origin), 0)
  assert.equal(energyBalance(w), 0)
  assert.equal(pop, (empty ? 0 : 72) + w.counts.births - w.counts.deaths)
  assert.equal(pop, w.people.filter((p) => !p.died).length)
  const meat = Object.values(w.packs.meat)
  const cut = sum(meat, (r) => r.human)
  const carried = sum(w.people, (p) => (p.cargo === 'meat' ? p.load : 0))
  assert.equal(cut, carried + f.deliveredKg + f.stranded + f.transitLoss)
  const delivered = [0, 1, 2].map((i) => sum(w.tribes, (c) => c.diet.delivered[i]))
  assert.equal(delivered[1] + f.spillKcal, f.deliveredKg * 1540)
  assert.ok(w.tribes.every((c) => c.diet.stock.every((k) => Number.isSafeInteger(k) && k >= 0)))
  assert.ok(w.tribes.every((c) => (c.diet.dried ?? 0) <= c.diet.stock[1]))
  const dormant = sum(w.groves, (g) => g.dormant || 0)
  assert.ok(Math.abs(f.winterGrowth - f.winterGrazed - dormant) < 1e-4)
  if (w.region) {
    assert.equal(w.region.saved, w.region.retrieved + cached(w) + w.region.rot)
    assert.ok(w.region.caches.every((a) => a.stock.every((k) => Number.isSafeInteger(k) && k >= 0)))
  }
  const deaths = {}
  for (const p of w.people)
    if (p.died) {
      const k = p.reason.startsWith('Clash') ? 'Clash' : p.reason
      deaths[k] = (deaths[k] || 0) + 1
    }
  console.log(
    JSON.stringify({
      mode,
      ...(w.region
        ? {
            region: {
              ...w.region,
              caches: undefined,
              seed: undefined,
              cached: cached(w),
              internal: w.relations.internal,
              external: w.relations.external,
              raids: w.relations.raids,
              aid: w.relations.aid,
            },
          }
        : {}),
      seed,
      day: d,
      weather: w.climate.seed,
      pop,
      humanZero,
      wolfZero,
      births: w.counts.births,
      deaths,
      camps: new Set(w.people.filter((p) => !p.died).map((p) => p.tribe)).size,
      animals,
      litters: w.packs.litters,
      pups: w.wildlife[7].born,
      dispersals: w.packs.dispersals,
      packs: new Set(wolves.map((a) => a.pack)).size,
      pairs: wolves.filter(
        (a) => a.sex && wolves.some((b) => b.uid === a.partner && b.partner === a.uid),
      ).length,
      wolfHours: w.calibration.wolfHours,
      wolfFood: sum(meat, (k) => k.wolf),
      wolfHunts: w.packs.kills,
      hunts: w.counts.hunts,
      attempts: sum(w.tribes, (c) => c.ledger.attempts),
      cut,
      carried,
      delivered,
      work: w.calibration.hours,
      humanKill: w.packs.meat.human,
      innovations: Object.keys(w.innovation.first).length,
      lessons: w.innovation.lessons,
      ...f,
      carryDistance: Math.round(f.carryDistance),
      winterGrowth: Math.round(f.winterGrowth),
      winterGrazed: Math.round(f.winterGrazed),
    }),
  )
}
if (checkpoint) writeFileSync(checkpoint, JSON.stringify(w))
