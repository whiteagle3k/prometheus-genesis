import { dominant } from '../src/ancestry.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { layoutFor, zoneAt, coordinates, localPoint, terrainFor, altitude } from '../src/earth.js'
import { create, tick } from '../src/world.js'
import { gridFor, land, clearPath, passable, height, returnSteps, dist } from '../src/island.js'
import { suggest, randomSetup, issue } from '../src/placement.js'
import { defaultSetup, validateSetup } from '../src/scenarios.js'
import { Timeline } from '../src/timeline.js'
function area(lat, lon, km = 140) {
  const setup = { ...defaultSetup(), geo: 'earth', zone: zoneAt(lat), region: { lat, lon, km } }
  setup.sites = suggest(setup)
  return setup
}
test('Closed Earth windows project both ways including at the date line', () => {
  for (const r of [
    { lat: 60, lon: 179.95, km: 280 },
    { lat: -45, lon: -179.9, km: 70 },
    { lat: 0, lon: 33, km: 140 },
  ]) {
    for (const [x, z] of [
      [-130, 0],
      [0, 0],
      [90, 50],
      [120, -87],
    ]) {
      const p = coordinates(r, x, z)
      assert.ok(Math.abs(p.lon) <= 180)
      assert.deepEqual(localPoint(r, p.lat, p.lon), { x, z })
    }
  }
  assert.ok(altitude(27.98, 86.9) > 4000)
  assert.ok(altitude(0, -150) < 0)
  assert.equal(zoneAt(-7), 'tropics')
  assert.equal(zoneAt(-66), 'subarctic')
})
test('Land elevation is normalized once, even in high inland regions', () => {
  for (const [lat, lon] of [
    [-0.8, 36.3],
    [45.15, 28.5],
    [-3.1, -60],
    [62, 129.7],
    [26.1, 32.4],
    [28.3, -16.55],
  ]) {
    const setup = area(lat, lon)
    assert.equal(setup.sites.length, 6)
    const { mask, h } = terrainFor(layoutFor(setup))
    for (let i = 0; i < mask.length; i++) assert.ok(mask[i] === 1 ? h[i] > 0 : h[i] < 0)
    const w = create(99, 12, { setup })
    assert.ok(w.people.every((p) => land(p.x, p.z)))
    assert.ok(w.animals.every((a) => land(a.x, a.z)))
    assert.ok(w.groves.every((g) => land(g.x, g.z)))
    for (const c of w.tribes) assert.equal(dist(c, setup.sites[c.id]), 0)
    assert.ok(!passable(140, 12))
    assert.ok(!passable(-140, 12))
    for (let i = 0; i < 48; i++) tick(w)
  }
})
test('A sea window cannot launch, a dry island receives no free fish or river water', () => {
  const sea = area(0, -150)
  assert.equal(sea.sites.length, 0)
  assert.throws(() => create(1, 12, { setup: sea }))
  const dry = create(10, 12, { setup: area(28.3, -16.55) })
  assert.equal(dry.springs.length, 0)
  assert.equal(dry.fish.length, 0)
  for (let i = 0; i < 240; i++) tick(dry)
  assert.ok(dry.tribes.every((c) => c.ledger.water === 0))
})
test('Random starts repeat from seed and provide distinct populated river locations', () => {
  const locations = new Set(),
    sizes = new Set(),
    amounts = new Set()
  for (let i = 0; i < 40; i++) {
    const seed = (i * 2654435761) >>> 0
    const s = randomSetup(seed)
    assert.deepEqual(s, randomSetup(seed))
    const w = create(seed, 12, { setup: s })
    assert.ok(w.tribes.length >= 2 && w.tribes.length <= 6)
    assert.deepEqual(
      new Set(w.tribes.map(dominant)),
      new Set(w.tribes.length === 2 ? [0, 1] : [0, 1, 2]),
    )
    for (const c of w.tribes) {
      assert.ok(c.size >= 10 && c.size <= 15)
      assert.ok(clearPath(c, c.spring))
      assert.ok(returnSteps(c.spring, c) < 12)
      assert.ok(w.springs.some((r) => dist(r, c.spring) === 0))
    }
    sizes.add(w.people.length)
    locations.add(layoutFor(s))
    amounts.add(s.supply)
  }
  assert.ok(sizes.size > 10 && locations.size > 30 && amounts.size === 3)
})
test('Custom sites persist through replay, interleaved previews and a change of map', () => {
  const setup = area(45.15, 28.5)
  setup.sites[0] = { x: -20, z: 12 }
  const key = layoutFor(setup)
  assert.equal(issue(key, setup.sites, 0, setup.sites[0]), '')
  const history = Timeline.fresh(create(13, 12, { setup }))
  const initial = JSON.stringify(history.current)
  for (let i = 0; i < 48; i++) history.advance()
  const restored = Timeline.restore(history.snapshot())
  const h = height(0, 0)
  for (let i = 0; i < 10; i++) gridFor(layoutFor(randomSetup(i + 10)))
  assert.equal(height(0, 0), h)
  create(8)
  restored.seek(8)
  restored.rebuild(Infinity)
  assert.equal(JSON.stringify(restored.current), initial)
  assert.ok(land(-20, 12))
  assert.equal(restored.current.tribes[0].x, -20)
  assert.throws(() => validateSetup({ ...setup, zone: 'subarctic' }))
  assert.throws(() => validateSetup({ ...setup, region: { ...setup.region, km: 0 } }))
  setup.sites[0] = setup.sites[1]
  assert.throws(() => validateSetup(setup))
  setup.sites[0] = { x: 0, z: 1000 }
  assert.throws(() => validateSetup(setup))
})
