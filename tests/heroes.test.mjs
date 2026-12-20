import test from 'node:test'
import assert from 'node:assert/strict'
import { create, YEAR } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { beginGame, balance, commitDecision, reconnect, compare } from '../src/experiments.js'
import { editHero, attachHistory, danger, proposal } from '../src/heroes.js'
import { eligible, cycle, capacity } from '../src/rewards.js'
function fixture() {
  const mem = new Map()
  const storage = { getItem: (k) => mem.get(k), setItem: (k, v) => mem.set(k, v) }
  const t = Timeline.fresh(
    create(731, 12, { climate: true, demography: true, trace: true, audit: true, innovation: true }),
  )
  beginGame(t, 's', storage)
  return { t, storage, w: t.latest }
}
const copy = (obj) => JSON.parse(JSON.stringify(obj))
function run(t, hour) {
  while (t.current.time < hour) t.advance()
}
function seek(t, hour) {
  t.seek(hour)
  while (t.pending) t.rebuild(Infinity)
}
test('Personal names and memories replay at the right hour and never leak into an earlier fork', () => {
  const t = Timeline.fresh(create(731))
  run(t, 10)
  for (const name of ['', '<img onerror=alert()>', 'x'.repeat(25), '\u202e'])
    assert.equal(editHero(t, 29, true, name), false)
  for (const name of ['타라', '阿宁', 'Моя Рута']) assert.equal(editHero(t, 29, true, name), true)
  assert.equal(t.latest.people[29].birthName, 'Ruta')
  run(t, 19)
  seek(t, 9)
  assert.equal(t.current.people[29].name, 'Ruta')
  assert.equal(editHero(t, 29, true, 'Ana'), false)
  const trial = compare(t, 'identical', 24)
  trial.step(Infinity)
  assert.equal(trial.branches[0].current.people[29].name, 'Ruta')
  run(t, 11)
  assert.equal(t.current.people[29].name, 'Моя Рута')
  const saved = attachHistory(Timeline.restore(copy(t.snapshot())))
  assert.equal(saved.latest.people[29].star, true)
})
test('A hunt and food delivery earn once each in a season, even after switching favourites and restoring earlier saves', () => {
  const { t, storage, w } = fixture()
  editHero(t, 29, true, 'Igor')
  editHero(t, 34, true, 'Alex')
  const prior = copy(t.snapshot())
  run(t, 9)
  assert.equal(balance(t), 11)
  assert.equal(t.awards[0].person, 29)
  run(t, 15)
  assert.equal(balance(t), 11)
  run(t, 16)
  assert.equal(balance(t), 12)
  assert.equal(t.awards[0].person, 34)
  editHero(t, 29, false)
  editHero(t, 29, true, 'Sasha')
  run(t, 24)
  const restored = Timeline.restore(prior)
  reconnect(restored, storage)
  assert.equal(balance(restored), 12)
  assert.throws(() => commitDecision(restored, 'dry', storage))
  run(restored, 24)
  assert.equal(balance(restored), 12)
  seek(t, 8)
  run(t, 24)
  assert.equal(balance(t), 12)
  assert.equal(w.people[29].name, 'Sasha')
})
test('Income renews by season, is limited by the pouch, and returns after spending', () => {
  const { t, w, storage } = fixture()
  for (const p of w.people) editHero(t, p.id, true)
  run(t, 287)
  assert.equal(balance(t), 12)
  run(t, 575)
  assert.ok(balance(t) > 12)
  run(t, 3000)
  assert.equal(balance(t), capacity)
  commitDecision(t, 'ashfall', storage, 0)
  assert.equal(balance(t), capacity - 4)
  run(t, 4000)
  assert.ok(balance(t) > capacity - 4 && balance(t) <= capacity)
})
test('Teaching and a living child turning 15 qualify. A paid lesson alone earns nothing', () => {
  const { t, w, storage } = fixture()
  const p = w.people[29],
    q = w.people[34]
  editHero(t, 29, true)
  commitDecision(t, 'spear', storage, 29)
  assert.equal(balance(t), 8)
  assert.equal(proposal(w, 'spear', 29), null)
  const before = { stars: [p], camps: [], loads: [] }
  assert.deepEqual(eligible(w, before), {})
  q.know = { cord: { at: w.time, teacher: p.id } }
  q.born = w.time - 15 * YEAR
  q.parents = [p.id]
  assert.deepEqual(eligible(w, before), { family: p.id, lesson: p.id })
  assert.notEqual(cycle('family', YEAR), cycle('family', YEAR - 1))
})
test('Treatment and a destructive choice are targeted, costed once and replay exactly with an active climate', () => {
  const { t, w, storage } = fixture()
  editHero(t, 29, true, 'Igor')
  run(t, 138)
  const p = w.people[29]
  assert.ok(danger(w, p))
  const before = copy(t.snapshot())
  const crystals = balance(t)
  commitDecision(t, 'rescue', storage, 29)
  assert.equal(balance(t), crystals - 3)
  assert.equal(danger(w, p), false)
  assert.equal(proposal(w, 'rescue', 29), null)
  t.advance()
  commitDecision(t, 'dry', storage)
  t.advance()
  const food = w.tribes[3].food
  const wood = w.tribes[3].wood
  commitDecision(t, 'ashfall', storage, 3)
  assert.equal(w.tribes[3].food, Math.floor(food / 2))
  assert.equal(w.tribes[3].wood, wood)
  assert.equal(w.tribes[3].fire, 0)
  assert.equal(w.conditions.id, 'dry')
  assert.equal(balance(t), crystals - 8)
  assert.equal(proposal(w, 'ashfall', 3), null)
  const exact = copy(t.snapshot())
  const restored = Timeline.restore(exact)
  reconnect(restored, storage)
  assert.deepEqual(copy(restored.latest), copy(w))
  const early = Timeline.restore(before)
  reconnect(early, storage)
  run(early, 140)
  assert.deepEqual(copy(early.latest), copy(w))
  const then = copy(w)
  run(t, 144)
  seek(t, 140)
  assert.deepEqual(copy(t.current), then)
})
test('No saving the dead, stale-tab spending, duplicate rewards or overdraw', () => {
  const { t, w, storage } = fixture()
  editHero(t, 29, true)
  const stale = Timeline.restore(copy(t.snapshot()))
  reconnect(stale, storage)
  t.advance()
  stale.advance()
  assert.ok(stale.rewardWarning)
  assert.equal(balance(stale), 10)
  assert.throws(() => commitDecision(stale, 'dry', storage))
  assert.throws(() => commitDecision(t, 'rescue', storage, 29))
  w.people[29].died = w.time
  assert.throws(() => commitDecision(t, 'rescue', storage, 29))
  commitDecision(t, 'ashfall', storage, 0)
  t.advance()
  commitDecision(t, 'ashfall', storage, 1)
  t.advance()
  assert.throws(() => commitDecision(t, 'ashfall', storage, 2))
  assert.equal(balance(t), 3)
})
test('The injury stays identified after a conversation and first aid has an explicit limit', async () => {
  const { fateActions, heroActions } = await import('../src/heroPanel.js')
  const { storage } = fixture()
  const t = Timeline.fresh(
    create(6648, 12, {
      climate: true,
      demography: true,
      trace: true,
      audit: true,
      innovation: true,
      specialize: true,
    }),
  )
  beginGame(t, 'tracked', storage)
  editHero(t, 68, true, 'Kai')
  run(t, 37)
  assert.match(fateActions(t, 68), /Wild boar strike/)
  editHero(t, 68, false)
  editHero(t, 68, true)
  const copyAt = copy(t.current.people[68])
  run(t, 46)
  assert.match(fateActions(t, 68), /Wild boar strike/)
  seek(t, 37)
  assert.deepEqual(copy(t.current.people[68]), copyAt)
  seek(t, 46)
  commitDecision(t, 'rescue', storage, 68)
  run(t, 310)
  const p = t.current.people[68]
  assert.ok(p.journal.some((e) => e.title === 'First aid'))
  assert.ok(p.journal.filter((e) => e.title === 'Caught a brown trout').length <= 1)
  assert.match(heroActions(t, p, String), /Bring food home/)
  p.ill = 1
  assert.match(fateActions(t, 68), /First aid has already been used/)
})
