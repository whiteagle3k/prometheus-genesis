import test from 'node:test'
import assert from 'node:assert/strict'
import { actorModel } from '../src/portrait.js'
import { pose } from '../src/motion.js'

function rig(t, sex = 1) {
  const p = { id: 29, name: 'Ruta', ancestry: 0, sex, born: -32000, energy: 85, action: 'home', posture: {} }
  const model = actorModel(p, 26)
  t.after(() => {
    model.dispose()
    model.mesh.material.dispose()
  })
  function draw(time, hour = 8, width = 1, step = 0) {
    const g = pose(p, hour, time, step, false)
    const r = model.animate(p, time, step, g, !g.handsFree, undefined, width).clone()
    return { g, r, l: model.otherHand.clone() }
  }
  return { p, draw, bones: model.mesh.skeleton.bones }
}

test('Both hands stay on the spear in a running hunt across different body widths', t => {
  for (const sex of [0, 1]) {
    const { p, draw } = rig(t, sex)
    Object.assign(p, { action: 'hunt', work: { action: 'hunt', at: 8 }, strideSpeed: 1 })
    for (const width of [.9, 1.14]) {
      for (let i = 0; i < 80; i++) {
        const phase = i / 5
        p.frame = { run: .8, stridePhase: phase }
        const { g, l, r } = draw(i / 30, 8, width, Math.sin(phase))
        const d = l.sub(r)
        const c = Math.cos(g.spear), s = Math.sin(g.spear)
        assert.ok(d.y * c + d.z * width * s > .08)
        assert.ok(Math.hypot(d.x * width, d.z * width * c - d.y * s) < .01)
      }
    }
  }
})

test('Pausing a pickup holds the pose, both palms support the wood, rewind discards the blend', t => {
  const { p, draw } = rig(t)
  const start = draw(1)
  Object.assign(p, { errand: { wood: 3 } })
  const pickup = draw(1.02)
  assert.ok(pickup.r.distanceTo(start.r) < .01)
  const midway = draw(1.13)
  assert.ok(draw(1.13).r.distanceTo(midway.r) < 1e-6)
  const lifted = draw(1.27)
  p.frame = { lower: 1 }
  const lowered = draw(1.37)
  assert.ok(lifted.r.y - lowered.r.y > .18)
  for (const { r, l } of [lifted, lowered]) {
    assert.ok(Math.abs(r.y - l.y) < .01)
    assert.ok(Math.abs(r.z - l.z) < .01)
    assert.ok(Math.abs(r.x - l.x - .508) < .01)
  }
  p.frame = p.errand = undefined
  assert.ok(draw(1, 7).r.distanceTo(start.r) < 1e-6)
})

test('The reaching hand bends at the wrist and decelerates before elbow lock', t => {
  const { p, draw, bones } = rig(t)
  Object.assign(p, { action: 'forage', work: { action: 'forage', at: 8 } })
  draw(0)
  const wrist = bones[9].quaternion.clone(), elbow = bones[8].quaternion.clone()
  let flex = 0
  for (let i = 1; i < 155; i++) {
    draw(i / 60)
    flex = Math.max(flex, wrist.angleTo(bones[9].quaternion))
    assert.ok(elbow.angleTo(bones[8].quaternion) < .15)
    elbow.copy(bones[8].quaternion)
  }
  assert.ok(flex > .1)
})
