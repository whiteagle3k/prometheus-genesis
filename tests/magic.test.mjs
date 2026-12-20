import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { Deposit, hydrate } from '../src/resources.js'
import { land, clearPath } from '../src/island.js'
import { randomSetup } from '../src/placement.js'
import { study } from '../src/magic.js'
import { forecast } from '../src/observation.js'

const options = {
  magic: true,
  climate: true,
  demography: true,
  specialize: true,
  innovation: true,
  audit: true,
  trace: true,
}
const plain = (x) => JSON.parse(JSON.stringify(x))

test('Historical worlds and legacy saves have no mineral rules or new random draws', () => {
  const a = create(6648),
    b = create(6648, 12, { magic: false })
  for (let i = 0; i < 48; i++) {
    tick(a)
    tick(b)
  }
  assert.equal(JSON.stringify(a), JSON.stringify(b))
  assert.ok(!a.magic && !a.deposits)
  const restored = Timeline.restore(Timeline.fresh(a).snapshot())
  restored.advance()
  assert.ok(!restored.current.magic && !restored.current.deposits)
  assert.throws(() => create(17, 12, { magic: 'false' }), /magic/)
})

test('Deposits use accessible land on Earth and preserve the common opening scene', () => {
  const setup = randomSetup(364)
  const w = create(364, 12, { ...options, setup })
  const control = create(364, 12, { ...options, setup, magic: false })
  assert.equal(w.seed, control.seed)
  assert.deepEqual(w.people, control.people)
  assert.deepEqual(w.animals, control.animals)
  assert.ok(w.deposits.length)
  for (const d of w.deposits) {
    assert.ok(land(d.x, d.z) && w.tribes.some((c) => clearPath(c, d)))
    assert.ok(d instanceof Deposit)
  }
})

test('A crystal requires the right stimulus, charge and finite rock', () => {
  const w = create(6648, 12, options)
  for (const d of w.deposits.slice(0, 3)) {
    const method = [2, 0, 1][d.kind]
    assert.equal(d.release(10, d.kind), false)
    assert.equal(d.charge, 500)
    assert.ok(d.release(10, method))
    assert.equal(d.available, 2399)
    assert.equal(d.charge, 140)
    assert.equal(d.release(10, method), false)
    d.absorb(true)
    assert.equal(d.charge, 145)
    d.absorb(false)
    assert.equal(d.charge, 169)
    d.take(2398)
    d.charge = 1000
    assert.ok(d.release(11, method))
    d.absorb(false)
    assert.equal(d.available, 0)
    assert.equal(d.charge, 0)
    assert.equal(d.release(12, method), false)
  }
})

test('Only a local trial consumes energy and grants the matching temporary effect', () => {
  const w = create(6648, 12, options)
  const p = w.people[4]
  p.methods = [0, 1, 2]
  p.energy = 80
  p.thirst = 20
  for (const d of w.deposits.slice(0, 3)) {
    Object.assign(p, { x: d.x, z: d.z })
    study(w, p, d, assert.fail)
    assert.equal(d.lastUser, p.id)
    assert.equal(d.pulse, w.time)
  }
  study(w, p, w.deposits[3], assert.fail)
  assert.equal(w.magic.trials, 3)
  assert.equal(p.energy, 59)
  assert.equal(p.thirst, 26)
  assert.deepEqual([p.ember, p.lit, p.warm], [16, 17, 20])
})

test('Independent discovery, learning and use survive rewind, reload and a forecast', () => {
  const t = Timeline.fresh(create(6648, 12, options))
  assert.ok(!t.current.people.some((p) => p.methods))
  for (let i = 0; i < 36; i++) t.advance()
  const early = plain(t.current)
  for (let i = 36; i < 168; i++) t.advance()
  const w = t.latest
  assert.ok(w.magic.pulses && w.magic.ignitions && w.magic.lessons && w.magic.burns)
  assert.equal(
    w.magic.pulses,
    w.deposits.reduce((n, d) => n + d.capacity - d.available, 0),
  )
  const before = JSON.stringify(w)
  forecast(w)
  assert.equal(JSON.stringify(w), before)
  const copy = Timeline.restore(plain(t.snapshot()))
  copy.seek(early.time)
  assert.ok(copy.rebuild(Infinity))
  assert.deepEqual(plain(copy.current), early)
  assert.ok(copy.current.deposits[0] instanceof Deposit)
  const next = hydrate(plain(w))
  tick(next)
  t.advance()
  assert.equal(JSON.stringify(next), JSON.stringify(t.latest))
})
