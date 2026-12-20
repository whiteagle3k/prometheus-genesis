import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { DAY } from '../src/species.js'
import { energyBalance, dayFood, withdraw, totalKcal } from '../src/nutrition.js'
import { cached, weatherCaches, preserve, migrateCamp, scout, defuse } from '../src/seasons.js'
import { dist, returnSteps } from '../src/island.js'
import { defaultSetup } from '../src/scenarios.js'
import { hydrate } from '../src/resources.js'
const island = (adaptation = 'regional', setup = null) =>
  create(731, 12, {
    cycle: 'full',
    adaptation,
    setup,
    innovation: true,
    climate: true,
    specialize: true,
    demography: true,
  })
test('Land area stays fixed when founders change and each control only drops its treatment', () => {
  const setup = defaultSetup()
  setup.bands = setup.bands.slice(0, 3)
  const w = island(),
    small = island('regional', setup),
    compact = island('compact')
  assert.equal(w.region.area, small.region.area)
  assert.equal(w.people.length / w.region.area, 0.11)
  assert.equal(small.people.length / small.region.area, 0.055)
  assert.ok(compact.region.area < w.region.area)
  assert.deepEqual(
    w.region.herds,
    w.wildlife.slice(0, 2).map((s) => s.initial),
  )
  assert.ok(compact.groves[0].capacity < w.groves[0].capacity)
  assert.equal(island('settled').region.mobile, false)
  assert.equal(island('hostile').region.restraint, false)
  assert.equal(island('fresh').region.storage, false)
  assert.equal(island(false).region, undefined)
  assert.throws(() => island('unknown'))
})
test('Caching needs labour, fire and spare supplies. Rot and retrieval conserve energy by location', () => {
  const w = island(),
    c = w.tribes[0]
  const p = w.people.find((p) => p.tribe === 0 && p.born < -16 * 365 * DAY)
  Object.assign(p, { x: c.x, z: c.z, energy: 90 })
  c.fire = 0
  preserve(w, c, [p])
  assert.equal(cached(w), 0)
  c.fire = 3
  preserve(w, c, [])
  assert.equal(cached(w), 0)
  preserve(w, c, [p])
  assert.ok(cached(w) > 0)
  assert.equal(energyBalance(w), 0)
  const a = w.region.caches[0],
    saved = cached(w)
  weatherCaches(w)
  assert.ok(cached(w) < saved)
  const used = withdraw(c, totalKcal(c.diet.stock))
  used.forEach((v, i) => (c.diet.eaten[i] += v))
  a.x++
  preserve(w, c, [p])
  assert.equal(c.food, 0)
  a.x--
  preserve(w, c, [p])
  assert.ok(c.food > 0 && c.food <= c.size)
  assert.equal(w.region.saved, w.region.rot + cached(w) + w.region.retrieved)
  assert.equal(energyBalance(w), 0)
})
test('Scouts, reachable water, carrying capacity and an empty destination constrain residential moves', () => {
  const w = island(),
    c = w.tribes[0],
    people = w.people.filter((p) => p.tribe === c.id)
  const s = w.sites.find(
    (s) => s.index >= 6 && returnSteps(s, c) < 44 && w.tribes.every((t) => dist(t, s) >= 17),
  )
  assert.ok(s)
  w.time = 63 * DAY
  const pos = { x: c.x, z: c.z }
  assert.equal(
    migrateCamp(w, c, people, () => {}),
    undefined,
  )
  c.known.push(s.index)
  scout(w, s, c)
  const report = c.reports[s.index]
  report.value = 100000
  report.water = 0
  for (const p of people) Object.assign(p, { ...pos, load: 0 })
  assert.equal(
    migrateCamp(w, c, people, () => {}),
    undefined,
  )
  report.water = 70
  const entries = []
  const before = totalKcal(c.diet.stock)
  assert.equal(
    migrateCamp(w, c, people, (...e) => entries.push(e)),
    true,
  )
  assert.equal(entries.length, 1)
  assert.equal(c.x, s.x)
  assert.equal(c.z, s.z)
  assert.equal(c.fire, 0)
  assert.ok(people.every((p) => p.settling && p.x === pos.x && p.z === pos.z && !p.bed))
  assert.equal(w.region.moves, 1)
  assert.equal(totalKcal(c.diet.stock), before)
  assert.equal(energyBalance(w), 0)
  assert.deepEqual(w.movements.at(-1).origin, pos)
  assert.equal(w.movements.at(-1).kind, 'seasonal')
})
test('A truce prevents repeated escalation, defence can still turn violent', () => {
  const w = island(),
    [p, q] = w.people
  w.region.seed = 1
  assert.equal(defuse(w, p, q, false, 0, 1, false, 0), true)
  assert.equal(defuse(w, q, p, false, 0, 1, false, 0), true)
  assert.equal(w.region.disputes, 1)
  assert.equal(w.region.defused, 1)
  w.time += 4 * DAY
  w.region.seed = 2000
  assert.equal(defuse(w, p, q, true, 0, 1, false, 0), false)
  assert.equal(w.region.disputes, 2)
})
test('A save, rewind and fresh replay preserve cache inventory, reports and escalation stream', () => {
  const t = Timeline.fresh(island())
  for (let i = 0; i < DAY * 7; i++) t.advance()
  const w = t.latest
  const restored = hydrate(JSON.parse(JSON.stringify(w)))
  const rewind = Timeline.restore(t.snapshot())
  rewind.seek(8)
  while (!rewind.rebuild()) {}
  for (let i = 0; i < DAY * 7; i++) tick(rewind.current)
  assert.deepEqual(rewind.current.region, w.region)
  for (let i = 0; i < DAY; i++) {
    tick(w)
    tick(restored)
  }
  assert.deepEqual(restored.region, w.region)
  assert.deepEqual(restored.tribes[0].reports, w.tribes[0].reports)
  assert.equal(energyBalance(restored), 0)
  assert.ok(cached(restored) >= dayFood)
})
