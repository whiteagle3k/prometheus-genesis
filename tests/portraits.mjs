// Needs the rendering dependency. Run with node --test tests/portraits.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import { actorModel, proportions } from '../src/portrait.js'
import { appearance } from '../src/appearance.js'
import { pose } from '../src/motion.js'

const ref = Object.freeze({
  id: 29,
  name: 'Ruta',
  born: -32000,
  sex: 1,
  ancestry: 0,
  action: 'hunt',
  work: { at: 8, action: 'hunt' },
})
const neanderthal = { ...ref, ancestry: 1 }
const denisovan = { ...ref, denisovan: 1 }

test('Shape blends leave pigment, hair, clothing and personal identity alone', () => {
  const a = proportions(ref, 28),
    b = proportions(neanderthal, 28),
    c = proportions(denisovan, 28)
  const blend = proportions({ ...ref, ancestry: 0.5 }, 28)
  assert.ok(a.brow < b.brow && b.midface > a.midface && b.lowerRibs > a.lowerRibs)
  assert.ok(a.jaw < c.jaw)
  assert.ok(Math.abs((a.midface + b.midface) / 2 - blend.midface) < 1e-8)
  for (const p of [neanderthal, denisovan]) assert.deepEqual(appearance(ref, 28), appearance(p, 28))
})

test('All templates have complete skinning, finite shape and a working spear hand', () => {
  for (const [p, age] of [
    [ref, 28],
    [neanderthal, 28],
    [{ ...denisovan, sex: 0 }, 52],
    [ref, 8],
  ]) {
    const actor = actorModel(p, age)
    const { mesh } = actor
    const { position, normal, color, skinWeight, skinIndex } = mesh.geometry.attributes
    for (const attr of [position, normal, color, skinWeight, skinIndex]) {
      assert.equal(attr.count, position.count)
      assert.ok(attr.array.every(Number.isFinite))
    }
    assert.ok(mesh.geometry.index.array.every((i) => i < position.count))
    assert.ok(skinIndex.array.every((i) => i < mesh.skeleton.bones.length))
    for (let i = 0; i < position.count; i++) {
      const sum = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i)
      assert.ok(Math.abs(sum - 1) < 0.00001)
    }
    const grip = (t) => actor.animate(p, t, 0, pose(p, 8, t, 0, false), true).clone()
    assert.ok(grip(0.1).distanceTo(grip(0.9)) > 0.001)
    actor.dispose()
    mesh.material.dispose()
  }
})
