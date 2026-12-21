import test from 'node:test'
import assert from 'node:assert/strict'
import { pedigree } from '../src/pedigree.js'

function history() {
  const people = []
  function add(tribe, parents = [], born = 0) {
    people.push({
      id: people.length,
      born,
      tribe,
      birthCamp: tribe,
      parents,
      generation: 1 + Math.max(0, ...parents.map((id) => people[id].generation)),
    })
  }
  add(0)
  add(0)
  add(1)
  add(1)
  add(0, [0, 1], 10)
  add(1, [2, 3], 13)
  add(1, [4, 5], 40)
  add(0, [4, 5], 43)
  add(2)
  add(2, [8, 5], 56)
  add(0, [7, 8], 78)
  add(3)
  people[0].died = 35
  people[4].tribe = 1
  return { time: 100, people }
}
test('Direct pedigree crosses camp boundaries, includes half siblings and excludes unrelated families', () => {
  const w = history()
  const g = pedigree(w, 'person', 6)
  assert.deepEqual(
    [...g.nodes.keys()].sort((a, b) => a - b),
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  )
  assert.equal(g.nodes.get(0).p.died, 35)
  assert.equal(g.edges.length, 10)
  for (const edge of g.edges) assert.ok(edge.parent.y < edge.child.y)
  const elder = pedigree(w, 'person', 0)
  assert.ok(elder.nodes.has(10))
  assert.ok(!elder.nodes.has(9))
})
test('Camp keeps emigrants and direct outside kin. World shows each resident exactly once', () => {
  const w = history()
  const before = JSON.stringify(w)
  const camp = pedigree(w, 'camp', null, 0)
  assert.ok(camp.nodes.has(4) && camp.nodes.has(6) && camp.nodes.has(8))
  assert.equal(camp.nodes.has(9), false)
  assert.ok(camp.links.some((e) => e.cross))
  for (const aspect of [0.4, 1.8, 4]) {
    const g = pedigree(w, 'world', null, 0, aspect)
    assert.equal(g.regions.length, 4)
    assert.equal(g.nodes.size, w.people.length)
    const slots = new Set()
    for (const { x, y } of g.nodes.values()) {
      assert.ok(x >= 63 && x <= g.width - 63 && y >= 45 && y <= g.height - 45)
      slots.add(x + ',' + y)
    }
    assert.equal(slots.size, w.people.length)
    assert.equal(
      g.edges.length,
      w.people.reduce((s, p) => s + p.parents.length, 0),
    )
    assert.equal(
      g.edges.length,
      g.links.length + [...g.groups.values()].reduce((s, v) => s + 2 * v.offspring.length, 0),
    )
  }
  assert.equal(JSON.stringify(w), before)
})
test('No future births after rewind and no invented ancestors in legacy or empty camps', () => {
  const w = history()
  w.time = 41
  assert.ok(!pedigree(w, 'world').nodes.has(7))
  assert.ok(!pedigree(w, 'person', 6).nodes.has(9))
  assert.equal(pedigree(w, 'camp', null, 47).nodes.size, 0)
  assert.equal(pedigree(w, 'person', 11).edges.length, 0)
})
test('An extensive lineage uses iterative traversal', () => {
  const w = {
    time: 12000,
    people: Array.from({ length: 12000 }, (_, id) => ({
      id,
      born: id,
      tribe: 0,
      generation: id + 1,
      parents: id ? [id - 1] : [],
    })),
  }
  const g = pedigree(w, 'person', 11999)
  assert.equal(g.nodes.size, 12000)
  assert.equal(g.links.length, 11999)
})
