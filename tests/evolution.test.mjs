import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, YEAR } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { heredity, traitKeys, copies } from '../src/traits.js'
import { demographics, variants, traitHistory, traitRanking } from '../src/evolution.js'
import { backgroundRisk, cumulativeHazard } from '../src/demography.js'
import { practice, tryIdea, teach, use, protectFood } from '../src/innovation.js'

test('age schedule integrates the reference hazards and charges one model day at a time', () => {
  const survival = (age) => Math.exp(-cumulativeHazard(age))
  assert.equal(survival(15).toFixed(2), '0.57')
  // The published coefficients are rounded.
  assert.ok(Math.abs(survival(45) - 0.4) < 0.01)
  let fraction = 1
  for (let i = 0; i < 48; i++) fraction *= 1 - backgroundRisk(i / 48)
  assert.ok(Math.abs(fraction - survival(1)) < 1e-10)
  assert.ok(backgroundRisk(0) > backgroundRisk(10))
  assert.ok(backgroundRisk(80) > backgroundRisk(45))
})
test('follow up requires the entire age window for both deaths and survivors', () => {
  const years = (y) => 8 + YEAR * y
  const w = {
    time: years(20),
    people: [
      { born: years(-21), parents: [], genes: { stature: 0.6 } },
      { born: years(-27), parents: [], genes: { stature: 0.5 } },
      { born: years(1), parents: [0, 1], genes: { stature: 0.4 }, died: years(16) },
      { born: years(5), parents: [0, 1], genes: { stature: 0.5 }, died: years(6) },
      { born: years(9), parents: [0, 1], genes: { stature: 0.7 }, died: years(10) },
    ],
  }
  const d = demographics(w)
  assert.equal(d.births, 3)
  assert.deepEqual(d.age15, { n: 2, survived: 1, share: 0.5 })
  assert.equal(d.age45.share, null)
  const second = demographics(w, years(1), years(5))
  assert.equal(second.births, 1)
  assert.equal(second.mother, 26)
  assert.deepEqual(second.age15, { n: 1, survived: 0, share: 0 })
  assert.equal(d.mother, 26)
  assert.equal(d.spacing, 4)
  assert.equal(traitHistory(w, 'stature')[6].n, 3)
  assert.equal(traitHistory(w, 'stature').at(-1).n, 2)
  assert.equal(traitRanking(w)[0].change, 0)
})
test('trace follows the actual parental copy and replacement erases its older origin', () => {
  const w = create(731, 12, { trace: true, mutation: 1 })
  const birth = (a, b) => {
    const child = { id: w.people.length, ...heredity(w, a, b) }
    w.people.push(child)
    return child
  }
  const a = birth(w.people[0], w.people[1])
  const b = birth(w.people[2], w.people[3])
  const size = traitKeys.length * copies
  w.genetics.rate = 0
  const c = birth(a, b)
  for (let i = 0; i < size; i++) {
    const parent = i % 2 ? b : a
    const source = c.markers[i] - parent.id * size
    assert.equal(Math.floor(source / 2), Math.floor(i / 2))
    assert.equal(parent.alleles[source], c.alleles[i])
  }
  assert.equal(variants(w).ranks.filter((v) => v.people.length === 2).length, size)
  w.genetics.rate = 1
  const d = birth(c, w.people[5])
  assert.equal(Object.keys(d.markers).length, size)
  for (let i = 0; i < size; i++) assert.equal(d.markers[i], d.id * size + i)
  a.died = b.died = c.died = 123
  assert.equal(variants(w).ranks.length, size)
  assert.equal(variants(w).events, 3 * size)
})
test('experiments need stock, experience and prerequisites. Lessons require use and contact', () => {
  const w = create(731, 12, { innovation: true }),
    lab = w.innovation
  const [p, q] = w.people,
    c = w.tribes[0]
  const log = () => {}
  Object.assign(p, { x: c.x, z: c.z, energy: 65, hunger: 0, thirst: 0 })
  Object.assign(q, { x: c.x, z: c.z, born: -20 * YEAR })
  c.wood = 1
  for (let j = 0; j < 20; j++) {
    practice(w, p, 'forage')
    practice(w, p, 'wood')
  }
  const attempt = (id) => tryIdea(w, p, c, id, log)
  attempt('cord')
  assert.equal(lab.attempts, 0)
  c.wood = 5
  attempt('sling')
  assert.equal(lab.attempts, 0)
  lab.seed = 1
  attempt('cord')
  assert.equal(lab.failures, 1)
  assert.equal(c.wood, 4)
  assert.equal(p.energy, 58)
  p.nextTrial = 0
  lab.seed = 1972
  attempt('cord')
  assert.ok(p.know?.cord)
  lab.seed = 1972
  teach(w, q, p, log)
  assert.ok(!q.know)
  assert.ok(use(w, p, 'cord'))
  lab.seed = 1972
  teach(w, q, p, log)
  assert.equal(q.know.cord.teacher, p.id)
  assert.equal(lab.lessons, 1)
  assert.equal(protectFood(w, c, [p, q], 10), 10)
  assert.equal(c.wood, 3)
})
test('reconstruction includes the age and teaching streams. Tracing consumes no extra draws', () => {
  const opts = { demography: true, climate: true, innovation: true }
  const t = Timeline.fresh(create(731, 12, { ...opts, trace: true })),
    plain = create(731, 12, opts)
  let earlier
  for (let i = 0; i < 2 * YEAR; i++) {
    t.advance()
    tick(plain)
    if (i === 2010) earlier = JSON.stringify(t.current)
  }
  assert.ok(t.current.innovation.discoveries > 0)
  assert.ok(variants(t.current).events > 0)
  const restored = Timeline.restore(JSON.parse(JSON.stringify(t.snapshot())))
  restored.seek(JSON.parse(earlier).time)
  while (!restored.rebuild()) {}
  assert.equal(JSON.stringify(restored.current) === earlier, true)
  assert.equal(plain.seed, t.current.seed)
  assert.deepEqual(plain.innovation, t.current.innovation)
  assert.deepEqual(
    plain.people,
    t.current.people.map(({ markers, ...p }) => p),
  )
  assert.equal(create().innovation, undefined)
})
