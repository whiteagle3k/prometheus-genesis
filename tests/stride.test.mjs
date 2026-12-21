import test from 'node:test'
import assert from 'node:assert/strict'
import { CollisionField } from '../src/collisions.js'
import { settleStride } from '../src/motion.js'

test('Real-time gait survives fractional steps, irregular frames and the next hour', () => {
  const field = new CollisionField(() => true)
  const owner = { uid: 6 }
  let x = 0
  for (let i = 0; i < 240; i++) {
    const old = field.prior.get(owner)
    const dt = (i % 2 ? 1 / 120 : 1 / 40) / 3600
    x += dt * .22
    const box = field.solve([{ owner, x, z: 0, rx: .3, rz: .4, angle: 0 }], dt).get(owner)
    const frame = { facing: 0, walk: .22, travelled: i < 120 ? .6 + x : 0 }
    settleStride(box, old, frame, dt, 1)
    assert.ok(Math.abs(box.x - x) < 1e-10)
    assert.ok(Math.abs(frame.walk - .22) < 1e-8)
    if (i) assert.ok(Math.abs(frame.stridePhase - (6 + old.cycles * Math.PI * 2)) < .00001)
  }
})

test('Alternating detours do not whip a walker around or abruptly stop the gait', () => {
  let old = { x: 0, z: 0, walk: 1, cycles: .2, heading: 0 }
  for (let i = 0; i < 60; i++) {
    const next = { x: (i % 2) * .01, z: 0, side: 1, owner: { id: 2 } }
    settleStride(next, old, { facing: 0, walk: 1, travelled: 0 }, 1 / 180, 1)
    assert.ok(Math.abs(next.heading - old.heading) <= .101)
    assert.ok(Math.abs(next.walk - old.walk) < .17)
    old = next
  }
})
