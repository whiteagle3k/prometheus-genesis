import {
  inherit,
  midparent,
  originalKeys,
  traitKeys,
  variation,
  heredity,
  develop,
  copies,
} from '../src/traits.js'
import { hunt } from '../src/harvest.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, YEAR } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { join, splitBand, settlements } from '../src/settlements.js'
import { dist, clearPath, land } from '../src/island.js'

const silent = () => {}
test('Distinct, water-accessible camps with three starting groups per population', () => {
  const w = create()
  assert.equal(w.tribes.length, 6)
  assert.equal(w.sites.length, 20)
  for (const s of w.sites) {
    assert.ok(land(s.x, s.z) && clearPath(s, s.spring))
    assert.ok(w.springs.some((r) => !dist(s.spring, r)))
  }
  for (const ancestry of [0, 1]) {
    assert.equal(w.tribes.filter((c) => c.ancestry === ancestry).length, 3)
    assert.equal(w.people.filter((p) => p.ancestry === ancestry).length, 36)
  }
  for (const c of w.tribes) {
    assert.equal(w.people.filter((p) => p.birthCamp === c.id && p.tribe === c.id).length, 12)
    assert.equal(c.founded, w.time)
  }
  assert.equal(create(731, 15, { network: false }).people.length, 30)
})

test('A group needs local knowledge, water, food and company. Stores and children travel with it', () => {
  const w = create(731, 15)
  const c = w.tribes[5],
    people = w.people.filter((p) => p.tribe === c.id)
  w.time += YEAR
  c.ledger.leanStreak = 3
  for (const p of people) Object.assign(p, { x: c.x, z: c.z, load: 0, ill: 0, hp: 100 })
  const mother = people.find((p) => p.sex && w.time - p.born >= 16 * YEAR)
  mother.genes.curious = 1
  people[0].parents = [mother.id]
  const before = [c.food, c.water, c.wood]
  c.known = []
  assert.equal(splitBand(w, c, people, silent), undefined)
  c.known = w.sites.map((s) => s.index)
  const springs = w.springs.map((r) => r.amount)
  w.springs.forEach((r) => (r.amount = 0))
  for (let i = 0; i < 20; i++) assert.equal(splitBand(w, c, people, silent), undefined)
  w.springs.forEach((r, i) => (r.amount = springs[i]))
  let child
  for (let i = 0; i < 20 && !child; i++) child = splitBand(w, c, people, silent)
  assert.ok(child)
  assert.equal(child.parent, c.id)
  assert.equal(child.size + c.size, 15)
  assert.equal(mother.tribe, child.id)
  assert.equal(people[0].tribe, child.id)
  assert.equal(people[0].birthCamp, c.id)
  assert.ok([mother, people[0]].every((p) => p.settling && dist(p, child) > 18))
  assert.deepEqual(
    ['food', 'water', 'wood'].map((k) => c[k] + child[k]),
    before,
  )
  assert.equal(w.movements[0].ids.length, child.size)
  assert.equal(w.people.length, 90)
})

test('A known host can receive an adult. Affiliation changes without retroactively changing origins', () => {
  const w = create(),
    p = w.people[6],
    host = w.people[18],
    from = w.tribes[0],
    to = w.tribes[1]
  assert.equal(join(w, p, host, silent), false)
  p.bonds[host.id] = 100
  assert.equal(join(w, p, host, silent), false)
  for (const q of [p, host]) Object.assign(q, { x: to.x, z: to.z, load: 0, born: -20 * YEAR })
  for (let i = 0; i < 100 && p.tribe === 0; i++) join(w, p, host, silent)
  assert.equal(p.tribe, 1)
  assert.equal(p.ancestry, 0)
  assert.equal(p.birthCamp, 0)
  assert.deepEqual([from.size, to.size], [11, 13])
  assert.equal(w.movements.length, 1)
  const others = w.people.filter((q) => q.tribe !== from.id)
  settlements(w, others, silent)
  assert.equal(from.closed, w.time)
  assert.equal(from.fire, 0)
  assert.equal(w.movements.at(-1).kind, 'abandonment')
  assert.equal(w.tribes[1], to)
})

test('A first founding can be replayed hour by hour, with identical descendants and no duplicate population', () => {
  const w = create()
  while (w.time < 6 * YEAR && !w.movements.length) tick(w)
  const first = w.movements[0]
  assert.equal(first.kind, 'founding')
  assert.equal(first.from, 2)
  assert.equal(first.to, 6)
  const at = first.at
  const t = Timeline.fresh(create())
  while (t.current.time < at + 2) t.advance()
  t.seek(at - 1)
  assert.ok(t.rebuild(Infinity))
  assert.equal(t.current.tribes.length, 6)
  t.advance()
  assert.deepEqual(JSON.parse(JSON.stringify(t.current)), JSON.parse(JSON.stringify(w)))
  assert.equal(
    w.tribes.reduce((sum, c) => sum + c.size, 0),
    72 + w.counts.births - w.counts.deaths,
  )
  const branch = Timeline.restore(t.snapshot(true), 331)
  assert.equal(branch.start, at)
  assert.deepEqual(branch.current.movements, w.movements)
})

test('A baby inherits both parental origins while joining the mother’s current camp', () => {
  const w = create(),
    mother = w.people[7],
    father = w.people[18]
  mother.mate = father.id
  mother.due = w.time + 1
  tick(w)
  const baby = w.people.at(-1)
  assert.deepEqual(baby.parents, [mother.id, father.id])
  assert.equal(baby.ancestry, 0.5)
  assert.equal(baby.tribe, mother.tribe)
  assert.equal(baby.birthCamp, mother.tribe)
  assert.equal(w.tribes[0].size, 13)
})

test('In the six-trait baseline children vary in both directions and descendants inherit the changed traits', () => {
  const w = { seed: 731 }
  const a = { genes: Object.fromEntries(traitKeys.map((key) => [key, 0.3])) }
  const b = { genes: Object.fromEntries(traitKeys.map((key) => [key, 0.7])) }
  const descendants = Array.from({ length: 100 }, () => ({ genes: inherit(w, a, b) }))
  for (const key of originalKeys) {
    const changes = descendants.map((p) => p.genes[key] - midparent(a, b, key))
    assert.ok(changes.every((x) => Math.abs(x) <= variation))
    assert.ok(Math.max(...changes) > 0.09 && Math.min(...changes) < -0.09)
  }
  const [c, d] = descendants
  const grandchild = inherit({ seed: 135 }, c, d),
    control = inherit({ seed: 135 }, a, b)
  for (const key of originalKeys)
    assert.ok(Math.abs(grandchild[key] - control[key] - (midparent(c, d, key) - 0.5)) < 1e-12)
})

test('The expanded scenario holds founder ages, locations, resources and terrain constant', () => {
  const w = create(),
    base = create(731, 12, { extended: false })
  assert.deepEqual(
    w.people.map((p) => p.born),
    base.people.map((p) => p.born),
  )
  assert.deepEqual(w.sites, base.sites)
  for (const key of ['groves', 'fish', 'wood', 'springs', 'animals'])
    assert.deepEqual(w[key], base[key])
  assert.equal(traitKeys.length, 26)
  assert.deepEqual(Object.keys(w.people[0].genes), traitKeys)
})
test('Every copied value has a parental source. Segregation works at zero mutation, new values are recorded separately', () => {
  const w = create(),
    [a, b] = w.people
  const children = []
  for (const rate of [0, 1, 0.002]) {
    w.genetics.rate = rate
    const c = heredity(w, a, b)
    children.push(c)
    assert.equal(c.alleles.length, traitKeys.length * copies)
    if (rate === 0 || rate === 1) assert.equal(c.mutations.length, rate * c.alleles.length)
    for (let i = 0; i < c.alleles.length; i++) {
      const source = (i % 2 ? b : a).alleles,
        start = i - (i % 2)
      const change = c.mutations.find((m) => m.copy === i)
      assert.ok(source.slice(start, start + 2).includes(change?.before ?? c.alleles[i]))
      if (change) {
        assert.equal(change.value, c.alleles[i])
        assert.notEqual(change.value, change.before)
        assert.equal(change.key, traitKeys[Math.floor(i / copies)])
      }
      assert.ok(c.alleles[i] >= 50 && c.alleles[i] <= 1000)
    }
    for (const [i, key] of traitKeys.entries())
      assert.equal(
        c.genes[key],
        c.alleles.slice(i * copies, (i + 1) * copies).reduce((a, b) => a + b) / copies / 1000,
      )
  }
  assert.ok(traitKeys.some((key) => children[0].genes[key] !== midparent(a, b, key)))
  const t = Timeline.fresh(create(731, 12, { mutation: 0 }))
  t.advance()
  const restored = Timeline.restore(t.snapshot())
  restored.seek(8)
  restored.rebuild(Infinity)
  assert.equal(restored.current.genetics.rate, 0)
})
test('Stature raises mass, food demand and hunting power with age, sex, build and muscle trait held constant', () => {
  const w = create(),
    p = w.people[6]
  p.born = w.time - 24 * YEAR
  p.genes.strength = 0.5
  p.genes.stature = 0.2
  develop(w, p)
  const short = p.body
  p.genes.stature = 0.8
  develop(w, p)
  const tall = p.body
  for (const key of ['mass', 'height', 'demand', 'power']) assert.ok(tall[key] > short[key], key)
  p.genes.frame += 0.1
  develop(w, p)
  assert.equal(p.body.height, tall.height)
  assert.ok(p.body.mass > tall.mass)
  p.born = w.time - 5 * YEAR
  develop(w, p)
  assert.ok(p.body.height < short.height && p.body.demand < short.demand && p.body.power < short.power)
})
test('A taller hunter can convert a near miss without any automatic success', () => {
  const outcomes = []
  for (const stature of [0.1, 0.95]) {
    const w = create(),
      p = w.people[6],
      prey = w.animals.find((a) => a.kind === 0)
    p.genes.stature = stature
    p.genes.strength = 0.5
    p.born = w.time - 23 * YEAR
    develop(w, p)
    Object.assign(p, { action: 'hunt', hunting: prey.uid, x: prey.x, z: prey.z, energy: 65, load: 0 })
    p.skills.spear = 0.35
    p.work = { uid: prey.uid, action: 'hunt', at: w.time - 1, hours: 1 }
    // Use the same distribution of random draws at each height.
    let kills = 0
    for (let i = 0; i < 200; i++) {
      const copy = structuredClone(p)
      w.time = 8
      w.seed = 13337 * i
      const target = Object.assign(Object.create(Object.getPrototypeOf(prey)), structuredClone(prey))
      hunt(w, copy, target, [copy], silent)
      if (target.dead) kills++
    }
    outcomes.push(kills)
  }
  assert.ok(outcomes[0] > 0 && outcomes[1] > outcomes[0] && outcomes[1] < 200)
})
