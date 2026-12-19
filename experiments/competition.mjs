import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { species } from '../src/species.js'

const records = readFileSync('docs/wolf-trials.ndjson', 'utf8').trim().split('\n').map(JSON.parse)
const seeds = [...new Set(records.map((r) => r.seed))]
const modes = ['legacy', 'packs', 'prey-capacity', 'inhabited', 'no-wolves']
assert.equal(records.length, seeds.length * modes.length)
const reports = seeds.map((seed) => {
  const histories = modes.map((mode) => records.find((r) => r.seed === seed && r.mode === mode).history)
  for (const [i, h] of histories.entries()) {
    assert.equal(h.length, i < 3 ? 51 : 26)
    assert.deepEqual(
      h[0].counts,
      species.map((s, k) => (i === 4 && k === 7 ? 0 : s.start)),
    )
    if (i === 2)
      assert.deepEqual(
        h[0].limits,
        species.map((s, k) => (k < 6 && k !== 3 ? s.capacity * 2 : s.capacity)),
      )
    let exposure = 0
    for (const [y, r] of h.entries()) {
      assert.equal(r.year, y)
      assert.equal(r.weather, histories[0][y].weather)
      assert.equal(
        r.counts[7],
        h[0].counts[7] + r.born - r.age - r.hunger - r.pupLosses - r.humanByKind[7],
      )
      assert.equal(
        r.humanHunts,
        r.humanByKind.reduce((a, b) => a + b),
      )
      for (const row of Object.values(r.meat || {}))
        assert.ok(row.created >= row.human + row.wolf + row.fox + row.spoiled)
      if (y) exposure += (r.people + h[y - 1].people) / 2
      r.exposure = exposure
    }
  }
  return {
    seed,
    comparisons: histories
      .slice(3)
      .map((h) =>
        h.map((r) => [
          r.delivered,
          r.exposure,
          r.people,
          r.counts[7],
          r.humanHunts,
          r.meat.wolf.human,
          r.meat.human.wolf,
          ...r.counts.slice(0, 6),
          ...r.humanByKind.slice(0, 6),
          ...r.kills.slice(0, 6),
          r.counts[9],
          r.humanByKind[9],
          r.kills[9],
        ]),
      ),
    wolves: histories.slice(0, 3).map((h) => h.map((r) => r.counts[7])),
  }
})
const template = readFileSync('experiments/competition.html', 'utf8')
assert.ok(template.includes('/*DATA*/null'))
writeFileSync('docs/competition.html', template.replace('/*DATA*/null', JSON.stringify(reports)))
