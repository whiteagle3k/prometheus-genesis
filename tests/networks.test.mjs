import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { hydrate, Carcass } from '../src/resources.js'
import { fieldMeatKcal, edibleKg } from '../src/calibration.js'
import { energyBalance } from '../src/nutrition.js'
import { DAY } from '../src/species.js'
import { relatives, meet, visit, mature, pairCounts } from '../src/networks.js'
import { residual, metabolicHour } from '../src/reserves.js'
import { feedPack, balance } from '../src/wolves.js'
import { project } from '../experiments/isolation.mjs'
const island = (connections = 'linked') =>
  create(731, 12, {
    connections,
    cycle: 'full',
    adaptation: 'regional',
    demography: true,
    climate: true,
    specialize: true,
    innovation: true,
  })

test('Common grandparents remain known across moves and deaths', () => {
  const people = [[], [], [0, 1], [0, 1], [2, 6], [3, 7], [], []].map((parents, id) => ({
    id,
    parents,
    tribe: id,
    died: id === 0 ? 10 : null,
  }))
  for (const [a, b] of [
    [2, 3],
    [0, 4],
    [4, 5],
    [2, 5],
    [4, 6],
  ])
    assert.ok(relatives(people, people[a], people[b]))
  assert.ok(!relatives(people, people[4], people[7]))
})
test('Visits require an observed hearth, use provisions and leave position unchanged on departure', () => {
  const w = island(),
    [, , target, c] = w.tribes
  w.time += 110 * DAY
  const p = w.people.find((p) => p.tribe === 3 && mature(w, p))
  const q = w.people.find((q) => q.tribe === 2 && mature(w, q) && q.sex !== p.sex)
  Object.assign(p, { x: c.x, z: c.z, hp: 100, energy: 100 })
  Object.assign(q, { x: target.x, z: target.z })
  meet(w, p, q)
  visit(w, c, [p])
  assert.equal(w.links.trips, 0)
  Object.assign(p, { x: q.x, z: q.z })
  meet(w, p, q)
  Object.assign(p, { x: c.x, z: c.z })
  const water = c.water
  c.contacts[2].at -= 366 * DAY
  visit(w, c, [p])
  assert.equal(w.links.trips, 0)
  c.contacts[2].at = w.time
  visit(w, c, [p])
  assert.equal(p.visit, 2)
  assert.equal(p.flask, 3)
  assert.equal(c.water, water - 3)
  assert.equal(p.x, c.x)
  assert.equal(energyBalance(w), 0)
  assert.equal(p.rations, 2)
  assert.equal(p.tribe, 3)
  assert.ok(pairCounts(w).away > 0)
})
test('A partial meal before midnight repays actual energy debt once', () => {
  const w = island()
  const a = w.animals.find((a) => a.kind === 7),
    deer = w.animals.find((a) => a.kind === 0)
  w.time = 23
  metabolicHour(w, a, null, [a])
  const meat = new Carcass(w, deer, 1, 'natural')
  const before = a.kcal
  feedPack(w, [a], meat)
  feedPack(w, [a], meat)
  assert.equal(a.kcal, before + fieldMeatKcal)
  assert.equal(balance(w, 'natural'), 0)
  w.time++
  metabolicHour(w, a, null, [a])
  assert.ok(a.kcal > before)
  assert.ok(Math.abs(residual(w)) < 1e-6)
})
test('Nursing debits a nearby provider and a distant pup draws on its own reserves', () => {
  const w = island()
  const [a, p] = w.animals.filter((a) => a.kind === 7)
  p.parents = [a.uid]
  p.born = w.time
  p.x = a.x
  p.z = a.z
  metabolicHour(w, a, null, [a, p])
  const before = a.kcal
  metabolicHour(w, p, a, [a, p])
  assert.ok(a.kcal < before)
  const pup = p.kcal
  p.x += 10
  w.time++
  metabolicHour(w, p, a, [a, p])
  assert.ok(p.kcal < pup)
  assert.ok(Math.abs(residual(w)) < 1e-6)
})
test('Matched controls keep founders and weather. Old saves omit connections', () => {
  const old = island(false),
    w = island(),
    rich = island('valley')
  assert.equal(old.links, undefined)
  assert.deepEqual(old.region.herds, w.region.herds)
  assert.deepEqual(
    rich.region.herds,
    w.region.herds.map((n) => 2 * n),
  )
  assert.equal(w.climate.seed, rich.climate.seed)
  const pig = rich.animals.find((a) => a.kind === 1)
  pig.born = rich.time - 8760
  assert.ok(edibleKg({ ...rich, links: { mode: 'growth' } }, pig) > edibleKg(rich, pig))
  assert.equal(island('packs').links.visits, false)
  assert.throws(() => create(1, 12, { connections: 'linked' }))
})
test('Replay and rehydration preserve the new behaviour and both energy accounts', () => {
  const w = island(),
    t = Timeline.fresh(w)
  const fresh = Timeline.restore(t.snapshot())
  assert.equal(fresh.origin.rules.connections, 'linked')
  for (let i = 0; i < 36; i++) tick(w)
  const copy = hydrate(JSON.parse(JSON.stringify(w)))
  for (let i = 0; i < 24; i++) {
    tick(w)
    tick(copy)
  }
  assert.deepEqual(w.links, copy.links)
  assert.equal(energyBalance(w), 0)
  assert.ok(Math.abs(residual(w)) < 1e-6)
  assert.deepEqual(w.packs, copy.packs)
})
test('Annual projection is reproducible and closed bands have zero cross births', () => {
  const a = project(72, 731, 0)
  assert.deepEqual(a, project(72, 731, 0))
  assert.ok(a.checkpoints.every(([n, k, b, x, v]) => x === 0 && v <= 144 && k <= n))
  assert.ok(project(72, 731, 1).checkpoints.at(-1)[3] > 0)
})
