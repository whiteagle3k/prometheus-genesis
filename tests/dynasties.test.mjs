import test from 'node:test'
import assert from 'node:assert/strict'
import { longest, census } from '../experiments/dynasties.mjs'
import { create } from '../src/world.js'
import { specialistUses } from '../src/magic.js'

test('Direct lines cannot jump over a missing generation or run through siblings', () => {
  const people = [[], [], [0, 1], [0, 1], [2, 3], [3, 4]].map((parents, id) => ({ id, parents }))
  assert.deepEqual(longest(people, () => false), [])
  assert.deepEqual(longest(people, p => p.id !== 2 && p.id !== 3), [4, 5])
  assert.deepEqual(longest(people, () => true), [0, 2, 4, 5])
  assert.deepEqual(longest(people, () => true, (p, id) => id === 1 || id === 3), [1, 3, 4])
})

test('Practice, specialization and teaching the same method are distinct', () => {
  const w = create(731, 12, { magic: true })
  const g = w.magic.inheritance
  for (const row of g.alleles) row.fill(80)
  for (let id = 0; id <= 6; id += 2) {
    const p = w.people[id]
    if (id) {
      p.parents = [id - 1, id - 2]
      w.counts.births++
    }
    p.methods = [1]
    p.crystalUses = [0, id === 4 ? specialistUses - 1 : specialistUses, 0]
    if (id >= 4) {
      p.crystalMentors = { 1: id - 2 }
      w.magic.lessons++
    }
  }
  const analysis = census(w)
  const light = analysis.byEffect[1]
  assert.deepEqual(light.consecutiveMasters, [0, 2])
  assert.deepEqual(light.consecutivePractitioners, [0, 2, 4, 6])
  assert.deepEqual(light.parentTeachers, [2, 4, 6])
  assert.equal(light.parentTeachersAllMasters.length, 1)
  assert.equal(analysis.parentLessons, 2)
  assert.equal(analysis.masters, 3)
})
