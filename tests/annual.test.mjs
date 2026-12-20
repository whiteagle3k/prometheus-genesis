import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, age } from '../src/world.js'
import {
  DAY,
  YEAR,
  yearHours,
  season,
  month,
  breedingYear,
  firstOfMonth,
  daysToHours,
  dailyChance,
} from '../src/species.js'
import { Carcass, hydrate } from '../src/resources.js'
import { cropUnits, growCrop } from '../src/calibration.js'
import {
  checkLoad,
  carryingLimit,
  reportKill,
  encircled,
  quarryFor,
  recallKill,
} from '../src/annual.js'
import { energyBalance, storeFood, withdraw, totalKcal } from '../src/nutrition.js'
import { balance, travel, closeKin, recruit } from '../src/wolves.js'
import { speedAt, knobAt } from '../src/timeZoom.js'
import { durationsFor, compare } from '../src/experiments.js'
import { study } from '../src/study.js'
import { Timeline } from '../src/timeline.js'
const annual = () =>
  create(731, 12, {
    cycle: 'full',
    innovation: true,
    specialize: true,
    demography: true,
    climate: true,
  })
test('Gregorian month lengths in March order, one February transition, seasons and legacy days', () => {
  const w = annual(),
    bins = Array(12).fill(0),
    seasons = [0, 0, 0, 0]
  const fish = w.fish[0]
  let starts = 0
  for (let d = 0; d < 365; d++) {
    w.time = d * DAY
    bins[month(w.time, w) - 1]++
    seasons[season(w)]++
    if (firstOfMonth(w)) starts++
    fish.daily(w)
  }
  assert.deepEqual(bins, [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31])
  assert.deepEqual(seasons, [92, 92, 91, 90])
  assert.equal(starts, 12)
  assert.equal(fish.eggs, 0)
  assert.equal(fish.young[2], 8)
  assert.equal(breedingYear(305 * DAY, w), 0)
  assert.equal(breedingYear(306 * DAY, w), 1)
  assert.equal(yearHours(w), 8760)
  assert.equal(yearHours({}), 1152)
  assert.equal(daysToHours(62, w), 1488)
  assert.equal(daysToHours(365), YEAR)
  assert.ok(Math.abs((1 - dailyChance(w, 0.024)) ** 365 - (1 - 0.024) ** 48) < 1e-10)
})
test('unequal seasons deliver exactly the assigned annual crops', () => {
  const w = annual(),
    f = w.calibration
  f.mast = true
  for (const kind of [8, 11]) {
    const g = w.groves.find((g) => g.kind === kind)
    for (w.time = DAY; w.time <= 365 * DAY; w.time += DAY) growCrop(w, g)
    assert.ok(Math.abs(f.offered[+(kind === 8)] - cropUnits(f, g)) < 1e-7)
  }
})
test('animal pregnancy and weaning use full days through save and restore', () => {
  const w = annual()
  const [sire, dam] = w.animals.filter((a) => a.kind === 7).sort((a, b) => a.uid - b.uid)
  Object.assign(sire, { x: dam.x, z: dam.z })
  assert.ok(dam.conceive(w, sire))
  const { days, due } = dam.pregnancy
  assert.equal(due - w.time, days * DAY)
  const copy = hydrate(JSON.parse(JSON.stringify(w)))
  const mom = copy.animals.find((b) => b.uid === dam.uid)
  copy.time = due - 1
  assert.equal(mom.deliver(copy).length, 0)
  copy.time++
  const pup = mom.deliver(copy)[0]
  assert.ok(pup.dependent(due + 56 * DAY - 1))
  assert.ok(!pup.dependent(due + 56 * DAY))
  assert.ok(closeKin(mom, pup))
  assert.equal(pup.maturity, (pup.sex ? 2 : 3) * 8760)
})
test('a dispersing pair meets in person and establishes a territory, related wolves cannot pair', () => {
  const w = annual()
  const wolves = w.animals.filter((a) => a.kind === 7)
  const ids = wolves.map((a) => a.uid)
  const [m, f, , a, n, g, b] = wolves
  for (const wolf of wolves) {
    wolf.x = m.x
    wolf.z = m.z
    wolf.born = -4 * 8760
  }
  for (const [x, y] of [
    [m, f],
    [n, g],
  ]) {
    x.partner = y.uid
    y.partner = x.uid
  }
  a.parents = [ids[0], ids[1]]
  b.parents = [ids[4], ids[5]]
  a.grandparents = [-1]
  b.grandparents = [-1]
  recruit(w, [m, f, n, g, a, b])
  assert.ok(!a.seek && !b.seek)
  b.grandparents = [-2]
  recruit(w, [m, f, n, g, a, b])
  assert.equal(a.seek, b.uid)
  assert.equal(w.fieldwork.newPacks, 0)
  assert.ok(travel(w, a, new Map(wolves.map((x) => [x.uid, x]))))
  assert.equal(a.partner, b.uid)
  assert.equal(a.pack, b.pack)
  assert.ok(w.ranges.packs[a.pack])
  assert.equal(w.fieldwork.newPacks, 1)
  recruit(w, [a])
  assert.equal(a.partner, null)
  assert.equal(w.fieldwork.widowed, 1)
})
test('tracking uses stale prints, coordinated flanks require opposite positions', () => {
  const w = annual(),
    p = w.people[0],
    deer = w.animals.find((a) => a.kind === 0)
  Object.assign(deer, { x: p.x + 12, z: p.z, print: { x: p.x + 1, z: p.z, uid: deer.uid, at: w.time } })
  assert.equal(quarryFor(w, p, [p], [deer], 6), null)
  assert.equal(p.trail.x, p.x + 1)
  w.time += 8
  quarryFor(w, p, [p], [deer], 6)
  assert.equal(p.trail, null)
  assert.ok(
    encircled(
      [
        { x: -1, z: 0 },
        { x: 1, z: 0 },
      ],
      { x: 0, z: 0 },
    ),
  )
  assert.ok(
    !encircled(
      [
        { x: -1, z: 0 },
        { x: -2, z: 0 },
      ],
      { x: 0, z: 0 },
    ),
  )
})
test('food cannot multiply between cutting, transit, storage and withdrawal', () => {
  const w = annual(),
    c = w.tribes[0]
  const p = w.people[0],
    q = w.people[1]
  Object.assign(q, { x: p.x, z: p.z, born: -20 * 8760, load: 0 })
  const site = new Carcass(w, w.animals[0], 24)
  Object.assign(site, { x: p.x, z: p.z })
  w.carcasses.push(site)
  reportKill(w, p, site, [p, q])
  assert.equal(recallKill(w, q, c, 15), site)
  assert.equal(balance(w, 'human'), 0)
  const base = carryingLimit(q)
  q.energy = 0
  assert.ok(carryingLimit(q) <= base)
  Object.assign(q, { cargo: 'meat', load: 4, freshUntil: w.time })
  checkLoad(w, q)
  checkLoad(w, q)
  assert.equal(w.fieldwork.transitLoss, 4)
  assert.equal(q.load, 0)
  Object.assign(p, { x: c.x, z: c.z, energy: 90, born: -20 * 8760 })
  Object.assign(c, { size: 1, fire: 4, wood: 3 })
  c.diet.stock[1] = 18000
  c.diet.delivered[1] = 18000
  storeFood(w, c, [p], 0.08)
  assert.ok(c.diet.dried > 0 && c.diet.dried <= c.diet.stock[1])
  assert.equal(energyBalance(w), 0)
  withdraw(c, totalKcal(c.diet.stock))
  assert.equal(c.diet.dried, 0)
})
test('full calendar survives rewind, A/B branching and interleaving with old games', () => {
  const t = Timeline.fresh(annual())
  const legacy = create(731, 12, { calibration: 'combined' })
  const before = age(t.latest, t.latest.people[0])
  assert.equal(age({ ...t.latest, time: t.latest.time + 8760 }, t.latest.people[0]), before + 1)
  assert.deepEqual(durationsFor(t.latest), [24, 2190, 8760, 43800])
  assert.equal(speedAt(400, t.latest), 8760 * 3)
  assert.equal(knobAt(8760 * 15, t.latest), 500)
  assert.equal(speedAt(400, legacy), YEAR * 3)
  for (let i = 0; i < 60; i++) {
    t.advance()
    tick(legacy)
  }
  const restored = Timeline.restore(t.snapshot())
  restored.seek(8)
  restored.rebuild()
  const copy = restored.current
  for (let i = 0; i < 60; i++) tick(copy)
  assert.equal(copy.seed, t.latest.seed)
  assert.deepEqual(copy.fieldwork, t.latest.fieldwork)
  const trial = compare(t, 'dry', 8760)
  assert.equal(trial.branches[1].latest.conditions.until, t.latest.time + 8760)
  assert.equal(yearHours(legacy), 1152)
})

test('quarter-year samples include the last six hours with matching census times', () => {
  const t = Timeline.fresh(annual())
  const trial = study(t, 'identical', 2190)
  while (!trial.done) trial.step(1000)
  const { samples } = trial.pairs[0]
  assert.equal(samples.length, 93)
  assert.equal(samples.at(-1).hour, 8 + 2190)
  assert.deepEqual(samples.at(-1).values[0], samples.at(-1).values[1])
  assert.equal(trial.primary.branches[0].latest.time, samples.at(-1).hour)
})
