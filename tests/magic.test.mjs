import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { Deposit, hydrate } from '../src/resources.js'
import { land, clearPath } from '../src/island.js'
import { randomSetup } from '../src/placement.js'
import { affinity, receptive, threshold } from '../src/affinity.js'
import { yearHours } from '../src/species.js'
import { study, teachMineral, controlChance, proposeStudy, specialistUses } from '../src/magic.js'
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
  w.magic.inheritance.alleles[p.id].fill(100)
  w.magic.seed = 0
  p.crystalUses = Array(3).fill(specialistUses)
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
  for (let i = 36; i < 1680; i++) t.advance()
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

test('The same lesson can produce a practitioner and a theory-only pupil', () => {
  const w = create(6648, 12, options)
  const [teacher, pupil, peer] = w.people.slice(2, 5)
  const d = w.deposits[0]
  teacher.methods = [0]
  teacher.crystalUses = [specialistUses, 0, 0]
  const { alleles } = w.magic.inheritance
  alleles[teacher.id].fill(90)
  alleles[pupil.id] = [threshold - 1, threshold, 90, 90, 10, 10]
  alleles[peer.id].fill(threshold)
  assert.equal(affinity(w, pupil, 0), 54.5)
  assert.equal(receptive(w, pupil, 0), false)
  assert.equal(receptive(w, pupil, 1), true)
  for (const student of [pupil, peer]) {
    Object.assign(student, { x: d.x, z: d.z, thirst: 0, hunger: 0, energy: 90 })
    for (let i = 0; i < 1000 && !student.methods; i++)
      teachMineral(w, student, teacher, () => {})
    assert.deepEqual(student.methods, [0])
    assert.equal(student.crystalMentors[0], teacher.id)
    assert.equal(student.crystalUses, undefined)
  }
  assert.equal(controlChance(w, pupil, 0), 0)
  for (let i = 0; i < 10; i++) study(w, pupil, d, assert.fail)
  assert.equal(pupil.ember, undefined)
  assert.equal(w.magic.pulses, 0)
  assert.equal(d.charge, 500)
  assert.equal(d.available, d.capacity)
  const before = controlChance(w, peer, 0)
  w.magic.seed = 0
  study(w, peer, d, assert.fail)
  assert.ok(peer.ember > w.time && controlChance(w, peer, 0) > before)
  assert.equal(w.magic.pulses, 1)
  assert.equal(w.magic.lessons, 2)
  assert.deepEqual(peer.crystalUses, [1, 0, 0])
})

test('Infants cannot teach, study or learn, and theory alone cannot spread', () => {
  const w = create(6648, 12, options)
  const [a, b] = w.people.slice(2, 4)
  a.methods = [1]
  const lessons = () => {
    for (let i = 0; i < 500; i++) teachMineral(w, b, a, assert.fail)
  }
  lessons()
  a.crystalUses = [0, 10, 0]
  a.born = w.time - 5 * 24
  lessons()
  a.born = w.time - 20 * yearHours(w)
  b.born = w.time - 5 * 24
  lessons()
  const d = w.deposits[0]
  Object.assign(b, { x: d.x, z: d.z })
  study(w, b, d, assert.fail)
  assert.equal(w.magic.trials, 0)
  assert.equal(w.magic.lessons, 0)
})

test('A newborn inherits one allele per parent per effect, without methods or mastery', () => {
  for (const mutation of [0, 1]) {
    const w = create(6648, 12, { ...options, mutation, extended: false })
    const mother = w.people[3], father = w.people[2]
    mother.methods = father.methods = [0, 1, 2]
    mother.crystalUses = father.crystalUses = [9, 9, 9]
    const g = w.magic.inheritance
    g.alleles[mother.id] = [100, 100, 0, 0, 30, 30]
    g.alleles[father.id] = [20, 20, 90, 90, 80, 80]
    mother.mate = father.id
    mother.due = w.time + 1
    tick(w)
    const child = w.people.at(-1)
    assert.deepEqual(child.parents, [mother.id, father.id])
    assert.equal(child.methods, undefined)
    assert.equal(child.crystalUses, undefined)
    assert.equal(g.mutations.length, 6 * mutation)
    const expected = [100, 20, 0, 90, 30, 80]
    for (const m of g.mutations) {
      assert.equal(m.id, child.id)
      assert.equal(m.before, expected[m.copy])
      assert.ok(m.value >= 0 && m.value <= 100 && m.value !== m.before)
      expected[m.copy] = m.value
    }
    assert.deepEqual(g.alleles[child.id], expected)
  }
})

test('Pre-existing family pedigrees, branches and older magic saves retain inherited traits', () => {
  const w = create(973, 15, { magic: true, founders: 'families', mutation: 0 })
  const g = w.magic.inheritance
  for (const p of w.people.filter(p => p.parents.length)) {
    for (const [i, v] of g.alleles[p.id].entries()) {
      const parent = g.alleles[p.parents[i % 2]]
      assert.ok(parent.slice(i - i % 2, i - i % 2 + 2).includes(v))
    }
  }
  const save = plain(Timeline.fresh(w).snapshot())
  assert.deepEqual(Timeline.restore(save, 14).current.magic.inheritance.alleles, g.alleles)
  delete save.magic.inheritance
  save.replay.version = 7
  save.replay.gameId = 'legacy-challenge'
  save.people[5].methods = [1]
  const migrated = Timeline.restore(save)
  assert.equal(migrated.start, save.time)
  assert.equal(migrated.origin.gameId, save.replay.gameId)
  assert.deepEqual(migrated.current.people[5].methods, [1])
  assert.deepEqual(migrated.current.magic.inheritance, Timeline.restore(save).current.magic.inheritance)
  migrated.advance()
  assert.equal(migrated.latest.time, save.time + 1)
})

test('A practiced heat user waits for a winter evening and skips unresponsive rock', () => {
  const w = create(6648, 12, options)
  const p = w.people[4], d = w.deposits[2]
  w.deposits = [d]
  Object.assign(p, { methods: [2], action: 'study', mineral: d.uid, x: d.x, z: d.z, energy: 86, hunger: 0, thirst: 0 })
  const choices = []
  w.magic.inheritance.alleles[p.id].fill(90)
  w.time = 12
  proposeStudy(w, p, w.tribes[p.tribe], choices, true)
  assert.equal(choices.length, 0)
  w.time = 19
  proposeStudy(w, p, w.tribes[p.tribe], choices, true)
  assert.equal(choices.pop()[0], 'study')
  w.magic.inheritance.alleles[p.id].fill(20)
  proposeStudy(w, p, w.tribes[p.tribe], choices, true)
  assert.equal(choices.length, 0)
})
