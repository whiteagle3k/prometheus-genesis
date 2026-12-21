import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { yearHours } from '../src/species.js'
import { feed } from '../src/field.js'
import { collect } from '../src/harvest.js'
import { energyBalance, pantry } from '../src/nutrition.js'
import { Timeline } from '../src/timeline.js'

function encounter(dailyWindow) {
  const w = create(731, 12, { dailyWindow, fertility: 1 })
  const p = w.people[3],
    q = w.people[4],
    c = w.tribes[0]
  w.time = 23
  c.food = 100
  for (const person of [p, q]) {
    person.born = w.time - 24 * yearHours(w)
    Object.assign(person, { hunger: 0, hp: 100, x: c.x, z: c.z })
  }
  p.bonds[q.id] = 10
  q.x += 18
  tick(w)
  assert.equal(p.due, null)
  q.x = p.x
  q.z = p.z
  return { w, p, q }
}

test('A missed midnight meeting can use the same daily trial at a later encounter', () => {
  for (const enabled of [false, true]) {
    const { w, p, q } = encounter(enabled)
    assert.equal(p.windowUntil, enabled ? 48 : undefined)
    w.fertility = 0
    tick(w)
    assert.equal(p.due, enabled ? w.time + 0.75 * yearHours(w) : null)
    if (enabled) {
      assert.equal(p.mate, q.id)
      assert.equal(p.windowUntil, 0)
    }
  }
})

test('An open window still checks kin, distance, health, food and expiry', () => {
  for (const block of [
    (w, p, q) => {
      p.parents = [0]
      q.parents = [0]
    },
    (w, p, q) => {
      q.x += 18
    },
    (w, p) => {
      p.hp = 50
    },
    (w, p) => {
      w.tribes[p.tribe].food = 0
    },
    (w, p) => {
      p.windowUntil = w.time + 1
    },
    (w, p, q) => {
      p.bonds[q.id] = 1
    },
  ]) {
    const { w, p, q } = encounter(true)
    block(w, p, q)
    tick(w)
    assert.equal(p.due, null)
  }
})

test('Digging saves labor only with a learned tool and still spends finite stock', () => {
  for (const [fastDigging, learned, kind, expected] of [
    [true, true, 3, 2],
    [true, true, 10, 2],
    [true, true, 12, 2],
    [false, true, 3, 0],
    [true, false, 3, 0],
    [true, true, 0, 0],
  ]) {
    const w = create(731, 12, { innovation: true, fastDigging })
    const p = w.people[3],
      g = w.groves.find((g) => g.kind === kind)
    g.amount = 2
    p.action = 'forage'
    p.know = learned ? { tine: { uses: 0 } } : {}
    if (learned) w.innovation.stats.tine = { discoveries: 1, lessons: 0, uses: 0 }
    w.seed = 731
    collect(w, p, g, () => {})
    assert.equal(p.load, expected)
    assert.equal(g.available, 2 - expected)
    assert.equal(p.know.tine?.uses, learned ? 1 : undefined)
  }
})

test('Research treatments survive rewind and do not change default island initialization', () => {
  const options = { innovation: true, nutrition: true, cooperation: true, demography: true }
  const plain = create(307, 12, options)
  const w = create(307, 12, {
    ...options,
    sharedFeeding: true,
    fastDigging: true,
    dailyWindow: true,
    plantYield: 1.2,
  })
  assert.equal(plain.dailyWindow, undefined)
  assert.equal(plain.sharedFeeding, undefined)
  assert.equal(plain.fastDigging, undefined)
  assert.equal(plain.tribes[0].diet.plantYield, undefined)
  assert.equal(pantry(w.tribes[0].diet).plantYield, 1.2)
  assert.deepEqual(w.people, plain.people)
  assert.equal(w.seed, plain.seed)
  const t = Timeline.fresh(w)
  for (let i = 0; i < 150; i++) t.advance()
  const restored = Timeline.restore(JSON.parse(JSON.stringify(t.snapshot())))
  restored.seek(24)
  restored.rebuild(Infinity)
  while (restored.current.time < w.time) restored.advance()
  assert.deepEqual(JSON.parse(JSON.stringify(restored.current)), JSON.parse(JSON.stringify(w)))
  assert.equal(energyBalance(w), 0)
})

test('A toddler meal shares a single debt between caregiver and local food stores', () => {
  for (const [enabled, age, distance, stock, expected] of [
    [false, 2, 0, 2000, 0],
    [true, 0, 0, 2000, 0],
    [true, 2, 7, 2000, 0],
    [true, 1, 0, 2000, 960],
    [true, 2, 0, 250, 250],
    [true, 2, 0, 0, 0],
  ]) {
    const w = create(307, 12, { nutrition: true, sharedFeeding: enabled })
    const c = w.tribes[0],
      child = w.people[0],
      carer = w.people[3]
    c.diet.waste[0] += c.diet.stock[0] - stock
    c.diet.stock[0] = stock
    c.food = stock / 2400
    Object.assign(child, {
      born: w.time - age * yearHours(w),
      hunger: 40,
      x: c.x + distance,
      z: c.z,
    })
    carer.hunger = 0
    const before = c.diet.eaten[0]
    feed(w, carer, child)
    assert.equal(child.hunger, 0)
    assert.equal(c.diet.eaten[0] - before, expected)
    assert.equal(c.diet.stock[0], stock - expected)
    assert.equal(carer.hunger, 40 - expected / 48)
    assert.equal(energyBalance(w), 0)
  }
})
