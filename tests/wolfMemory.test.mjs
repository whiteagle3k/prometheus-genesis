import test from 'node:test'
import assert from 'node:assert/strict'
import { annualIsland } from '../src/annualPersistence.js'
import { DAY } from '../src/species.js'
import { rangeMove, rememberKill } from '../src/territory.js'
import { hydrate } from '../src/resources.js'
import { tick } from '../src/world.js'
import { balance } from '../src/wolves.js'
import { residual } from '../src/reserves.js'

function setup(enabled = true) {
  const w = annualIsland(6648, 'resilient')
  if (enabled) w.resilience.searchMemory = true
  const a = w.animals.find(b => b.kind === 7)
  const deer = w.animals.find(b => b.kind === 0)
  w.animals = [a]
  return { w, a, deer }
}

test('Memory is inactive by default and the same patrol draws are used', () => {
  const plain = setup(false), trial = setup()
  for (const { w, a } of [plain, trial]) {
    rememberKill(w, a)
    a.x += 20
    rangeMove(w, a, true)
  }
  assert.equal(plain.a.searchNotes, undefined)
  assert.equal(plain.w.resilience.stats.memoryRoutes, undefined)
  assert.equal(plain.w.packs.seed, trial.w.packs.seed)
  assert.notDeepEqual(plain.a.dest, trial.a.dest)
  assert.equal(trial.w.resilience.stats.memoryRoutes, 1)
})

test('Returning to a kill uses the leader’s old position even when prey has moved away', () => {
  const { w, a, deer } = setup()
  const at = { x:a.x, z:a.z }
  rememberKill(w, a)
  a.x += 20
  w.time += DAY
  w.animals.push(deer)
  deer.x = at.x - 45
  deer.z = at.z
  const food = JSON.stringify(w.packs.meat), x = a.x
  rangeMove(w, a, true)
  assert.deepEqual(a.dest, at)
  assert.equal(a.x, x)
  assert.equal(JSON.stringify(w.packs.meat), food)
  assert.deepEqual(a.searchNotes.map(p => p.outcome), ['kill', 'empty'])
  assert.equal(w.resilience.stats.memoryRoutes, 1)
  Object.assign(a, at)
  w.time++
  rangeMove(w, a, true)
  assert.ok(a.searchNotes.every(p => p.outcome === 'empty'))
})

test('Local prey keeps priority and observations record the wolf, never an animal ID', () => {
  const { w, a, deer } = setup()
  rememberKill(w, a)
  a.x += 20
  deer.x = a.x + 1
  deer.z = a.z
  w.animals.push(deer)
  rangeMove(w, a, true)
  const note = a.searchNotes.at(-1)
  assert.deepEqual(Object.keys(note).sort(), ['at', 'key', 'outcome', 'x', 'z'])
  assert.equal(note.outcome, 'sighting')
  assert.equal(note.x, a.x)
  assert.ok(Math.abs(a.dest.x - deer.x) <= 6)
  assert.equal(w.resilience.stats.memoryRoutes, undefined)
})

test('Failure changes a patrol choice without reading the distant prey stock', () => {
  const plain = setup(false), trial = setup()
  rangeMove(plain.w, plain.a, true)
  const { w, a } = trial
  const { x, z } = plain.a.dest
  a.searchNotes = [{ x, z, key: Math.floor(x/12)+','+Math.floor(z/12), at:w.time-1, outcome:'empty' }]
  rangeMove(w, a, true)
  assert.equal(w.packs.seed, plain.w.packs.seed)
  assert.notDeepEqual(a.dest, plain.a.dest)
  assert.equal(w.resilience.stats.memoryRoutes, 1)
})

test('Notes are bounded and expire before reuse, and satiated patrols ignore them', () => {
  const { w, a } = setup()
  for (let i=0; i<30; i++) {
    a.x = (i%6-3)*12
    a.z = (Math.floor(i/6)-2)*12
    w.time++
    rememberKill(w, a)
  }
  assert.equal(a.searchNotes.length, 24)
  const last = a.searchNotes.at(-1)
  rangeMove(w, a, false)
  assert.equal(a.searchNotes.at(-1), last)
  assert.equal(w.resilience.stats.memoryRoutes, undefined)
  w.time += 5*DAY
  a.x += 20
  rangeMove(w, a, true)
  assert.equal(a.searchNotes.length, 1)
  assert.equal(a.searchNotes[0].outcome, 'empty')
  assert.equal(w.resilience.stats.memoryRoutes, undefined)
})

test('Search notes survive replay with closed energy and meat ledgers', () => {
  const w = annualIsland(6648,'resilient')
  w.resilience.searchMemory = true
  for (let h=0; h<36; h++) tick(w)
  const copy = hydrate(JSON.parse(JSON.stringify(w)))
  for (let h=0; h<24; h++) {
    tick(w)
    tick(copy)
  }
  const notes = world => world.animals.filter(a => a.kind === 7).map(a => a.searchNotes)
  assert.ok(notes(w).some(n => n?.length))
  assert.deepEqual(notes(w), notes(copy))
  assert.equal(w.resilience.stats.memoryRoutes, copy.resilience.stats.memoryRoutes)
  assert.deepEqual(w.links.wolves, copy.links.wolves)
  assert.ok(Math.abs(residual(w)) < 0.01)
  for (const key of Object.keys(w.packs.meat)) assert.equal(balance(w, key), 0)
})
