// The demographic ledger can be rebuilt even when the rolling log has
// discarded the original message. Keep extra day-to-day reports outside
// the world so that replay, branches and simulation hashes are unchanged.
import { DAY, month, yearHours } from './species.js'
import { hungerKcal, totalKcal } from './nutrition.js'

export function shiftMonth(w, at, direction) {
  // March is month one of a model year. Old worlds use four-day months.
  if (!Number.isInteger(direction) || !direction || !Number.isFinite(at))
    throw new RangeError('Invalid calendar jump')
  if (yearHours(w) !== 365 * DAY) return at + (direction * yearHours(w)) / 12
  const first = (t) => {
    while (month(t - DAY, w) === month(t, w)) t -= DAY
    return t
  }
  const start = first(at)
  let next = start
  for (let i = 0; i < Math.abs(direction); i++) {
    if (direction < 0) next = first(next - DAY)
    else {
      const current = month(next, w)
      while (month(next, w) === current) next += DAY
    }
  }
  let end = next
  while (month(end + DAY, w) === month(next, w)) end += DAY
  return Math.min(end, next + at - start)
}

export function resources(w) {
  let living = 0,
    deficit = 0,
    hungry = 0,
    food = 0,
    camps = 0,
    animals = 0
  for (const p of w.people)
    if (!p.died) {
      living++
      deficit += Math.max(0, p.hunger) * hungerKcal
      if (p.hunger > 95) hungry++
    }
  for (const a of w.animals) if (!a.dead) animals++
  for (const c of w.tribes)
    if (c.size) {
      camps++
      food += c.diet ? totalKcal(c.diet.stock) : c.food
    }
  return {
    living,
    camps,
    animals,
    food: Math.floor(food),
    hungry,
    deficit: w.nutrition ? Math.round(deficit) : null,
  }
}

// A calendar month of net changes for the map pins. A seasonal move
// changes the camp's location, never its population.
export function campDeltas(w, start) {
  const since = Math.max(start, shiftMonth(w, w.time, -1))
  const net = w.tribes.map(() => 0)
  for (const p of w.people) {
    if (p.died > since) net[p.tribe]--
    if (p.born > since && !p.external) net[p.birthCamp ?? p.tribe]++
    if (
      p.external &&
      p.moved > since &&
      !w.movements.some((m) => m.ids.includes(p.id) && m.from !== m.to)
    )
      net[p.tribe]++
  }
  for (let i = w.movements.length - 1; i >= 0; i--) {
    const m = w.movements[i]
    if (m.at <= since) break
    if (m.from === m.to || m.to == null) continue
    net[m.from] -= m.ids.length
    net[m.to] += m.ids.length
  }
  return net
}

const journals = new WeakMap()
const recentStores = new WeakMap()
function sample(c, at) {
  return {
    at,
    food: c.diet ? totalKcal(c.diet.stock) : Math.floor(c.food),
    water: Math.floor(c.water),
  }
}
export function archive(t, saved = [], batch = null) {
  if (t.reviewing) return
  const w = t.latest
  let log = batch ?? journals.get(t)
  if (!log) {
    log = saved.slice(-1200)
    journals.set(t, log)
  }
  if (!recentStores.has(t)) recentStores.set(t, [])
  const stores = recentStores.get(t)
  const prior = stores[w.time % DAY]
  stores[w.time % DAY] = w.tribes.map((c) => sample(c, w.time))
  if (w.events[0]?.at !== w.time || log.at(-1)?.at === w.time) return
  for (const e of w.events) {
    if (e.at !== w.time) break
    if (e.type === 'death') {
      const before = prior?.[e.tribe]
      log.push({
        ...e,
        stocks: [before?.at === w.time - DAY ? before : null, stores[w.time % DAY][e.tribe]],
      })
    } else if (e.type === 'cooperation') {
      // Only link hunters when the successful party is unambiguous.
      const party = w.people.filter((p) =>
        p.memory?.some(
          (m) =>
            m.at === e.at &&
            m.text.startsWith('Successful hunt · ') &&
            e.text.endsWith(m.text.slice('Successful hunt · '.length).toLowerCase()),
        ),
      )
      const count = Number(/ and (\d+) others · hunted /.exec(e.text)?.[1]) + 1
      log.push(
        party.length === count && party.some((p) => p.id === e.id)
          ? { ...e, party: party.map((p) => p.id) }
          : e,
      )
    } else log.push(e)
  }
  for (const e of w.relations?.history || []) {
    if (e.at !== w.time) break
    log.push(e)
  }
  if (!batch && log.length > 1400) log.splice(0, log.length - 1200)
}
export function installArchive(t,events){
  journals.set(t,events.slice(-1200))
}
export function archived(t, at) {
  return (journals.get(t) || []).filter((e) => e.at <= at).slice(-1200)
}

const unique = (ids) => [...new Set(ids.filter(Number.isInteger))]
const key = (e) => [e.at, e.id, e.tribe, e.type, e.text].join('|')
export function records(w, start, reports = [], person = null) {
  const rows = [],
    moves = new Map(),
    logged = new Map()
  const add = (e, ids, camps) => {
    if (e.at < start || e.at > w.time) return
    rows.push({ ...e, ids: unique(ids), camps: unique(camps) })
  }
  for (const m of w.movements || []) {
    add({ ...m, type: m.kind, id: m.ids[0], tribe: m.to ?? m.from }, m.ids, [m.from, m.to])
    if (m.from === m.to || m.to == null) continue
    for (const id of m.ids) {
      if (!moves.has(id)) moves.set(id, [])
      moves.get(id).push(m)
    }
  }
  // An encounter can be logged only against the aggressor. Find the
  // other participant's home at that hour, before any later moves.
  const home = (id, at) => moves.get(id)?.find((m) => m.at > at)?.from ?? w.people[id]?.tribe
  const losses = new Map(reports.filter((e) => e.type === 'death').map((e) => [e.id, e.stocks]))
  for (const p of w.people) {
    if (p.born > start && !p.external) {
      const tribe = p.birthCamp ?? home(p.id, p.born)
      add({ type: 'birth', at: p.born, id: p.id, tribe }, [p.id, ...p.parents], [tribe])
    }
    if (p.died != null)
      add(
        { type: 'death', at: p.died, id: p.id, tribe: p.tribe, stocks: losses.get(p.id) },
        [p.id],
        [p.tribe],
      )
    if (p.external) {
      // The first arrival is at an adult age. Never count that as a birth.
      const firstMove = moves.get(p.id)?.[0]
      const entry =
        w.events.find(
          (e) => e.type === 'migration' && e.id === p.id && e.at < (firstMove?.at ?? Infinity),
        ) ??
        reports.find(
          (e) => e.type === 'migration' && e.id === p.id && e.at < (firstMove?.at ?? Infinity),
        )
      const at = entry?.at ?? (!firstMove ? p.moved : null)
      if (at != null) {
        const tribe = firstMove?.from ?? p.tribe
        add({ type: 'arrival', at, id: p.id, tribe }, [p.id], [tribe])
      }
    }
  }
  for (const e of [...w.milestones, ...w.events, ...reports, ...(w.relations?.history || [])]) {
    if (['birth', 'death', 'migration', 'founding', 'abandonment'].includes(e.type)) continue
    if (!logged.has(key(e)) || e.peer != null || e.party) logged.set(key(e), e)
  }
  for (const e of logged.values())
    add(
      e,
      [e.id, e.peer, ...(e.party || [])],
      [
        e.tribe,
        e.peer == null ? null : home(e.peer, e.at),
        ...(e.party || []).map((id) => home(id, e.at)),
      ],
    )
  if (person != null) {
    for (const e of w.people[person]?.memory || []) {
      if (rows.some((r) => r.at === e.at && r.ids.includes(person) && e.text === r.text)) continue
      const tribe = home(person, e.at)
      add({ ...e, id: person, type: 'memory', tribe }, [person], [tribe])
    }
  }
  return rows.sort((a, b) => b.at - a.at)
}

export function change(e, camp) {
  if (camp != null && !e.camps.includes(camp)) return 0
  if (e.type === 'death') return -1
  if (e.type === 'birth' || e.type === 'arrival') return 1
  if (camp == null || e.from === e.to || !e.ids.length) return 0
  return e.from === camp ? -e.ids.length : e.to === camp ? e.ids.length : 0
}

export function populationHistory(rows, camp, endSize, since) {
  let n = endSize
  const steps = [],
    counts = { birth: 0, death: 0, in: 0, out: 0 }
  for (const e of rows) {
    if (e.at <= since) break
    if (camp != null && !e.camps.includes(camp)) continue
    const delta = change(e, camp)
    if (!delta) continue
    const category = ['birth', 'death'].includes(e.type) ? e.type : delta > 0 ? 'in' : 'out'
    counts[category] += Math.abs(delta)
    if (steps.at(-1)?.at !== e.at) steps.push({ at: e.at, before: n, after: n, events: [] })
    const step = steps.at(-1)
    step.events.push(e)
    step.before = n -= delta
  }
  // Use a sliding day, so a group of deaths across midnight appears
  // together. If the drop is tied, show the most recent one.
  let loss = null,
    oldest = 0
  for (let i = 0; i < steps.length; i++) {
    oldest = Math.max(i, oldest)
    while (oldest + 1 < steps.length && steps[i].at - steps[oldest + 1].at < DAY) oldest++
    const { at, after } = steps[i]
    const before = steps[oldest].before
    if (before - after > (loss ? loss.before - loss.after : 0))
      loss = { at, before, after, events: steps.slice(i, oldest + 1).flatMap((s) => s.events) }
  }
  return { counts, steps, initial: n, loss }
}

// Links express shared participants or proximity, never inferred causes.
export function nearby(rows, event) {
  const linked = (e) => e.ids.some((id) => event.ids.includes(id))
  const candidates = rows.filter(
    (e) =>
      e !== event &&
      (linked(e) ||
        (Math.abs(e.at - event.at) <= DAY && e.camps.some((c) => event.camps.includes(c)))),
  )
  // A second death in the same camp that morning is more useful than
  // an old meeting involving the same person.
  const priority = (e) =>
    (Math.abs(e.at - event.at) <= DAY ? 4 : 0) + (e.type === event.type ? 2 : 0) + Number(linked(e))
  const rank = (a, b) =>
    priority(b) - priority(a) || Math.abs(a.at - event.at) - Math.abs(b.at - event.at)
  return [
    candidates.filter((e) => e.at < event.at),
    candidates.filter((e) => e.at === event.at),
    candidates.filter((e) => e.at > event.at),
  ].flatMap((group) => group.sort(rank).slice(0, 3))
}
