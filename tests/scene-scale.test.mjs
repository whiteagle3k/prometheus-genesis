import test from 'node:test'
import assert from 'node:assert/strict'
import { displayDistance } from '../src/observation.js'
import { physique } from '../src/appearance.js'
import { Scene, Box3 } from 'three'
import { watchWorld } from '../src/annualPersistence.js'
import { island } from '../src/terrain.js'
import { metre, mapRuler, sceneMetre } from '../src/sceneScale.js'
import { bodyBox, CollisionField, populate } from '../src/collisions.js'
import { shelterCount, storeSite } from '../src/staging.js'

test('Regional scale follows the projection and is unavailable without calibration', () => {
  assert.equal(mapRuler(undefined, 300, 36, 800), null)
  for (const distance of [48, 113, 320, 570]) {
    const { km, pixels } = mapRuler(.25, distance, 36, 800)
    const expected = 800 * km / (.25 * 2 * distance * Math.tan(Math.PI / 10))
    assert.ok(Math.abs(pixels - expected) <= .5)
    assert.ok(pixels >= 46 && pixels <= 116)
  }
})

test('Watch maintains local proportions from the forest to the first shelter', () => {
  const w = watchWorld(78)
  const metre = sceneMetre(w)
  const c = w.tribes[0]
  const { woods, huts, layout } = island(new Scene(), w.sites, false, metre)
  const trees = []
  woods.collect(trees,c.x,c.z,100*metre,100*metre)
  assert.ok(trees.length > 0 && trees.every(t => t.owner.h <= 16 * metre && t.owner.h > 2 * metre))
  assert.ok(trees.every(t => Math.hypot(t.x-c.x,t.z-c.z) >= 16*metre))
  const field = new CollisionField(undefined, metre)
  populate(field, w, layout, new Set())
  const group = huts[w.sites.findIndex(s => s.x === c.x && s.z === c.z)]
  group.populate(c.size)
  const plan = layout(c).slice(0, shelterCount(c.size))
  assert.equal(group.children.length, plan.length + 1)
  for (const [i, hut] of plan.entries()) {
    const mesh = new Box3().setFromObject(group.children[i + 1])
    const box = field.objects.entries.find(b => b.owner === hut)
    assert.ok(box && mesh.min.x < box.x && mesh.max.x > box.x)
    assert.ok(mesh.min.z < box.z && mesh.max.z > box.z)
    // The solid wall sits inside the hide skirt and perimeter stones.
    for (const [axis, radius] of [['x', box.rx], ['z', box.rz]]) {
      const extent = (mesh.max[axis] - mesh.min[axis]) / 2
      assert.ok(radius <= extent && extent <= (1.62 * 1.17 + .26) * metre)
      assert.ok(radius >= 1.6 * metre)
    }
  }
  const rack = storeSite(c, metre)
  assert.ok(!field.open({ ...rack, rx: .01 * metre, rz: .01 * metre }))
  for (const side of [-1, 1]) {
    const pole = { x: c.x + side * 2.7 * metre, z: c.z - .8 * metre }
    assert.ok(!field.open({ ...pole, rx: .01 * metre, rz: .01 * metre }))
  }
})

test('Two adult wolves can pass one another without displacing either route', () => {
  const field = new CollisionField(() => true)
  const pair = [-1, 1].map(side => ({
    side, type:'animal', kind:7, body:1, born:0, maturity:1, profile:{ scale:1 },
  }))
  for (let frame = 0; frame <= 90; frame++) {
    const x = frame / 15 - 3
    const boxes = pair.map(p => bodyBox({time:10}, p,
      [p.side * x, p.side * .4 * metre, 1, {run:1, facing:-p.side * Math.PI / 2}]))
    for (const b of field.solve(boxes, frame ? 1/90 : -1).values()) {
      assert.ok(!b.blocked && Math.abs(b.x - b.owner.side * x) < 1e-8)
      assert.equal(b.z, b.owner.side * .4 * metre)
    }
  }
})

test('Stature, camp geometry and grid distances share one metre in Watch and Earth', () => {
  const watch = watchWorld(78)
  const unit = sceneMetre(watch)
  assert.equal(displayDistance(watch, 12 * unit), '12 m')
  assert.equal(displayDistance(watch, 1560 * unit), '1.56 km')
  assert.ok(Math.abs(1000 * watch.region.km * unit - 1) < 1e-10)
  const person = watch.people[0]
  const height = physique(person, 27).scale * 1.8 * unit
  assert.ok(Math.abs(height * watch.region.km * 100000 - person.body.height) < 1e-8)
  for (const km of [70, 140, 280]) {
    const earth = sceneMetre({ setup: { geo: 'earth', region: { km } }, region: watch.region })
    assert.equal(280 / earth, 1000 * km)
    const rack = storeSite({ x: 0, z: 0 }, earth)
    assert.ok(Math.abs(rack.z / earth - 3.45 * 1.55) < 1e-8)
  }
  assert.equal(sceneMetre({}), 1 / 220)
  assert.equal(sceneMetre(watch), unit)
})
