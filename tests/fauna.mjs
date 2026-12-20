import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { animalSurface, fauna } from '../src/fauna.js'
import { troutGeometry } from '../src/brook.js'
import { shrubGeometry } from '../src/meadow.js'

function checkMesh(g) {
  const count = g.attributes.position.count
  assert.ok(count > 30)
  for (const a of Object.values(g.attributes)) {
    assert.equal(a.count, count)
    assert.ok(a.array.every(Number.isFinite))
  }
  if (g.index) assert.ok(g.index.array.every((i) => i < count))
}

test('All ten mammals have four articulated legs and finite faces', () => {
  for (let k = 0; k < 10; k++) {
    const g = animalSurface(k, false)
    checkMesh(g)
    const joints = g.attributes.joint
    const used = new Set(Array.from({ length: joints.count }, (_, i) => joints.getX(i)))
    for (const id of [1, -1, 2, -2, 3]) assert.ok(used.has(id))
    if ([0, 1, 4, 5, 9].includes(k)) {
      const adult = animalSurface(k, true)
      checkMesh(adult)
      if (k === 4) {
        // Both ibex shapes have horns, with different lengths.
        g.computeBoundingBox()
        adult.computeBoundingBox()
        assert.ok(adult.boundingBox.max.y > g.boundingBox.max.y)
      } else assert.ok(adult.index.count > g.index.count)
      adult.dispose()
    }
    g.dispose()
  }
})

test('Independent footing follows terrain, leaves simulation state alone and clears on rewind', () => {
  const scene = new Scene()
  const renders = fauna(scene, { value: null }, (x, z) => z * 0.31)
  const animal = Object.freeze({ kind: 0, uid: 401, angle: 0, sex: 0 })
  renders.begin()
  const draw = () => renders.draw(animal, 0, 0, 0, 1, 0, 1, 0.4, 1)
  assert.ok(draw())
  renders.finish()
  const m = scene.children[0]
  assert.equal(m.count, 1)
  assert.ok(m.visible && m.castShadow && m.customDepthMaterial)
  const { footing, slope } = m.geometry.attributes
  assert.ok(footing.getX(0) > 0 && footing.getW(0) < 0)
  assert.ok(Math.abs(slope.getY(0) - 0.31) < 0.0001)
  const first = m.instanceMatrix.array.slice(0, 16)
  renders.begin()
  renders.finish()
  assert.equal(m.visible, false)
  renders.begin()
  assert.ok(draw())
  renders.finish()
  assert.deepEqual(m.instanceMatrix.array.slice(0, 16), first)
  assert.ok(m.visible)
  renders.dispose()
  m.geometry.dispose()
  m.dispose()
})

test('Fish and folded leaves use repeatable geometry', () => {
  for (const factory of [troutGeometry, shrubGeometry]) {
    const a = factory(),
      b = factory()
    checkMesh(a)
    for (const key of ['position', 'normal', 'color'])
      assert.deepEqual(a.attributes[key].array, b.attributes[key].array)
    a.dispose()
    b.dispose()
  }
})
