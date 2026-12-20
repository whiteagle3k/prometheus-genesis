import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { create, tick, YEAR } from '../src/world.js'
import { defaultSetup } from '../src/scenarios.js'
import { techniques } from '../src/innovation.js'

const check = readFileSync(new URL('../docs/work-century.ndjson', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .map((s) => JSON.parse(s))
  .filter((r) => r.seed === 1146 && r.work === 'revised')
for (const seed of [6648, 1146]) {
  const w = create(seed, 12, {
    setup: seed === 1146 ? defaultSetup() : null,
    specialize: true,
    demography: true,
    climate: true,
    innovation: true,
    audit: true,
    trace: true,
  })
  const lab = w.innovation
  for (let year = 0; year <= 100; year++) {
    if (year) for (let h = 0; h < YEAR; h++) tick(w)
    const live = w.people.filter((p) => !p.died)
    const skills = {}
    for (const id of Object.keys(techniques)) {
      if (!lab.first[id]) continue
      const holders = live.filter((p) => p.know?.[id])
      const prior = w.people.filter((p) => p.know?.[id])
      const last = holders.length ? null : prior.reduce((a, b) => (a.died > b.died ? a : b))
      const chains = holders.map((p) => {
        const ids = [p.id]
        let q = p
        while (q.know[id].teacher != null) {
          const teacher = w.people[q.know[id].teacher]
          assert.ok(teacher.know[id].at <= q.know[id].at && !ids.includes(teacher.id))
          ids.push(teacher.id)
          q = teacher
        }
        return ids.length - 1
      })
      const stats = lab.stats[id]
      assert.equal(prior.length, stats.discoveries + stats.lessons)
      skills[id] = {
        living: holders.length,
        origins: stats.discoveries,
        taught: stats.lessons,
        uses: stats.uses,
        camps: new Set(holders.map((p) => p.tribe)).size,
        depth: chains.length ? Math.max(...chains) : null,
        ...(last
          ? { last: { name: last.name, id: last.id, died: last.died, learned: last.know[id].at } }
          : {}),
      }
    }
    const words = {}
    for (const p of live)
      for (const [context, word] of Object.entries(p.words)) {
        const forms = (words[context] ??= {})
        forms[word.form] = (forms[word.form] ?? 0) + 1
      }
    for (const forms of Object.values(words))
      assert.ok(Object.values(forms).reduce((a, b) => a + b, 0) <= live.length)
    if (seed === 1146 && year) {
      const r = check[year - 1]
      assert.equal(live.length, r.people)
      assert.equal(lab.lessons, r.lessons)
      assert.equal(lab.uses, r.uses)
      assert.deepEqual(
        Object.keys(skills)
          .filter((k) => skills[k].living)
          .sort(),
        r.known,
      )
    }
    const signal = lab.signal
    console.log(
      JSON.stringify({
        seed,
        year,
        people: live.length,
        founders: live.filter((p) => p.generation === 1).length,
        users: live.filter((p) => Object.keys(p.words).length).length,
        signal: signal
          ? { form: signal.form, context: signal.context, by: w.people[signal.id].name, at: signal.at }
          : null,
        lessons: lab.lessons,
        skills,
        words,
      }),
    )
  }
  console.error('Verified', seed)
}
