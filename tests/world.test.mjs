import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, YEAR, age, discharge } from '../src/world.js'
import { land, camps, dist, sources } from '../src/island.js'
import { speak, mood } from '../src/mind.js'
const advance = (w, t) => {
  for (let i = 0; i < t; i++) tick(w)
}
test('Six groups of 12. Empty vocabulary, no inherited mineral skills or prior contact', () => {
  const w = create()
  assert.equal(w.people.length, 72)
  assert.ok(dist(...camps) > 70)
  assert.ok([...camps, ...sources].every((p) => land(p.x, p.z)))
  for (const c of w.tribes) assert.ok(c.spring && dist(c, c.spring) < 20)
  for (const p of w.people) {
    assert.deepEqual(p.words, {})
    assert.deepEqual(p.methods, [])
    assert.equal(p.site, undefined)
    if (age(w, p) >= 16) assert.ok(p.skills.spear && p.skills.fire)
  }
  assert.equal(w.contact, false)
})
test('Signal transmission stays local and successful recognition can pass on a patch', () => {
  const w = create(),
    [p, peer, other] = w.people
  p.words['prey'] = { form: 'ka', count: 1 }
  p.patch = { x: 22, z: 20 }
  const ownPatch = peer.patch
  speak(w, p, peer, 'prey', () => {})
  assert.equal(peer.words['prey'].form, 'ka')
  assert.deepEqual(peer.patch, ownPatch)
  assert.notDeepEqual(peer.patch, p.patch)
  speak(w, p, peer, 'prey', () => {})
  assert.deepEqual(peer.patch, p.patch)
  assert.deepEqual(other.words, {})
})
test('Portable MoodState decay matches Prometheus defaults', () => {
  const p = create().people[0]
  p.mood = { valence: 0.8, arousal: 0.9, confidence: 0.2, cognitive_noise: 0.6, focus: 0.75 }
  mood(p)
  assert.equal(p.mood.valence, 0.76)
  assert.ok(Math.abs(p.mood.arousal - 0.86) < 1e-8)
  assert.equal(p.mood.confidence, 0.25)
})
test('Material behavior is independent of the person. No energy from incorrect trigger or darkness', () => {
  const w = create(731, 15, { magic: true })
  w.time = 23
  w.charge.fill(0.4)
  for (let i = 0; i < 3; i++) {
    assert.equal(discharge(w, i, i), false)
    assert.equal(w.charge[i], 0.4)
    assert.equal(discharge(w, i, [2, 0, 1][i]), true)
    assert.equal(discharge(w, i, [2, 0, 1][i]), false)
  }
  const prev = w.charge.slice()
  tick(w)
  assert.deepEqual(w.charge, prev)
  advance(w, 8)
  assert.ok(w.charge[0] > prev[0])
})
test('JSON snapshot is reproducible and branches can diverge', () => {
  const w = create(28)
  advance(w, 120)
  const restored = JSON.parse(JSON.stringify(w))
  advance(w, 96)
  advance(restored, 96)
  assert.deepEqual(JSON.parse(JSON.stringify(w)), JSON.parse(JSON.stringify(restored)))
  restored.seed ^= 117
  tick(w)
  tick(restored)
  assert.notEqual(w.seed, restored.seed)
})
test('Births, health, skills, fishing, resource and population accounting across multiple runs', () => {
  for (const seed of [731, 331, 6908]) {
    const w = create(seed)
    advance(w, 3 * YEAR)
    assert.equal(w.people.length, 72 + w.counts.births)
    assert.equal(w.counts.deaths, w.people.filter((p) => p.died).length)
    assert.ok(w.counts.births > 0 && w.counts.hunts > 0 && w.counts.illness > 0)
    assert.ok(w.firstSound.slice(0, 6).every(Boolean))
    assert.ok(w.people.every((p) => !p.methods.length && p.site == null))
    assert.ok(w.tribes.some((c) => c.ledger.fish > 0))
    assert.ok(w.groves.every((g) => g.amount >= 0 && g.amount <= 9))
    assert.ok(w.tribes.every((c) => c.food >= 0 && c.water >= 0))
    assert.ok(
      w.people.every(
        (p) => Number.isFinite(p.x + p.z + p.energy + p.hp) && p.energy >= 0 && p.energy <= 100,
      ),
    )
    for (const p of w.people.slice(72)) {
      assert.equal(p.parents.length, 2)
      assert.ok(p.parents.every((id) => id < p.id))
      assert.ok(Object.values(p.genes).every((g) => g >= 0.05 && g <= 1))
    }
  }
})
test('Deaths remain in genealogy and no longer make decisions', () => {
  const w = create(),
    p = w.people[0]
  p.hp = -5
  tick(w)
  const end = structuredClone(p)
  advance(w, 100)
  assert.deepEqual(p, end)
  assert.equal(p.action, 'dead')
})
