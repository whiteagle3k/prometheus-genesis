import { compare, census } from './experiments.js'
import { Timeline } from './timeline.js'
import { yearHours, DAY } from './species.js'

export const pairCounts = [1, 5, 10]
export const flows = ['births', 'deaths', 'hunts', 'hungryDays', 'campDays', 'meat','attempts','prototypes','applications']
const schema = 'evosim-pairs/1'
export function readings(point, initial) {
  const values = { ...point }
  for (const field of flows) values[field] -= initial[field]
  return values
}

// Keep the playable fork, and only the measurements from the resampled pairs.
// The weather stream, when present, stays at the same state across all pairs.
export function study(source, id, duration, count = 1) {
  if (!pairCounts.includes(count)) throw new Error('Invalid pair count')
  const primary = compare(source, id, duration)
  const start = structuredClone(source.current)
  const pairs = []
  let active = primary
  let seed = start.seed
  return {
    primary,
    pairs,
    count,
    get done() {
      return pairs.length === count
    },
    get elapsed() {
      return pairs.length * duration + (active?.elapsed ?? 0)
    },
    branchesForStep() {
      if (this.done) return []
      if (!active) {
        seed = (seed + 0x9e3779b9) >>> 0
        const base = Timeline.restore(start, seed)
        active = compare(base, id, duration)
      }
      return active.branches
    },
    step(budget = 12) {
      if (!this.branchesForStep().length) return
      active.step(budget)
      if (!active.done) return
      const samples = active.samples.map((row, i) => ({
        hour: primary.start + Math.round((i * duration) / (active.samples.length - 1)),
        values: row.map((c) => readings(c, primary.initial)),
      }))
      pairs.push({ seed, samples })
      active = null
    },
    record() {
      if (!this.done) throw new Error('Study still in progress')
      return structuredClone({
        schema,
        id,
        duration,
        count,
        yearHours: yearHours(start),
        dayHours: DAY,
        flows,
        world: start,
        pairs,
      })
    },
  }
}

export function pairedStats(pairs, key) {
  const values = pairs
    .map((p) => {
      const [a, b] = p.samples.at(-1).values
      return b[key] - a[key]
    })
    .sort((a, b) => a - b)
  const n = values.length
  return {
    median: (values[(n - 1) >> 1] + values[n >> 1]) / 2,
    low: values[0],
    high: values.at(-1),
    lower: values.filter((v) => v < 0).length,
    same: values.filter((v) => v === 0).length,
    higher: values.filter((v) => v > 0).length,
  }
}
export function csv(record) {
  const columns = Object.keys(census(record.world))
  const rows = [
    [
      'world_seed',
      'fork_hour',
      'change',
      'duration_hours',
      'pair',
      'pair_seed',
      'branch',
      'hour',
      ...columns,
    ],
  ]
  for (const [i, pair] of record.pairs.entries())
    for (const { hour, values } of pair.samples)
      for (const [j, row] of values.entries())
        rows.push([
          record.world.origin,
          record.world.time,
          record.id,
          record.duration,
          i + 1,
          pair.seed,
          j ? 'B' : 'A',
          hour,
          ...columns.map((k) => row[k]),
        ])
  return rows.map((row) => row.join(',')).join('\n') + '\n'
}
export function repeat(record) {
  if (record.schema !== schema || record.world.time !== record.pairs[0].samples[0].hour)
    throw new Error('Unsupported study')
  const result = study(Timeline.restore(record.world), record.id, record.duration, record.count)
  while (!result.done) result.step(Infinity)
  return result.record()
}
