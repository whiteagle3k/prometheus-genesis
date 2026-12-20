import test from 'node:test'
import assert from 'node:assert/strict'
import { accessWorld } from '../experiments/access-world.mjs'
import { tick } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { hydrate, Carcass } from '../src/resources.js'
import { clearPath, dist, land } from '../src/island.js'
import { huntingParties, takeMeat, balance, closeKin } from '../src/wolves.js'
import { residual } from '../src/reserves.js'
import {
  updateRange,
  patrolRadius,
  observeSearch,
  dietWeight,
  hareReach,
  packDay,
  returnScout,
  huntingKey,
  survey,
  recruitment,
  startDispersal,
  relocate,
} from '../src/dynamics.js'
const island = (mode = 'wildlands') => accessWorld(mode, 731).w
const ids = (w) => new Map(w.animals.map((a) => [a.uid, a]))
const pack = (w) => w.animals.filter((a) => a.kind === 7)

test('Only new worlds opt into dynamic rules. Branches keep their own seeded stream', () => {
  const w = island(),
    old = island('herds')
  assert.equal(old.dynamics, undefined)
  assert.deepEqual(old.animals, w.animals)
  assert.deepEqual(old.groves, w.groves)
  const snap = Timeline.fresh(w).snapshot()
  assert.equal(Timeline.restore(snap).origin.rules.connections, 'wildlands')
  assert.notEqual(Timeline.restore(snap, 65).current.dynamics.seed, w.dynamics.seed)
})
test('Sparse encounter history expands the next patrol without extending visibility', () => {
  const w = island(),
    a = pack(w)[0],
    r = w.ranges.packs[a.pack]
  const original = patrolRadius(w, r, true)
  for (let i = 0; i < 30; i++) {
    for (let j = 0; j < 20; j++) observeSearch(w, a, null)
    updateRange(r)
  }
  assert.ok(patrolRadius(w, r, true) > original && r.area <= 310)
  for (let i = 0; i < 30; i++) {
    for (let j = 0; j < 20; j++) observeSearch(w, a, { kind: 0 })
    updateRange(r)
  }
  assert.ok(r.area >= 116 && patrolRadius(w, r, true) < original)
  assert.ok(patrolRadius(w, r, false) < patrolRadius(w, r, true))
  w.links.mode = 'fixedTerritory'
  observeSearch(w, a, { kind: 1 })
  assert.equal(r.searches, 0)
})
test('A scout has a separate party and returns by walking before sharing a hunt', () => {
  const w = island(),
    wolves = pack(w),
    a = wolves[0],
    local = wolves.filter((b) => b.pack === a.pack && b !== a)
  const start = { x: a.x, z: a.z }
  a.scoutUntil = w.time + 5
  a.scoutSite = {}
  const parties = huntingParties(w, ids(w))
  assert.deepEqual(parties.get(a.uid).group, [a])
  assert.ok(!parties.get(local[0].uid).group.includes(a))
  assert.notEqual(huntingKey(a), a.pack)
  assert.ok(!returnScout(w, a, 1))
  w.time += 5
  const target = w.groves.find((g) => dist(a, g) > 6 && dist(a, g) < 12 && clearPath(a, g))
  for (const b of local) {
    b.x = target.x
    b.z = target.z
  }
  assert.ok(returnScout(w, a, 1))
  assert.ok(dist(a, start) < 1.26 && a.scoutUntil)
  for (let i = 0; i < 15 && a.scoutUntil; i++) returnScout(w, a, 1)
  assert.equal(a.scoutUntil, undefined)
  assert.equal(w.dynamics.events.rejoined, 1)
  assert.equal(huntingKey(a), a.pack)
})
test('Only a broken family in contact can join an existing breeding pair', () => {
  const w = island(),
    [a, b, , , c, d] = pack(w)
  const survivors = [a, b, c, d]
  const byId = new Map(survivors.map((p) => [p.uid, p]))
  c.partner = d.uid
  d.partner = c.uid
  assert.ok(!closeKin(c, d))
  const r = w.ranges.packs[a.pack]
  r.hadPair = true
  Object.assign(b, { x: a.x, z: a.z })
  c.x = a.x + 20
  packDay(w, survivors, byId)
  w.time += 24 * 8
  d.x = a.x + 20
  packDay(w, survivors, byId)
  assert.notEqual(a.pack, c.pack)
  c.x = a.x
  c.z = a.z
  packDay(w, survivors, byId)
  assert.equal(a.pack, c.pack)
  assert.equal(b.pack, c.pack)
  assert.equal(c.partner, d.uid)
  assert.equal(w.dynamics.events.mergers, 1)
})
test('Seasonal preferences leave a finite and balanced record of actual biomass', () => {
  const w = island()
  const a = w.animals.find((b) => b.kind === 1)
  const c = new Carcass(w, a, 3, 'natural')
  w.carcasses.push(c)
  w.time = 61 * 24
  assert.ok(dietWeight(w, 1) > 1)
  assert.ok(hareReach(w, { condition: 0.2 }) > hareReach(w, { condition: 1 }))
  takeMeat(w, c, 1, 'wolf')
  w.time = 214 * 24
  assert.ok(dietWeight(w, 1) < 1)
  takeMeat(w, c, 5, 'wolf')
  assert.equal(w.wolfDiet[0][1], 1)
  assert.equal(w.wolfDiet[1][1], 2)
  assert.equal(balance(w, 'natural'), 0)
  w.links.mode = 'fixedDiet'
  assert.equal(dietWeight(w, 1), 1)
  assert.equal(hareReach(w, { condition: 0 }), 2.5)
})
test('An absent patch needs sustained return and then a birth for local recruitment', () => {
  const w = island(),
    a = w.animals[0]
  const visit = (day, present) => {
    w.time = day * 24
    w.animals = present ? [a] : []
    survey(w)
  }
  visit(0, true)
  visit(31, false)
  visit(61, false)
  assert.deepEqual(w.dynamics.events.vacant, [1, 0])
  visit(92, true)
  recruitment(w, a)
  assert.equal(w.dynamics.events.recruited[0], 0)
  visit(122, true)
  assert.equal(w.dynamics.events.returned[0], 1)
  recruitment(w, a)
  recruitment(w, a)
  assert.equal(w.dynamics.events.recruited[0], 1)
})
test('A young disperser must reach food and cannot inherit an old migration route there', () => {
  const w = island()
  const a = w.animals.find((b) => b.kind === 0 && b.range && !b.sex)
  a.parents = [1000]
  a.born = w.time - 2 * 8760
  w.dynamics.seed = 1
  startDispersal(w, a)
  assert.ok(a.transfer)
  w.animals = [a]
  const initial = { ...a.home }
  const g = w.groves.find(
    (b) => dist(a, b) > 13 && dist(a, b) < 20 && land(b.x, b.z) && clearPath(a, b),
  )
  a.transfer.goal = { x: g.x, z: g.z }
  assert.ok(relocate(w, a, () => [g]))
  assert.deepEqual(a.home, initial)
  for (let i = 0; i < 100 && a.transfer; i++) {
    w.time++
    relocate(w, a, () => [g])
  }
  assert.equal(w.dynamics.events.relocated[0], 1)
  assert.ok(dist(a.home, g) < 1.5)
  assert.equal(a.range, undefined)
  const other = island('siteFaithful')
  startDispersal(other, a)
  assert.equal(other.dynamics.events.departed[0], 0)
})
test('Save and resume reproduce surveys, patrols, diet and pursuit outcomes', () => {
  const w = island()
  for (let i = 0; i < 120; i++) tick(w)
  const copy = hydrate(JSON.parse(JSON.stringify(w)))
  for (let i = 0; i < 95; i++) {
    tick(w)
    tick(copy)
  }
  for (const k of ['dynamics', 'wolfDiet', 'packs', 'ranges']) assert.deepEqual(w[k], copy[k])
  assert.equal(JSON.stringify(w.animals), JSON.stringify(copy.animals))
  assert.ok(Math.abs(residual(copy)) < 0.1)
})
