import test from 'node:test'
import assert from 'node:assert/strict'
import { gait } from '../src/gait.js'
import { pose } from '../src/motion.js'

function sample(t, { run = 0, walk = 1, wood = 0, width = 1, ground } = {}) {
  const stridePhase = (t + .5) * Math.PI * 2
  const frame = Object.freeze({ stridePhase, stride: 1.32 + .66 * run, run })
  const p = Object.freeze({ id: 8, action: 'home', strideSpeed: walk, errand: { wood }, frame })
  const step = Math.sin(stridePhase) * walk
  const g = Object.freeze(pose(p, 8, t, step, false))
  return gait(p, g, step, false, wood, width, ground)
}

test('A supporting ankle stays over one ground point as the root travels', () => {
  for (const width of [.92, 1.15]) for (const run of [0, .5, 1]) for (const wood of [0, 3]) {
    const start = sample(0, { run, width, wood }).right
    for (const t of [-.11, -.04, .025, .1]) {
      const { right } = sample(t, { run, width, wood })
      assert.ok(Math.abs((right.z - start.z) * width + t * (1.32 + .66 * run)) < 1e-8)
      assert.equal(right.x, start.x)
      assert.ok(right.y >= 0)
    }
  }
})

test('Steps alternate continuously, including across the stride counter wrap', () => {
  for (const run of [0, 1]) for (const t of [-.01, 0, .2, .499, .5, .99]) {
    const { right } = sample(t, { run })
    const { left } = sample(t + 50.5, { run })
    for (const key of ['z', 'y', 'pitch']) assert.ok(Math.abs(right[key] - left[key]) < 1e-9)
    assert.equal(right.x, -left.x)
    assert.equal(right.yaw, -left.yaw)
  }
})

test('Running has a flight phase and a higher recovery, carrying limits rotation', () => {
  const walk = sample(.25), run = sample(.25, { run: 1 }), loaded = sample(.25, { wood: 3 })
  assert.ok(run.right.y > walk.right.y && run.left.y > walk.left.y)
  assert.ok(sample(0, { run: 1 }).left.y > sample(0).left.y * 2)
  assert.ok(loaded.drop > walk.drop && Math.abs(loaded.twist) < Math.abs(walk.twist))
  assert.ok(sample(0).sway > 0 && sample(.5).sway < 0)
})

test('Idle feet stay planted on uneven ground regardless of the previous stride phase', () => {
  const opts = { walk: 0, ground: (x, z) => .2 * z + (x > 0 ? .1 : 0) }
  const { right, left } = sample(0, opts)
  assert.ok(right.pitch < 0 && left.pitch < 0)
  assert.ok(Math.abs(right.y - left.y - .1) < 1e-8)
  assert.deepEqual(sample(.5, opts).right, right)
  assert.deepEqual(sample(.5, opts).left, left)
})
