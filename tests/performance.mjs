import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { actorModel } from '../src/portrait.js'
import { pose } from '../src/motion.js'
import { expression } from '../src/expression.js'

const actor = Object.freeze({
  id: 29,
  name: 'Ruta',
  born: -32000,
  ancestry: 0,
  sex: 1,
  energy: 85,
  action: 'home',
})
const face = (changes, t = 1) => {
  const p = { ...actor, ...changes }
  return expression(p, t, pose(p, 8, t, 0, p.action === 'sleep'))
}
test('Eyes close during sleep, blink at individual intervals and respond to work and fear', () => {
  const alarm = face({ fear: 1 })
  const focus = face({ action: 'fish', work: { action: 'fish', at: 8 } })
  assert.ok(alarm.brow > focus.brow && alarm.lid < focus.lid)
  assert.ok(face({ energy: 10 }).lid > face({}).lid)
  assert.ok(face({ action: 'care' }).smile > focus.smile)
  const blinks = []
  for (let i = 0; i < 500; i++) {
    const t = i / 100
    assert.equal(face({ action: 'sleep' }, t).lid, 1)
    if (face({}, t).lid > 0.95) blinks.push(t)
  }
  assert.ok(blinks.length > 0 && blinks.length < 45)
  assert.ok(blinks.some((t) => face({ id: 6 }, t).lid < 0.5))
})
test('Stepping past the zero crossing does not start a work gesture', () => {
  const p = { ...actor, strideSpeed: 0.6, action: 'fish', work: { action: 'fish', at: 8 } }
  assert.equal(pose(p, 8, 1, 0, false).task, '')
})
test('Portrait deformations replay exactly and leave the neutral bind pose intact', () => {
  for (const [sex, age] of [
    [1, 28],
    [0, 48],
    [1, 8],
  ]) {
    const p = Object.freeze({ ...actor, sex })
    const model = actorModel(p, age, undefined, true)
    const pos = model.mesh.geometry.attributes.position
    const run = (t) => model.express(p, t, pose(p, 8, t, 0, false))
    run(1)
    const original = pos.array.slice()
    run(2.5)
    assert.ok(pos.array.every(Number.isFinite))
    assert.ok(pos.array.some((v, i) => Math.abs(v - original[i]) > 0.0001))
    run(1)
    assert.deepEqual(pos.array, original)
    model.dispose()
    model.mesh.material.dispose()
  }
})
test('Terrain changes foot contact without stretching the shin or displacing the upper body', () => {
  const model = actorModel(actor, 28)
  const point = (i) => model.mesh.skeleton.bones[i].getWorldPosition(new Vector3())
  const run = (h) => {
    model.animate(actor, 1, 0, pose(actor, 8, 1, 0, false), false, (x) => (x > 0 ? h : 0))
    return [point(6).y, point(5).distanceTo(point(6)), point(3).y, point(13).y]
  }
  const a = run(0),
    b = run(0.1)
  assert.ok(Math.abs(b[0] - a[0] - 0.1) < 1e-5)
  for (let i = 1; i < 4; i++) assert.ok(Math.abs(a[i] - b[i]) < 1e-5)
  model.dispose()
  model.mesh.material.dispose()
})
test('Both hands follow the spear through the strike and recovery', () => {
  const model = actorModel(actor, 28)
  const p = { ...actor, action: 'fish', work: { action: 'fish', at: 8 } }
  const d = new Vector3()
  let worst = 0
  for (let i = 0; i < 70; i++) {
    const t = i / 30,
      g = pose(p, 8, t, 0, false)
    const hand = model.animate(p, t, 0, g, true)
    d.subVectors(model.otherHand, hand)
    const along = d.y * Math.cos(g.spear) + d.z * Math.sin(g.spear)
    assert.ok(along > 0.06)
    worst = Math.max(worst, Math.hypot(d.x, d.z * Math.cos(g.spear) - d.y * Math.sin(g.spear)))
  }
  assert.ok(worst < 0.045, 'maximum off-axis distance ' + worst)
  model.dispose()
  model.mesh.material.dispose()
})
