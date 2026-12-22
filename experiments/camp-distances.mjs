// Paired scenarios. Observe only completed hours. No new random draws.
import { create, tick } from '../src/world.js'
import { dist } from '../src/island.js'
import assert from 'node:assert/strict'

const watch = {
  audit:true, magic:true, cooperation:true, exchange:true, crystalCulture:true,
  trace:true, demography:true, specialize:true, innovation:true, climate:true,
}
const regional = {
  ...watch, cycle:'full', alliances:true, adaptation:'regional',
  connections:'wildlands', households:'generations',
}
const seeds = [6648, 731, 1131, 778, 741]
const days = Number(process.argv[2] ?? 10)
assert.ok(Number.isInteger(days) && days > 0)

function sample(rules, avoidCamps) {
  let visits = 0, fixes = 0, hunts = 0, near = 0, trips = 0, hours = 0, oneHour = 0
  for (const seed of seeds) {
    const w = create(seed,12,{...rules,avoidCamps})
    const loads = new Map()
    let kills = 0
    for (let i = 0; i < days * 24; i++) {
      const camps = w.tribes.filter(c => c.size && c.closed == null)
      const close = a => camps.some(c => dist(c,a) < 7)
      for (const a of w.animals) {
        if (a.dead) continue
        fixes++
        if (close(a)) visits++
      }
      const last = w.lastResource
      tick(w)
      // In the small Watch model human kills remain as depleted animals
      // until the next hour. Predator kills have already been removed.
      for (const site of w.carcasses) {
        if (site.uid <= last) continue
        if (site.origin ? site.origin !== 'human' : !w.animals.some(a => a.dead && a.uid === site.source)) continue
        kills++
        if (close(site)) near++
      }
      for (const p of w.people) {
        if (p.cargo === 'meat' && p.load > 0 && !p.died) {
          if (!loads.has(p)) loads.set(p,w.time)
        } else if (loads.has(p)) {
          if (p.action === 'home' && !p.load && !p.died) {
            const elapsed = w.time - loads.get(p)
            trips++
            hours += elapsed
            if (elapsed === 1) oneHour++
          }
          loads.delete(p)
        }
      }
    }
    assert.equal(kills,w.counts.hunts)
    hunts += kills
  }
  return {visits, fixes, near, hunts, trips, oneHour, meanHours:trips ? +(hours/trips).toFixed(2) : null}
}

console.log({days,seeds})
for (const [mode, rules] of Object.entries({watch,regional})) {
  for (const avoidCamps of [false,true]) console.log(mode, {avoidCamps,...sample(rules,avoidCamps)})
}
