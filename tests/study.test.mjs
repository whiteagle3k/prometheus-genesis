import test from 'node:test'
import assert from 'node:assert/strict'
import { create, DAY } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { study, pairedStats, csv, repeat } from '../src/study.js'
import { compare } from '../src/experiments.js'

const fresh = () =>
  Timeline.fresh(
    create(731, 12, {
      climate: true,
      innovation: true,
      demography: true,
      specialize: true,
      trace: true,
      audit: true,
    }),
  )
test('A repeated study is isolated, reproducible from JSON, and keeps only the primary pair playable', () => {
  const t = fresh()
  for (let i = 0; i < 32; i++) t.advance()
  t.seek(15)
  while (t.pending) t.rebuild()
  const before = JSON.stringify(t.snapshot()),
    single = compare(t, 'lean', DAY)
  single.step(Infinity)
  const run = study(t, 'lean', DAY, 5)
  assert.throws(() => run.record())
  while (!run.done) run.step(10)
  assert.equal(run.elapsed, 5 * DAY)
  assert.equal(JSON.stringify(t.snapshot()), before)
  for (let i = 0; i < 2; i++)
    assert.equal(
      JSON.stringify(run.primary.branches[i].current),
      JSON.stringify(single.branches[i].current),
    )
  const log = JSON.parse(JSON.stringify(run.record()))
  assert.equal(new Set(log.pairs.map((p) => p.seed)).size, 5)
  assert.equal(log.world.time, 15)
  assert.deepEqual(repeat(log).pairs, log.pairs)
  const csvRows = csv(log).trim().split('\n')
  assert.equal(csvRows.length, 251)
  assert.equal(new Set(csvRows.map((row) => row.split(',').length)).size, 1)
  for (const p of log.pairs) {
    assert.equal(p.samples[0].values[0].births, 0)
    assert.equal(p.samples[0].values[0].meat, 0)
    assert.equal(p.samples.at(-1).hour, 39)
    assert.equal(p.samples.at(-1).values[0].campDays, 6)
  }
})
test('Matched controls agree at every sampled hour, including additional pairs', () => {
  const t = fresh(),
    run = study(t, 'identical', DAY, 5)
  while (!run.done) run.step(Infinity)
  for (const pair of run.pairs) for (const sample of pair.samples) assert.deepEqual(...sample.values)
  assert.deepEqual(pairedStats(run.pairs, 'food'), {
    low: 0,
    high: 0,
    median: 0,
    same: 5,
    higher: 0,
    lower: 0,
  })
  assert.throws(() => study(t, 'lean', DAY, 2))
  t.origin.gameId = 'challenge'
  assert.throws(() => study(t, 'lean', DAY, 5))
})
test('Summaries use within-pair differences and preserve ties', () => {
  const pairs = [
    [0, 1],
    [9, 9],
    [10, 8],
    [100, 103],
  ].map((v) => ({ samples: [{ values: v.map((food) => ({ food })) }] }))
  assert.deepEqual(pairedStats(pairs, 'food'), {
    low: -2,
    high: 3,
    median: 0.5,
    same: 1,
    higher: 2,
    lower: 1,
  })
})
test('Starting state is stable if the source advances before study completion or after export', () => {
  const t = fresh(),
    run = study(t, 'lean', DAY, 5)
  t.advance()
  while (!run.done) run.step(Infinity)
  const record = run.record()
  t.advance()
  assert.equal(record.world.time, 8)
  const saved = JSON.parse(JSON.stringify(record))
  assert.deepEqual(repeat(saved).pairs, record.pairs)
  record.world.time++
  assert.equal(run.record().world.time, 8)
})
test('A closed camp has no usable stock but retains its earlier deliveries', () => {
  const t = fresh(),
    w = t.current
  const c = w.tribes[0]
  for (const p of w.people) if (!p.tribe) p.died = w.time
  c.closed = w.time
  c.size = 0
  c.food = 179
  c.water = 109
  c.ledger.meat = 7
  const initial = study(t, 'lean', DAY).primary.initial
  assert.equal(initial.camps, 5)
  assert.equal(
    initial.food,
    w.tribes.slice(1).reduce((n, c) => n + c.food, 0),
  )
  assert.equal(
    initial.water,
    w.tribes.slice(1).reduce((n, c) => n + c.water, 0),
  )
  assert.equal(initial.meat, 7)
})

test('The two components of dry storage can be assigned separately in the sandbox', () => {
  const t = fresh()
  const b = (id) => compare(t, id, DAY).branches[1].current.conditions
  const bundle = b('dry')
  assert.deepEqual(b('storage'), { id: 'storage', spoil: bundle.spoil, until: bundle.until })
  assert.deepEqual(b('refill'), { id: 'refill', water: bundle.water, until: bundle.until })
  assert.equal(t.current.conditions, undefined)
})
