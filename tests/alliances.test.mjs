import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { meet } from '../src/networks.js'
import { bringReport, raidMemory } from '../src/exchange.js'
import { huntingGround, partners } from '../src/alliances.js'
import { energyBalance, spoil } from '../src/nutrition.js'
import { settlements, reunite } from '../src/settlements.js'
import { returnSteps } from '../src/island.js'
import { DAY, yearHours } from '../src/species.js'

const options = { nutrition: true, cooperation: true, exchange: true, alliances: true }
const noop = () => {}
function camps() {
  const w = create(6648, 12, options)
  const a = w.tribes[1]
  const b = w.tribes.find((c) => c !== a && returnSteps(c, a) <= 35)
  const at = (p, c) =>
    Object.assign(p, {
      x: c.x,
      z: c.z,
      born: w.time - 24 * yearHours(w),
      raiding: false,
      load: 0,
      returning: false,
      trek: null,
      energy: 80,
      hp: 90,
    })
  const p = at(w.people[15], b)
  const q = at(w.people[12 * b.id + 2], b)
  meet(w, p, q)
  assert.ok(!partners(w, a.id, b.id))
  w.time += DAY
  meet(w, p, q)
  assert.ok(partners(w, a.id, b.id))
  return { w, a, b, p, q, at }
}
test('An invitation and hunting report only reach home on return. A raid breaks the agreement', () => {
  const { w, a, b, p, q, at } = camps()
  b.game = { x: a.x + 12, z: a.z, at: w.time }
  meet(w, p, q)
  bringReport(w, p, a)
  assert.equal(w.alliances.stats.reports, 0)
  at(p, a)
  bringReport(w, p, a)
  assert.equal(w.alliances.stats.reports, 1)
  spoil(a, a.food)
  p.skills.spear = 0.5
  assert.deepEqual(huntingGround(w, p, a, null), b.game)
  raidMemory(w, b.id, a.id)
  assert.ok(!partners(w, a.id, b.id))
  assert.equal(huntingGround(w, p, a, null), undefined)
  assert.equal(energyBalance(w), 0)
})
test('Dependent children travel with the invited parent, keep their pedigree and can return', () => {
  const { w, a, b, p, at } = camps()
  at(p, a)
  bringReport(w, p, a)
  const child = w.people[12]
  Object.assign(child, { parents: [p.id, 16], x: a.x, z: a.z })
  spoil(a, a.food)
  const before = b.food
  settlements(w, w.people, noop)
  assert.equal(p.tribe, b.id)
  assert.equal(child.tribe, b.id)
  assert.deepEqual(child.parents, [p.id, 16])
  assert.equal(child.birthCamp, a.id)
  assert.equal(b.food, before)
  assert.equal(b.size, 14)
  assert.equal(p.x, a.x)
  assert.ok(p.settling && child.settling)
  assert.equal(w.alliances.stats.guests, 2)
  w.time = p.stay.until
  for (const guest of [p, child]) Object.assign(guest, { x: b.x, z: b.z, settling: false })
  settlements(w, w.people, noop)
  assert.equal(w.alliances.stats.returns, 1)
  assert.equal(child.tribe, a.id)
  assert.equal(p.tribe, a.id)
  assert.equal(p.stay, undefined)
  assert.equal(energyBalance(w), 0)
})
test('An allied group with only one remaining pair can merge before the pair disappears', () => {
  const { w, a, b, at } = camps()
  const members = w.people.slice(12, 18)
  a.size = 6
  b.size = 8
  for (const [i, p] of members.entries()) {
    at(p, a)
    if (i > 1) p.born = w.time - 9 * yearHours(w)
  }
  assert.ok(reunite(w, a, members, noop))
  assert.equal(w.alliances.stats.earlyMergers, 1)
  assert.equal(b.size, 14)
  assert.equal(a.size, 0)
  assert.ok(members.every((p) => p.tribe === b.id && p.settling && p.x === a.x))
})
test('Alliances are replayable and opt-in for existing exchange saves', () => {
  const w = create(6648, 12, options)
  const t = Timeline.fresh(w)
  assert.ok(t.origin.rules.alliances)
  for (let i = 0; i < 48; i++) t.advance()
  const clone = Timeline.restore({ ...JSON.parse(JSON.stringify(w)), replay: t.origin })
  for (let i = 0; i < 32; i++) {
    tick(w)
    tick(clone.current)
  }
  assert.deepEqual(w.alliances, clone.current.alliances)
  const old = create(6648, 12, { ...options, alliances: false })
  const replay = { ...Timeline.fresh(old).origin, version: 10 }
  assert.equal(Timeline.restore({ ...old, replay }).current.alliances, undefined)
  assert.throws(() => create(6648, 12, { alliances: true }), /require food exchange/)
})
