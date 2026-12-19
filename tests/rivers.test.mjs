import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  bounds,
  camps,
  clearPath,
  dist,
  height,
  land,
  move,
  passable,
  spot,
  water,
} from '../src/island.js'
import { create, tick, YEAR } from '../src/world.js'
import { grow, hydrate, TroutReach } from '../src/resources.js'
import { fish, unload } from '../src/harvest.js'

test('All six camps have dry direct paths to fresh water across three rivers', () => {
  let cells = 0
  for (let x = -bounds.x; x <= bounds.x; x++)
    for (let z = -bounds.z; z <= bounds.z; z++) if (land(x, z)) cells++
  assert.ok(cells > 13492 * 1.7)
  const w = create()
  for (const c of w.tribes) {
    assert.ok(dist(c, c.spring) < 8 && clearPath(c, c.spring))
    assert.ok(w.fish.some((r) => dist(r, c.spring) === 0))
  }
  assert.equal(new Set(w.fish.map((r) => r.river)).size, 3)
  assert.ok(w.fish.every((r) => land(r.x, r.z) && height(r.pool.x, r.pool.z) < 0))
  assert.ok(water.every((s) => Math.abs(s.x) < 70 && s.z > -30))
})

test('Detours reach their goal across all rivers, including after saving mid-route', () => {
  const state = { seed: 1 }
  for (let i = 0; i < 100; i++) {
    let a = i === 0 ? { ...camps[0] } : spot(state)
    const b = i === 0 ? camps[1] : spot(state)
    let crossed = false
    for (let n = 0; n < 600; n++) {
      if (n === 30) a = JSON.parse(JSON.stringify(a))
      if (move(a, b, 0.87)) break
      assert.ok(passable(a.x, a.z))
      if (!land(a.x, a.z)) crossed = true
    }
    if (!i) assert.ok(crossed)
    assert.ok(dist(a, b) < 0.65)
  }
})

test('A thirsty traveler can drink from the bank without a camp withdrawal', () => {
  const w = create(),
    p = w.people[6],
    bank = w.springs[2]
  w.animals = []
  w.people = [p]
  Object.assign(p, {
    x: bank.x,
    z: bank.z,
    thirst: 104,
    energy: 90,
    hunger: 0,
    load: 0,
    flask: 0,
    action: 'drink',
  })
  const home = w.tribes[0].water,
    stock = bank.available
  tick(w)
  assert.equal(p.action, 'drink')
  assert.equal(p.thirst, 0)
  assert.equal(bank.available, stock - 1)
  assert.equal(w.tribes[0].water, home)
})

test('November spawn hatches in February and needs three more winters to mature', () => {
  const w = create(),
    reach = w.fish[0]
  reach.young = [0, 0, 0]
  w.time = (YEAR * 8) / 12
  reach.daily(w)
  assert.ok(reach.eggs > 0)
  reach.take(100)
  w.time = (YEAR * 11) / 12
  reach.daily(w)
  assert.equal(reach.eggs, 0)
  assert.ok(reach.young[0] > 0)
  for (let n = 1; n <= 3; n++) {
    w.time += YEAR
    reach.daily(w)
    assert.equal(reach.available > 0, n === 3)
  }
  const copy = hydrate(JSON.parse(JSON.stringify(w)))
  assert.ok(copy.fish[0] instanceof TroutReach)
  assert.deepEqual(copy.fish[0], reach)
})

test('Dispersal conserves adult fish and cannot repopulate an empty river from another basin', () => {
  const w = create()
  for (const r of w.fish) if (r.river === 0 || r === w.fish[1]) r.take(100)
  const total = () => w.fish.reduce((n, r) => n + r.available, 0)
  const before = total()
  w.time = YEAR
  grow(w)
  assert.equal(total(), before)
  assert.ok(w.fish[1].available)
  assert.ok(w.fish.every((r) => r.river !== 0 || !r.available))
})

test('Catching a trout takes time, depletes a reach and only feeds the camp on delivery', () => {
  const w = create(),
    p = w.people[6],
    c = w.tribes[p.tribe],
    r = w.fish[0]
  const stock = r.available,
    food = c.food
  Object.assign(p, { x: r.x, z: r.z, action: 'fish', load: 0, work: null })
  fish(w, p, r, () => {})
  assert.equal(c.ledger.casts, 0)
  for (let i = 0; i < 100 && !p.load; i++) {
    w.time++
    fish(w, p, r, () => {})
  }
  assert.equal(c.ledger.caught, 1)
  assert.equal(r.available, stock - 1)
  assert.equal(c.food, food)
  unload(c, p)
  assert.equal(c.food, food + 2)
  assert.equal(c.ledger.fish, 2)
  r.take(100)
  for (let i = 0; i < 10; i++) {
    w.time++
    fish(w, p, r, () => {})
  }
  assert.equal(p.load, 0)
  assert.equal(c.ledger.caught, 1)
})
