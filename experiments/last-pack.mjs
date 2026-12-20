import { create, tick } from '../src/world.js'
import { pantry } from '../src/nutrition.js'
import { dist } from '../src/island.js'
import { edibleKg } from '../src/calibration.js'
import assert from 'node:assert/strict'
const [name, n] = process.argv.slice(2)
const seed = Number(n),
  connections = { wild: 'packs', growthWild: 'growth' }[name]
assert.ok(connections)
const w = create(seed, 12, {
  connections,
  adaptation: 'regional',
  cycle: 'full',
  demography: true,
  climate: true,
  specialize: true,
  innovation: true,
})
w.people = []
w.nutrition.initial = 0
for (const c of w.tribes) {
  c.food = c.fire = c.wood = c.water = c.size = 0
  c.diet = pantry(c.diet)
}
const trails = new Map()
let total = 0
for (let day = 1; day <= 3650; day++) {
  const before = w.animals.filter((a) => a.kind === 7 && !a.dead)
  if (!before.length) break
  const groups = new Map()
  for (const a of before) {
    if (!groups.has(a.pack)) groups.set(a.pack, [])
    groups.get(a.pack).push(a)
  }
  const prey = w.animals.filter((a) => a.kind < 2 && !a.dead)
  const active = []
  for (const [id, members] of groups) {
    const adult = members.find((a) => a.adult(w.time)) ?? members[0]
    const near = prey.filter((a) => dist(a, adult) < 13)
    const supply = near.reduce((s, a) => s + edibleKg(w, a), 0)
    if (!trails.has(id)) trails.set(id, [])
    const line = {
      day,
      n: members.length,
      prey: prey.length,
      near: near.length,
      kg: Math.round(supply),
      fed: 0,
      adultHours: 0,
      inRange: 0,
      withinTerritory: 0,
      attempts: 0,
      kills: 0,
    }
    const trail = trails.get(id)
    trail.push(line)
    if (trail.length > 14) trail.shift()
    active.push([id, line])
  }
  for (let i = 0; i < 24; i++) {
    const meals = new Map(
      w.animals.filter((a) => a.kind === 7 && !a.dead).map((a) => [a.uid, a.meal || 0]),
    )
    // Sample one hunter of yearling age or older per pack-hour before movement.
    const sampled = new Set()
    for (const a of w.animals) {
      if (
        a.kind !== 7 ||
        a.dead ||
        w.time - a.born < 8760 ||
        sampled.has(a.pack) ||
        !trails.has(a.pack)
      )
        continue
      sampled.add(a.pack)
      const row = trails.get(a.pack).at(-1)
      row.adultHours++
      const reach = 48 + 45 * (1 - a.condition)
      const center = w.ranges.packs[a.pack].center
      let close = false
      for (const b of w.animals) {
        if (b.dead || b.kind >= 2 || b.evade > w.time || dist(a, b) > 45) continue
        close = true
        if (dist(center, b) <= reach) {
          row.withinTerritory++
          break
        }
      }
      if (close) row.inRange++
    }
    tick(w)
    for (const [id, line] of active) {
      const result = w.foodWeb.outcomes?.[id]
      if (result?.at === w.time) {
        line.attempts++
        if (result.caught) line.kills++
      }
    }
    for (const a of w.animals)
      if (a.kind === 7 && !a.dead) {
        const delta = (a.meal || 0) - (w.time % 24 === 0 ? 0 : meals.get(a.uid) || 0)
        total += delta
        if (trails.has(a.pack)) trails.get(a.pack).at(-1).fed += delta
      }
  }
  const next = w.animals.filter((a) => a.kind === 7 && !a.dead)
  for (const [id] of active)
    if (!next.some((a) => a.pack === id)) {
      const trail = trails.get(id)
      console.log(JSON.stringify({ name, seed, id, day, total, last: !next.length, trail }))
      trails.delete(id)
    }
}

assert.equal(
  total,
  Object.values(w.packs.meat).reduce((sum, m) => sum + m.wolf, 0),
)
