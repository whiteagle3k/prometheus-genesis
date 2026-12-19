import { Timeline } from './timeline.js'
import { DAY, YEAR } from './species.js'

export const choices = {
  fruit: {
    name: 'Long growing season',
    text: 'Plant regrowth +50% · Spring refill −30%',
    growth: 1.5,
    water: 0.7,
  },
  water: {
    name: 'More groundwater',
    text: 'Spring refill +50% · Plant regrowth −25%',
    water: 1.5,
    growth: 0.75,
  },
  dry: {
    name: 'Dry storage',
    text: 'Food spoilage rate −50% · Spring refill −20%',
    spoil: 0.5,
    water: 0.8,
  },
  lean: { name: 'Lean year', text: 'Plant regrowth −50%', growth: 0.5 },
  rich: { name: 'Fruit boom', text: 'Plant regrowth +50%', growth: 1.5 },
  identical: { name: 'Repeat the control', text: 'Keep every setting unchanged' },
}
export const gameChoices = ['fruit', 'water', 'dry']
export const durations = [DAY, 12 * DAY, YEAR, 5 * YEAR]
export const allowance = 10
const key = (id) => 'genesis-challenge-v1-' + id
function change(at, id) {
  const { name, text, ...factors } = choices[id]
  return { id, ...factors, until: at + YEAR }
}

// A local game has one append-only history across its manual saves. A save
// from before a decision replays that decision at the same hour.
export function beginGame(t, id, storage) {
  storage.setItem(key(id), '{}')
  t.origin.gameId = id
}
export function reconnect(t, storage) {
  if (!t.origin.gameId) return
  const raw = storage.getItem(key(t.origin.gameId))
  if (raw == null) throw new Error('The local decision history is unavailable.')
  const log = JSON.parse(raw)
  for (const [at, item] of Object.entries(t.origin.choices ?? {})) {
    if (log[at]?.id !== item.id) throw new Error('Decision history does not match this save.')
  }
  t.origin.choices = log
  t.applyEdits(t.latest)
}
export function balance(t) {
  return allowance - Object.keys(t.origin.choices ?? {}).length
}
export function restriction(t) {
  if (t.reviewing || t.pending) return 'Return to the latest hour to decide.'
  if (balance(t) <= 0) return 'All ten crystals have been spent. You can keep observing.'
  const last = Math.max(-1, ...Object.keys(t.origin.choices ?? {}).map(Number))
  if (last > t.latest.time) return 'Continue to replay your earlier decisions first.'
  if (last === t.latest.time) return 'You have already made a choice this hour.'
  return ''
}
export function commitDecision(t, id, storage) {
  if (!t.origin.gameId || !gameChoices.includes(id)) throw new Error('Invalid decision')
  const error = restriction(t)
  if (error) throw new Error(error)
  const k = key(t.origin.gameId),
    prior = t.origin.choices ?? {}
  if (storage.getItem(k) !== JSON.stringify(prior))
    throw new Error('Decision history changed. Reload the latest save.')
  const at = t.current.time,
    item = change(at, id)
  storage.setItem(k, JSON.stringify({ ...prior, [at]: item }))
  t.choose(item)
}
export function census(w) {
  const alive = w.people.filter((p) => !p.died)
  return {
    people: alive.length,
    camps: new Set(alive.map((p) => p.tribe)).size,
    hungry: alive.filter((p) => p.hunger > 95).length,
    food: Math.floor(w.tribes.reduce((sum, c) => sum + c.food, 0)),
    water: Math.floor(w.tribes.reduce((sum, c) => sum + c.water, 0)),
    animals: w.animals.filter((a) => !a.dead).length,
    births: w.counts.births,
    deaths: w.counts.deaths,
    hunts: w.counts.hunts,
  }
}

// Both copies keep the original random state. Different decisions can later
// consume different random draws. No changes are made to the source timeline.
export function compare(source, id, duration) {
  if (
    source.origin.gameId ||
    source.pending ||
    !Object.hasOwn(choices, id) ||
    !durations.includes(duration)
  )
    throw new Error('Invalid comparison')
  const snapshot = source.snapshot(true),
    start = snapshot.time
  const branches = [Timeline.restore(snapshot), Timeline.restore(snapshot)]
  if (id !== 'identical') branches[1].choose(change(start, id))
  const initial = census(source.current)
  const samples = [[initial, initial]]
  const stride = duration === DAY ? 1 : Math.max(DAY, duration / 120)
  let elapsed = 0
  return {
    branches,
    samples,
    initial,
    start,
    duration,
    id,
    get elapsed() {
      return elapsed
    },
    get done() {
      return elapsed === duration
    },
    step(budget = 12) {
      const stop = performance.now() + budget
      while (elapsed < duration) {
        for (const t of branches) t.advance()
        elapsed++
        if (elapsed % stride === 0 || elapsed === duration)
          samples.push(branches.map((t) => census(t.current)))
        if (performance.now() >= stop) break
      }
    },
  }
}
