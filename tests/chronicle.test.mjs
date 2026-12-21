import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DAY } from '../src/species.js'
import {
  archive,
  archived,
  campDeltas,
  change,
  nearby,
  populationHistory,
  records,
  resources,
  shiftMonth,
} from '../src/chronicle.js'
import { Timeline } from '../src/timeline.js'
import { create } from '../src/world.js'

test('Month jumps preserve the time of day and clamp the day in shorter months', () => {
  const w = { yearDays: 365 }
  assert.equal(shiftMonth(w, 30 * DAY + 12, 1), 60 * DAY + 12)
  assert.equal(shiftMonth(w, 336 * DAY + 6, 1), 364 * DAY + 6)
  assert.equal(shiftMonth(w, 7, -1), -28 * DAY + 7)
  assert.equal(shiftMonth(w, 9, 3), 92 * DAY + 9)
  assert.equal(shiftMonth(w, 9, 12), 365 * DAY + 9)
  assert.equal(shiftMonth({}, 29, -3), 29 - 12 * DAY)
  assert.throws(() => shiftMonth(w, Infinity, 1))
})

function fixture() {
  return {
    time: 90,
    tribes: [
      { id: 0, size: 1 },
      { id: 1, size: 2 },
    ],
    events: [],
    milestones: [],
    people: [
      { id: 0, born: -20, tribe: 1, birthCamp: 0, parents: [] },
      { id: 1, born: -30, tribe: 0, birthCamp: 0, parents: [], died: 49 },
      { id: 2, born: -10, tribe: 1, birthCamp: 0, parents: [] },
      { id: 3, born: -100, tribe: 0, birthCamp: 0, parents: [] },
      { id: 4, born: 21, tribe: 0, birthCamp: 0, parents: [1, 3], died: 47 },
    ],
    movements: [
      { at: 32, kind: 'seasonal', from: 0, to: 0, ids: [0, 1, 2, 3, 4] },
      { at: 71, kind: 'founding', from: 0, to: 1, ids: [0, 2] },
    ],
    relations: {
      history: [{ at: 73, id: 3, peer: 2, tribe: 0, type: 'external', text: 'Encounter' }],
    },
  }
}

test('People who move are counted on both sides. A seasonal move does not change headcount', () => {
  const w = fixture(),
    rows = records(w, 8)
  const source = populationHistory(rows, 0, 1, 8)
  assert.deepEqual(source.counts, { birth: 1, death: 2, in: 0, out: 2 })
  assert.equal(source.initial, 4)
  assert.equal(populationHistory(rows, 1, 2, 8).initial, 0)
  assert.equal(populationHistory(rows, null, 3, 8).initial, 4)
  assert.equal(
    change(
      rows.find((r) => r.type === 'seasonal'),
      0,
    ),
    0,
  )
  assert.deepEqual(campDeltas(w, 8), [-3, 2])
  assert.ok(rows.find((r) => r.type === 'birth').ids.includes(3))
  assert.deepEqual(rows.find((r) => r.type === 'external').camps, [0, 1])
  assert.equal(rows.find((r) => r.type === 'founding').ids.length, 2)
})

test('A rolling day joins overnight deaths. The same hour may have multiple different losses', () => {
  const w = fixture()
  w.time = 55
  w.movements = []
  const rows = records(w, 8)
  const drop = populationHistory(rows, 0, 3, 8).loss
  assert.deepEqual([drop.before, drop.after, drop.at], [5, 3, 49])
  assert.deepEqual(
    drop.events.map((e) => e.id),
    [1, 4],
  )
  assert.ok(nearby(rows, drop.events[0]).includes(drop.events[1]))
  w.people[4].died = 49
  const same = populationHistory(records(w, 8), 0, 3, 8)
  assert.equal(same.steps[0].events.length, 2)
  assert.equal(same.steps[0].before, 5)
  assert.equal(populationHistory(rows, 0, 3, 47).counts.death, 1)
})

test('The journal remembers food and water before a death, ignores replay and clips saves', () => {
  const t = { latest: { tribes: [{ food: 0, water: 10, diet: { stock: [1, 2, 3] } }], events: [] } }
  const w = t.latest
  for (let i = 8; i < 32; i++) {
    w.time = i
    archive(t)
  }
  w.time = 32
  w.events = [{ at: 32, id: 3, tribe: 0, type: 'death', text: 'Died' }]
  w.tribes[0].diet.stock = [0, 0, 0]
  archive(t)
  t.reviewing = true
  archive(t)
  assert.equal(archived(t, 31).length, 0)
  const log = archived(t, 32)
  assert.equal(log.length, 1)
  assert.deepEqual(
    log[0].stocks.map((s) => s.food),
    [6, 0],
  )
  assert.ok(!('stocks' in w.events[0]))
})

test('Counters exclude the dead and distinguish an empty pantry from individual hunger', () => {
  const w = {
    people: [{ hunger: 50 }, { hunger: 100, died: 50 }],
    animals: [{}, { dead: true }],
    tribes: [{ size: 1, food: 4, diet: { stock: [7000, 100, 100] } }],
    nutrition: {},
  }
  assert.deepEqual(resources(w), {
    living: 1,
    camps: 1,
    animals: 1,
    food: 7200,
    hungry: 0,
    deficit: 2400,
  })
  assert.equal(resources({ ...w, nutrition: null }).deficit, null)
})

test('Reading the archive and seeking to an event do not change the live world', () => {
  const t = Timeline.fresh(create(731, 12, { climate: true, audit: true }))
  for (let i = 0; i < 100; i++) {
    t.advance()
    archive(t)
  }
  const data = JSON.stringify(t.latest)
  const rows = records(t.latest, t.start, archived(t, t.latest.time))
  const e = rows.find((e) => e.at > t.start + 2)
  t.seek(e.at - 2)
  while (!t.rebuild(2)) {}
  assert.equal(t.current.time, e.at - 2)
  t.seek(t.latest.time)
  assert.equal(JSON.stringify(t.current), data)
})
