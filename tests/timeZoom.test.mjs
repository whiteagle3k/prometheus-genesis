import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, DAY, YEAR } from '../src/world.js'
import { census, interval, knobAt, speedAt, realTime, findActivity } from '../src/timeZoom.js'
import { forecast, activity } from '../src/observation.js'
import { Timeline } from '../src/timeline.js'

test('Speed dial spans seconds to years without skipping or reversing a stop', () => {
  assert.equal(speedAt(0), realTime)
  assert.equal((realTime / 3) * 3600, 1)
  assert.equal(speedAt(400) / 3, YEAR)
  assert.equal(speedAt(500) / 3, 5 * YEAR)
  for (let i = 0; i <= 500; i++) {
    assert.equal(knobAt(speedAt(i)), i)
    if (i) assert.ok(speedAt(i) > speedAt(i - 1))
  }
  assert.deepEqual(interval(8, 400, 15, DAY), [8, 32])
  assert.deepEqual(interval(8, 400, 395, DAY), [376, 400])
  assert.deepEqual(interval(8, 400, 200, DAY), [188, 212])
  assert.deepEqual(interval(8, 400, 200, Infinity), [8, 400])
})
test('Recorded headcounts match every live hour, including simultaneous events', () => {
  const counts = census({
    people: [
      { born: -2, died: 15 },
      { born: 15, died: 16 },
      { born: 15, died: null },
    ],
  })
  assert.deepEqual([14, 15, 16].map(counts), [1, 2, 1])
  const w = create(731),
    observed = []
  for (let i = 0; i <= YEAR; i++) {
    observed.push([w.time, w.people.filter((p) => !p.died).length])
    tick(w)
  }
  const exact = census(w)
  for (const [hour, n] of observed) assert.equal(exact(hour), n)
})
test('Watching work and interpolating the next hour cannot alter a decision, stock or replay', () => {
  const t = Timeline.fresh(create(731, 12, { audit: true })),
    w = t.current
  const activities = new Set()
  for (let i = 0; i < 60; i++) {
    for (const kind of ['hunt', 'wood', 'cargo']) {
      if (activities.has(kind)) continue
      const p = findActivity(w, kind)
      if (!p) continue
      const before = JSON.stringify(w)
      const details = Object.fromEntries(activity(w, p))
      const forecasted = forecast(w)
      assert.equal(JSON.stringify(w), before)
      if (kind === 'cargo') assert.notEqual(details.Carrying, 'None')
      if (kind === 'hunt') assert.match(details.Prey, /Wild boar/)
      if (kind === 'wood') assert.equal(details['Work completed'], '1 h')
      const next = Timeline.restore(t.snapshot())
      next.advance()
      for (const person of w.people) {
        const point = forecasted.get(person)
        if (point) {
          assert.equal(point.x, next.current.people[person.id].x)
          assert.equal(point.z, next.current.people[person.id].z)
        }
      }
      activities.add(kind)
    }
    t.advance()
  }
  assert.equal(activities.size, 3)
  const restored = Timeline.restore({ ...t.snapshot(), playback: { speed: realTime, fraction: 0.2 } })
  assert.equal(JSON.stringify(restored.current), JSON.stringify(w))
})
