// Recompute an exported sandbox study with the local engine.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { repeat, csv } from '../src/study.js'

const record = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const variant = process.argv[3]
if (variant) {
  assert.ok(['storage', 'refill'].includes(variant) && record.id === 'dry')
  record.id = variant
}
const reproduced = repeat(record)
if (variant) {
  const controls = (pairs) =>
    pairs.map(({ seed, samples }) => ({
      seed,
      samples: samples.map(({ hour, values }) => [hour, values[0]]),
    }))
  assert.deepEqual(controls(reproduced.pairs), controls(record.pairs))
  console.error('Verified all control samples for', record.count, 'pair(s)')
} else {
  assert.deepEqual(reproduced.pairs, record.pairs)
  console.error('Verified every sampled hour for', record.count, 'pair(s)')
}
process.stdout.write(csv(reproduced))
