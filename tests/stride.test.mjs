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

test('Standing work and breathing stay smooth even after hours of playback', async () => {
  const { expression } = await import('../src/expression.js')
  const { pose } = await import('../src/motion.js')
  for (const action of ['fish', 'forage', 'wood', 'butcher', 'care']) {
    const p = {id: 54, action, work: {at: 8, action}}
    for (const start of [0, 90, 14400]) {
      let last
      for (let i = 0; i < 180; i++) {
        const t = start + i / 60
        const current = expression(p, t, pose(p, 8, t, 0, false))
        if (last) {
          assert.ok(Math.abs(current.nod - last.nod) < .008)
          assert.ok(Math.abs(current.breath - last.breath) < .32)
        }
        last = current
      }
    }
  }
})

test('Work waits for a free position, blends into the stance and resets on rewind', async () => {
  const { pose } = await import('../src/motion.js')
  const p = {id:6, action:'butcher', work:{at:10,action:'butcher'}, frame:{atSite:false}, posture:{}}
  const walk = pose(p,10,1,0,false)
  assert.equal(walk.task,'')
  p.frame.atSite = true
  const turn = pose(p,10,1.05,0,false)
  assert.equal(turn.task,'butcher')
  assert.equal(turn.bend,walk.bend)
  const work = pose(p,10,1.4,0,false)
  assert.ok(work.bend>.4)
  assert.equal(pose(p,10,1.4,0,false).right,work.right)
  assert.ok(pose(p,8,1,0,false).reset)
})
