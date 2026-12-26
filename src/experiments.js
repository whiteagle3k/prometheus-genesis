import { totalKcal } from './nutrition.js'
import { cycle, capacity, inspect, eligible, rewards } from './rewards.js'
import { attachHistory, fates, price, proposal } from './heroes.js'
import { Timeline } from './timeline.js'
import { DAY, YEAR, yearHours } from './species.js'

import {interventions} from './inventionTrial.js'
export const choices = {
  ...interventions,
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
  storage: { name: 'Slower spoilage only', text: 'Food spoilage rate −50%', spoil: 0.5 },
  refill: { name: 'Less spring water only', text: 'Spring refill −20%', water: 0.8 },
  lean: { name: 'Lean year', text: 'Plant regrowth −50%', growth: 0.5 },
  rich: { name: 'Fruit boom', text: 'Plant regrowth +50%', growth: 1.5 },
  identical: { name: 'Repeat the control', text: 'Keep every setting unchanged' },
}
export const gameChoices = ['fruit', 'water', 'dry']
export const durations = [DAY, 12 * DAY, YEAR, 5 * YEAR]
export const allowance = 10
const key = (id) => 'genesis-challenge-v1-' + id
export function durationsFor(w) {
  const hours = yearHours(w)
  return [DAY, hours / 4, hours, 5 * hours]
}
function change(at, id, w) {
  const { name, text, ...factors } = choices[id]
  return { id, ...factors, until: at + yearHours(w) }
}

// A local game has one append-only history across its manual saves. A save
// from before a decision replays that decision at the same hour.
export function beginGame(t, id, storage) {
  storage.setItem(key(id), '{}')
  t.origin.gameId = id
  startEarning(t, storage)
}
export function reconnect(t, storage) {
  if (!t.origin.gameId) return
  attachHistory(t)
  const raw = storage.getItem(key(t.origin.gameId))
  if (raw == null) throw new Error('The local decision history is unavailable.')
  const { income = {}, ...log } = JSON.parse(raw)
  for (const [key, item] of Object.entries(t.origin.income ?? {}))
    if (JSON.stringify(income[key]) !== JSON.stringify(item))
      throw new Error('Decision history does not match this save.')
  for (const [at, item] of Object.entries(t.origin.choices ?? {})) {
    if (JSON.stringify(log[at]) !== JSON.stringify(item))
      throw new Error('Decision history does not match this save.')
  }
  t.origin.choices = log
  t.origin.income = income
  startEarning(t, storage)
  t.applyEdits(t.latest)
}
function ledger(choices = {}, income = {}) {
  return JSON.stringify(Object.keys(income).length ? { ...choices, income } : choices)
}
function verify(t, storage) {
  if (storage.getItem(key(t.origin.gameId)) !== ledger(t.origin.choices, t.origin.income))
    throw new Error('Decision history changed. Reload the latest save.')
}
const accounts = new WeakMap()
function startEarning(t, storage) {
  attachHistory(t)
  const account = { storage }
  accounts.set(t, account)
  if (t.paysRewards) return
  t.paysRewards = true
  const advance = t.advance.bind(t)
  t.advance = () => {
    t.awards = []
    const prior = inspect(t)
    const reached = advance()
    if (prior) earn(t, prior)
    return reached
  }
}
function earn(t, prior) {
  const { storage } = accounts.get(t)
  const at = t.latest.time,
    { choices = {}, income = {} } = t.origin
  if (at <= Math.max(0, ...Object.keys(choices).map(Number), ...Object.values(income).map((r) => r.at)))
    return
  const available = capacity - balance(t)
  if (available <= 0) return
  let room = available
  const next = { ...income }
  for (const [id, person] of Object.entries(eligible(t.latest, prior))) {
    const bucket = cycle(id, at, t.latest)
    if (!room || income[bucket]) continue
    const amount = Math.min(room, rewards[id].amount)
    next[bucket] = { at, id, person, amount }
    t.awards.push(next[bucket])
    room -= amount
  }
  if (!t.awards.length) return
  try {
    verify(t, storage)
    storage.setItem(key(t.origin.gameId), ledger(choices, next))
    t.origin.income = next
  } catch {
    t.awards = []
    t.rewardWarning = true
  }
}
export function balance(t) {
  const earned = Object.values(t.origin.income ?? {}).reduce((sum, r) => sum + r.amount, 0)
  return (
    allowance +
    earned -
    Object.values(t.origin.choices ?? {}).reduce((sum, item) => sum + price(item.id), 0)
  )
}
export function restriction(t) {
  if (t.reviewing || t.pending) return 'Return to the latest hour to decide.'
  if (balance(t) <= 0) return 'Not enough crystals.'
  const last = Math.max(-1, ...Object.keys(t.origin.choices ?? {}).map(Number))
  if (Object.values(t.origin.income ?? {}).some((r) => r.at > t.latest.time))
    return 'Continue to replay your earlier decisions first.'
  if (last > t.latest.time) return 'Continue to replay your earlier decisions first.'
  if (last === t.latest.time) return 'You have already made a choice this hour.'
  return ''
}
export function commitDecision(t, id, storage, target) {
  const personal = Object.hasOwn(fates, id)
  if (!t.origin.gameId || (!gameChoices.includes(id) && !personal)) throw new Error('Invalid decision')
  const error = restriction(t)
  if (error) throw new Error(error)
  if (balance(t) < price(id)) throw new Error('Not enough crystals.')
  const k = key(t.origin.gameId),
    prior = t.origin.choices ?? {}
  verify(t, storage)
  const at = t.current.time,
    item = personal ? proposal(t.current, id, target) : change(at, id, t.current)
  if (!item) throw new Error('Unavailable for this target.')
  attachHistory(t)
  storage.setItem(k, ledger({ ...prior, [at]: item }, t.origin.income))
  t.choose(item)
}
export function census(w) {
  const alive = w.people.filter((p) => !p.died)
  const occupied = new Set(alive.map((p) => p.tribe))
  const active = w.tribes.filter((c) => occupied.has(c.id))
  return {
    people: alive.length,
    prototypes:w.workshop?.adoptions??0, attempts:w.workshop?.attempts??0, applications:w.workshop?.uses??0,
    camps: occupied.size,
    hungry: alive.filter((p) => p.hunger > 95).length,
    food: Math.floor(active.reduce((sum, c) => sum + (c.diet ? totalKcal(c.diet.stock) : c.food), 0)),
    water: Math.floor(active.reduce((sum, c) => sum + c.water, 0)),
    animals: w.animals.filter((a) => !a.dead).length,
    births: w.counts.births,
    deaths: w.counts.deaths,
    hunts: w.counts.hunts,
    hungryDays: w.tribes.reduce((sum, c) => sum + c.ledger.hungryDays, 0),
    campDays: w.tribes.reduce((sum, c) => sum + c.ledger.monitored, 0),
    meat: w.tribes.reduce((sum, c) => sum + (c.diet ? c.diet.delivered[1] : c.ledger.meat), 0),
  }
}

// Both copies keep the original random state. Different decisions can later
// consume different random draws. No changes are made to the source timeline.
export function compare(source, id, duration) {
  if (
    source.origin.gameId ||
    source.pending ||
    !Object.hasOwn(choices, id) ||
    !durationsFor(source.current).includes(duration)
  )
    throw new Error('Invalid comparison')
  const snapshot = source.snapshot(true),
    start = snapshot.time
  const branches = [Timeline.restore(snapshot), Timeline.restore(snapshot)].map(attachHistory)
  if (id !== 'identical') branches[1].choose(change(start, id, source.current))
  const initial = census(source.current)
  const samples = [[initial, initial]]
  // Quarter-years include a partial day. Round each sample to the same hour as the study export.
  const intervals = duration === DAY ? DAY : Math.min(120, Math.ceil(duration / DAY))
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
        if (elapsed === Math.round((samples.length * duration) / intervals))
          samples.push(branches.map((t) => census(t.current)))
        if (performance.now() >= stop) break
      }
    },
  }
}
