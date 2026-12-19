import { create, tick, YEAR } from '../src/world.js'
import { dist } from '../src/island.js'

const [seed = '731', limit = '150'] = process.argv.slice(2)
const w = create(+seed)
const log = (type, fields) => console.log(JSON.stringify({ time: w.time, type, ...fields }))
let deaths = 0,
  previous = [null, null]
const recent = []
for (let h = 0; h < +limit * YEAR; h++) {
  tick(w)
  const alive = w.people.filter((a) => !a.died)
  if (!alive.length && w.counts.deaths === deaths) break
  for (const a of alive) {
    const queue = (recent[a.id] ??= [])
    queue.push({
      action: a.action,
      x: Math.round(a.x),
      z: Math.round(a.z),
      thirst: a.thirst,
      store: w.tribes[a.tribe].water,
    })
    if (queue.length > 48) queue.shift()
  }
  if (w.counts.deaths !== deaths) {
    for (const a of w.people)
      if (a.died === w.time) {
        const c = w.tribes[a.tribe]
        const actions = {}
        for (const { action: key } of recent[a.id] || []) actions[key] = (actions[key] || 0) + 1
        log('death', {
          id: a.id,
          group: a.tribe,
          name: a.name,
          age: Math.floor((w.time - a.born) / YEAR),
          reason: a.reason,
          hunger: a.hunger,
          thirst: a.thirst,
          store: [c.food, c.water, c.wood],
          distance: +dist(a, c).toFixed(2),
          action: recent[a.id]?.at(-1)?.action,
          actions,
          positions: new Set(recent[a.id]?.map((s) => s.x + ',' + s.z)).size,
          alwaysStocked: recent[a.id]?.every((s) => s.store > 0),
          trail:
            a.reason === 'Thirst'
              ? recent[a.id]?.slice(-12).map((s) => [s.action, s.x, s.z])
              : undefined,
          trip: !!(a.trek || a.returning),
          injury: a.memory.find((e) => /attack|strike|clash|fall|slip/i.test(e.text))?.text,
        })
      }
    deaths = w.counts.deaths
  }
  if (w.time % 24 === 0) {
    for (const i of w.tribes.keys()) {
      const members = alive.filter((p) => p.tribe === i)
      const eligible = (p, sex, upper) =>
        p.sex === sex && w.time - p.born >= 18 * YEAR && w.time - p.born < upper * YEAR
      const females = members.filter((p) => eligible(p, 1, 40))
      const males = members.filter((p) => eligible(p, 0, 54))
      const pairs = females.reduce(
        (sum, p) =>
          sum +
          males.filter(
            (q) =>
              !p.parents.includes(q.id) &&
              !q.parents.includes(p.id) &&
              !p.parents.some((id) => q.parents.includes(id)),
          ).length,
        0,
      )
      const now = [
        members.length,
        females.length,
        males.length,
        pairs,
        members.filter((p) => p.due).length,
      ]
      if (now.join() !== previous[i]) {
        log('pool', { group: i, now })
        previous[i] = now.join()
      }
    }
  }
  if (!alive.length) break
}
