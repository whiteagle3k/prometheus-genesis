// Observe hourly assignments without consuming simulation draws or changing decisions.
import assert from 'node:assert/strict'
import { species } from '../src/species.js'
import { create, age, tick, YEAR } from '../src/world.js'
import { defaultSetup } from '../src/scenarios.js'
import { subjects } from '../src/spotlight.js'

const seeds = process.argv.includes('--holdout')
  ? [112, 262, 402, 568, 772, 844, 944, 1146, 1252]
  : [731, 331, 6908, 19, 41, 83, 157, 307, 601]
// The audited choice retains the species even after a kill clears the target ID.
const prey = species.filter((s) => s.party).map((s) => s.name)
const names = new Map(prey.map((name) => ['In sight · ' + name.toLowerCase(), name]))
const counter = () => ({
  hours: 0,
  hunt: 0,
  forage: 0,
  fish: 0,
  success: 0,
  ungulate: 0,
  boar: 0,
  huntHours: Object.fromEntries(prey.map((name) => [name, 0])),
})
const rows = []
for (const seed of seeds) {
  const w = create(seed, 12, {
    audit: true,
    trace: true,
    setup: defaultSetup(),
    climate: true,
    demography: true,
    innovation: true,
    specialize: !process.argv.includes('--baseline'),
  })
  const focus = subjects(w)[0]
  const opening = w.people.filter((p) => p.action === 'hunt')
  const row = {
    seed,
    first: focus.name,
    opening: opening.length,
    womenAtStart: opening.filter((p) => p.sex).length,
    men: counter(),
    women: counter(),
    mothersUnderThree: counter(),
    pregnant: counter(),
  }
  if (seed === 731) row.firstDecision = focus.decision
  // Count each living adult's current task once per hour, including travel and waiting.
  for (let h = 0; h < 5 * YEAR; h++) {
    const mothers = new Set(
      w.people.filter((p) => !p.died && p.parents.length && age(w, p) < 3).map((p) => p.parents[0]),
    )
    for (const p of w.people) {
      if (p.died || age(w, p) < 18) continue
      const groups = [p.sex ? row.women : row.men]
      if (mothers.has(p.id)) groups.push(row.mothersUnderThree)
      if (p.due) groups.push(row.pregnant)
      for (const g of groups) {
        g.hours++
        if (['hunt', 'forage', 'fish'].includes(p.action)) g[p.action]++
        if (p.action === 'hunt') {
          const choice = p.decision.options[0]
          assert.equal(choice.goal, 'hunt')
          const name = names.get(choice.reason)
          assert.ok(name, choice.reason)
          g.huntHours[name]++
        }
        for (const e of p.memory) {
          if (e.at !== w.time) break
          if (!e.text.startsWith('Successful hunt · ')) continue
          g.success++
          if (/ · (Wild boar|Red deer|European bison|Moose|Alpine ibex)$/.test(e.text)) g.ungulate++
          if (e.text.endsWith(' · Wild boar')) g.boar++
        }
      }
    }
    tick(w)
  }
  rows.push(row)
}
const totals = {}
for (const name of ['men', 'women', 'mothersUnderThree', 'pregnant']) {
  const g = (totals[name] = counter())
  for (const row of rows) {
    const group = row[name]
    assert.equal(
      Object.values(group.huntHours).reduce((a, b) => a + b, 0),
      group.hunt,
    )
    for (const key in g) if (key !== 'huntHours') g[key] += group[key]
    for (const animal of prey) g.huntHours[animal] += group.huntHours[animal]
  }
}
console.log(JSON.stringify({ years: 5, totals, rows }, null, 2))
