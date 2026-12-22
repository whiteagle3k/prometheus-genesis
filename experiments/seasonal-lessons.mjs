// Read-only follow-up on seasonal memories. A lesson followed by a harvest
// at the same site can also reflect an independent rediscovery.
import assert from 'node:assert/strict'
import { annualIsland, studySeeds } from '../src/annualPersistence.js'
import { age, tick } from '../src/world.js'
import { DAY, yearHours } from '../src/species.js'
import { energyBalance } from '../src/nutrition.js'

const seeds = process.argv.length > 2 ? process.argv.slice(2).map(Number) : studySeeds
for (const seed of seeds) {
  assert.ok(studySeeds.includes(seed))
  const w = annualIsland(seed, 'seasonal')
  const observed = new WeakSet(), active = new Set()
  const counts = { lessons:0, childLessons:0, eligible:0, childrenEligible:0,
    sameSite:0, childrenSameSite:0, diedBefore12:0, lostBefore12:0, stillYoung:0 }
  const end = w.time + 10 * yearHours(w)
  while (w.time < end) {
    tick(w)
    if (w.time % DAY) continue
    // Lessons are copied at midnight once per week. Keep the original note
    // identity to distinguish refresh, expiry and a later independent lesson.
    if (!(w.time % (7*DAY))) for (const p of w.people) {
      if (!p.seasonalSites) continue
      for (const sites of p.seasonalSites) for (const site of sites) {
        if (!site.taught || observed.has(site)) continue
        observed.add(site)
        const child = age(w,p) < 12
        if (child) counts.childLessons++
        counts.lessons++
        active.add({p,site,child,eligible:false,at:w.time})
      }
    }
    for (const lesson of active) {
      const {p,site,child} = lesson
      const record = p.seasonalSites[site.quarter].find(s=>s.uid===site.uid && s.kind===site.kind)
      // We count eligibility only on days with a living recipient who
      // still has the note, or who has replaced it with a personal harvest.
      const direct = record && !record.taught && record.seen > lesson.at
      if (!lesson.eligible && age(w,p)>=12 && (direct || (!p.died && record===site))) {
        lesson.eligible = true
        counts.eligible++
        if (child) counts.childrenEligible++
      }
      if (!p.died && record===site) continue
      if (direct) {
        counts.sameSite++
        if (child) counts.childrenSameSite++
      } else if (child && !lesson.eligible) {
        if (p.died) counts.diedBefore12++
        else counts.lostBefore12++
      }
      active.delete(lesson)
    }
  }
  for (const lesson of active) if (lesson.child && !lesson.eligible) counts.stillYoung++
  const stats = w.foraging.stats
  assert.equal(energyBalance(w),0)
  assert.equal(counts.lessons,stats.lessons)
  assert.equal(counts.childLessons,stats.childLessons)
  assert.equal(counts.childLessons,counts.childrenEligible+counts.diedBefore12+counts.lostBefore12+counts.stillYoung)
  console.log(JSON.stringify({ seed, year:10, ...counts, taughtVisits:stats.taughtVisits??0,
    seasonalVisits:stats.seasonalVisits??0, people:w.people.length-w.counts.deaths,
    births:w.counts.births,hunts:w.counts.hunts,harvestKcal:stats.harvestKcal }))
}
