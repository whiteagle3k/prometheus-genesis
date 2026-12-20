import { create, tick } from '../src/world.js'
import { pairCounts } from '../src/networks.js'
import { pantry, energyBalance } from '../src/nutrition.js'
import { balance } from '../src/wolves.js'
import { residual } from '../src/reserves.js'
import { fieldMeatKcal } from '../src/calibration.js'
import { hydrate } from '../src/resources.js'
import { readFileSync, writeFileSync, renameSync } from 'node:fs'
import assert from 'node:assert/strict'
const [mode, input, limit, out, resume] = process.argv.slice(2)
const seed = Number(input),
  years = Number(limit),
  empty = ['wild', 'reserve', 'graze', 'valleys', 'growthWild', 'priorityWild'].includes(mode)
assert.ok(Number.isInteger(seed) && Number.isInteger(years) && years > 0)
const connections =
  {
    wild: 'packs',
    reserve: 'forest',
    graze: 'browse',
    valleys: 'valley',
    growthWild: 'growth',
    priorityWild: 'provision',
  }[mode] ?? mode
const w = resume
  ? hydrate(JSON.parse(readFileSync(resume)))
  : create(seed, 12, {
      connections,
      adaptation: 'regional',
      cycle: 'full',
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
const start = (w.time - 8) / 8760
assert.equal(w.origin, seed)
assert.equal(w.links.mode, connections)
assert.equal(w.people.length - w.counts.births, empty ? 0 : 72)
assert.ok(Number.isInteger(start) && start < years)
for (let y = start + 1; y <= years; y++) {
  for (let i = 0; i < 8760; i++) tick(w)
  const living = w.people.filter((p) => !p.died)
  const wolves = w.animals.filter((a) => a.kind === 7 && !a.dead)
  const prey = w.wildlife.map((a) => a.initial + a.born - a.hunted - a.lost)
  assert.deepEqual(
    prey,
    prey.map((_, k) => w.animals.filter((a) => a.kind === k && !a.dead).length),
  )
  assert.equal(energyBalance(w), 0)
  assert.equal(living.length, (empty ? 0 : 72) + w.counts.births - w.counts.deaths)
  for (const origin in w.packs.meat) assert.equal(balance(w, origin), 0)
  const kg = Object.values(w.packs.meat).reduce((s, r) => s + r.wolf, 0)
  const b = w.links.wolves
  if (b) {
    assert.ok(Math.abs(residual(w)) < 0.1)
    assert.equal(b.eaten, kg * fieldMeatKcal)
    assert.equal(
      prey[7] + b.age + b.early + b.starved + b.orphaned,
      w.wildlife[7].initial + w.wildlife[7].born,
    )
  }
  const age = (p) => (w.time - p.born) / 8760
  const born = w.people.filter((p) => p.parents.length)
  const alleles = living.flatMap((p) => p.alleles)
  const row = {
    mode,
    seed,
    y,
    weather: w.climate.seed,
    pop: living.length,
    children: living.filter((p) => age(p) < 15).length,
    older: living.filter((p) => age(p) >= 50).length,
    camps: new Set(living.map((p) => p.tribe)).size,
    births: born.length,
    cross: born.filter((p) => w.people[p.parents[0]].birthCamp !== w.people[p.parents[1]].birthCamp)
      .length,
    deaths: w.counts.deaths,
    hunger: w.people.filter((p) => p.died && p.reason === 'Hunger').length,
    ...pairCounts(w),
    trips: w.links.trips,
    settled: w.links.settled,
    heterozygosity: alleles.length
      ? alleles.reduce((n, a, i) => n + (i % 2 && a !== alleles[i - 1] ? 2 : 0), 0) / alleles.length
      : null,
    techniques: Object.keys(w.innovation.first).length,
    lessons: w.innovation.lessons,
    deer: prey[0],
    boar: prey[1],
    wolves: prey[7],
    pairs: wolves.filter(
      (a) => a.sex && wolves.some((q) => q.uid === a.partner && q.partner === a.uid),
    ).length,
    litters: w.packs.litters,
    pups: w.wildlife[7].born,
    wolfHours: w.calibration.wolfHours,
    kg,
    naturalKg: w.packs.meat.natural.wolf,
    wolfKills: w.packs.kills,
    humanKills: w.counts.hunts,
    budget: b,
  }
  assert.equal(row.cross, w.links.crossBirths)
  console.log(JSON.stringify(row))
  if (out) {
    writeFileSync(out + '.tmp', JSON.stringify(w))
    renameSync(out + '.tmp', out)
  }
}
