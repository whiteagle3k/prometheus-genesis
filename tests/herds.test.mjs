import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { hydrate } from '../src/resources.js'
import { clearPath, dist, land } from '../src/island.js'
import { quarry, migrate } from '../src/foodWeb.js'
import {
  regroup,
  alarm,
  ageBin,
  vulnerability,
  rememberPasture,
  terrain,
  terrainRisk,
  migrationSeason,
  followBand,
} from '../src/herds.js'

const island = (connections = 'herds') =>
  create(731, 12, {
    connections,
    cycle: 'full',
    adaptation: 'regional',
    demography: true,
    climate: true,
    specialize: true,
    innovation: true,
  })
const index = (w) => new Map(w.animals.map((a) => [a.uid, a]))

test('No change in resources or founding cohorts, explicit legacy replay', () => {
  const w = island(),
    old = island('spatial')
  assert.deepEqual(w.animals, old.animals)
  assert.deepEqual(w.groves, old.groves)
  tick(old)
  assert.equal(old.herds, undefined)
  assert.ok(old.animals.every((a) => a.herd === undefined))
  const timeline = Timeline.fresh(w)
  timeline.advance()
  assert.equal(Timeline.restore(timeline.snapshot()).origin.rules.connections, 'herds')
  assert.notEqual(Timeline.restore(timeline.snapshot(), 42).current.herds.seed, w.herds.seed)
})

test('Bands use reachable neighbours, dependent young and hungry stragglers', () => {
  const w = island(),
    ids = index(w)
  const [a, b] = w.animals
  a.born = w.time - 24
  a.parents = [b.uid]
  regroup(w, ids)
  assert.equal(a.herd, b.herd)
  const leader = ids.get(b.herd)
  assert.ok(leader.members.includes(a.uid))
  const member = w.animals.find(
    (u) => u.kind === 0 && !u.dependent(w.time) && u.herd !== u.uid && dist(u, ids.get(u.herd)) > 5,
  )
  const l = ids.get(member.herd),
    gap = dist(member, l)
  assert.ok(clearPath(l, member))
  assert.ok(followBand(w, member, ids))
  assert.ok(dist(member, l) < gap)
  member.condition = 0.4
  assert.ok(!followBand(w, member, ids))
  w.links.mode = 'solo'
  regroup(w, ids)
  assert.ok(
    w.animals.filter((u) => u.kind < 2 && !u.dependent(w.time)).every((u) => u.herd === u.uid),
  )
})

test('A nearby adult can warn a calf once per window. A distant one cannot', () => {
  const w = island(),
    [calf, adult] = w.animals,
    ids = index(w)
  calf.born = w.time - 10
  adult.x = calf.x
  adult.z = calf.z
  adult.herd = calf.herd = adult.uid
  adult.members = [adult.uid, calf.uid]
  const hunter = { x: calf.x + 2, z: calf.z }
  const x = adult.x
  adult.x += 30
  assert.equal(alarm(w, calf, hunter, ids), false)
  adult.x = x
  w.herds.seed = 2000
  for (let i = 0; i < 100 && !w.herds.shared; i++) {
    alarm(w, calf, hunter, ids)
    if (!w.herds.shared) w.time += 12
  }
  assert.equal(w.herds.shared, 1)
  assert.equal(w.herds.warned, 1)
  assert.equal(calf.evade, adult.evade)
  assert.ok(clearPath(calf, calf.dest))
  assert.ok(dist(calf.dest, hunter) > dist(calf, hunter))
  const checks = w.herds.checks
  assert.equal(alarm(w, calf, hunter, ids), false)
  assert.equal(w.herds.checks, checks)
})

test('Age and condition affect ranking. Neutral control removes both effects', () => {
  const w = island(),
    [a, b] = w.animals
  w.animals = [a, b]
  b.x = a.x
  b.z = a.z
  const hunter = { x: a.x + 2, z: a.z }
  b.born = w.time - 8760
  a.born = b.born + 1
  assert.equal(ageBin(w, a), 0)
  assert.equal(ageBin(w, b), 1)
  assert.equal(quarry(w, hunter, 1), a)
  const prime = vulnerability(w, b)
  b.condition = 0.2
  assert.ok(vulnerability(w, b) > prime)
  b.condition = 1
  b.born = w.time - 12 * 8760
  assert.equal(ageBin(w, b), 2)
  assert.ok(vulnerability(w, b) > prime)
  w.links.mode = 'neutral'
  assert.equal(vulnerability(w, b), vulnerability(w, a))
})

test('Refuge and bottleneck are physical classifications with nonzero risk', () => {
  const w = island(),
    sites = new Set()
  for (let x = -100; x < 100; x += 4)
    for (let z = -70; z < 70; z += 4) if (land(x, z)) sites.add(terrain(w, { x, z }))
  assert.equal(sites.size, 3)
  assert.ok(
    terrainRisk[0] > 0 && terrainRisk[0] < terrainRisk[1] && terrainRisk[1] < terrainRisk[2],
  )
  w.links.mode = 'openLand'
  assert.ok(w.animals.every((a) => terrain(w, a) === 1))
})

test('Spring production shifts departure. Memory stores a visited location and confers no food', () => {
  const w = island(),
    a = w.animals.find((b) => b.range),
    ids = index(w)
  const spring = (rate) => {
    a.seasonYear = null
    for (let d = 1; d < 90; d++) {
      w.time = d * 24
      if (migrationSeason(w, a, d, () => [{ x: a.x, z: a.z, flushRate: rate }], ids) === 'summer')
        return d
    }
  }
  assert.ok(spring(0.4) < spring(0.15))
  const g = { ...a.range.winter, browse: 5 }
  rememberPasture(w, a, g, 5)
  const x = g.x
  g.x += 50
  assert.equal(a.pastures.winter.x, x)
  a.rangeName = 'summer'
  w.time = 246 * 24
  const before = w.foodWeb.grazed
  assert.ok(migrate(w, a, () => [], ids))
  assert.equal(w.herds.returns, 1)
  for (let i = 0; i < 200 && a.migrating; i++) {
    w.time++
    migrate(w, a, () => [], ids)
  }
  assert.equal(w.herds.revisits, 1)
  assert.equal(w.foodWeb.grazed, before)
  assert.equal(a.home.x, x)
  const fixed = island('fixedRange'),
    resident = fixed.animals.find((b) => b.range)
  rememberPasture(fixed, resident, resident.range.winter, 7)
  assert.equal(resident.pastures, undefined)
})

test('Weekly regroup and local spring growth survive a JSON checkpoint', () => {
  const w = island()
  for (let i = 0; i < 125; i++) tick(w)
  const copy = hydrate(JSON.parse(JSON.stringify(w)))
  for (let i = 0; i < 70; i++) {
    tick(w)
    tick(copy)
  }
  assert.ok(w.herds.groups[0].groups > 0)
  assert.deepEqual(w.herds, copy.herds)
  assert.deepEqual(w.packs, copy.packs)
  assert.equal(JSON.stringify(w.animals), JSON.stringify(copy.animals))
})
