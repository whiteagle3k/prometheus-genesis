import { DAY, YEAR, tick } from './world.js'
import { hydrate } from './resources.js'
import { opening, moment, rainStep, front } from './natureWeather.js'
import { applyNature } from './natureDynamics.js'

export const firstHour = 239
export const horizon = 100 * YEAR
const season = YEAR / 4
export const startOf = index => index === 0 ? 240 : index * season
export const seasonIndex = hour => Math.floor(hour / season)
export const stops = index => index ? [0,6,12,23,34,47] : [0,10,18,23,42,47]
export const isDecision = hour => hour === firstHour || (hour < horizon - 1 && (hour + 1) % season === 0)
export const nextDecision = hour => Math.min(horizon - 1, startOf(seasonIndex(hour) + 1) - 1)
export function forecastKind(world) {
  const index = seasonIndex(world.time + 1)
  if (index === 0) return 'rain'
  if (index % 4 === 1) return index % 8 === 1 ? 'wind' : 'drought'
  if (index % 4 === 2) return index > 2 && front(world) ? 'rain' : 'river'
  return index % 4 === 3 ? 'cold' : 'spring'
}

// A bookmark is a short input tape. No user text, snapshots or unobserved
// outcomes cross the sandbox boundary. Never silently fill a missing choice.
export function readBookmark(input) {
  if (typeof input !== 'string' || input.length > 32000) return null
  let value
  try { value = JSON.parse(input) } catch { return null }
  if (!value || (value.v !== 1 && value.v !== 2)) return null
  const { v, hour, choices, person } = value
  if (!Number.isInteger(hour) || hour < firstHour || hour >= horizon ||
      !Number.isInteger(person) || person < 0 || person > 100000 ||
      !Array.isArray(choices) || choices.length !== (hour === firstHour ? 0 : seasonIndex(hour)+1) ||
      !choices.every(n => n === 0 || n === 1)) return null
  return { v, hour, person, choices }
}
function census(w) {
  const c = w.tribes[5]
  return {
    ...moment(w), people: w.people.filter(p => !p.died).length,
    plants: c.ledger.fruit, meat: c.ledger.meat, spoiled: c.ledger.spoiled,
    births: w.counts.births, deaths: w.counts.deaths,
    learned: w.innovation.lessons,
  }
}
function advance(w, event) {
  if (event.kind === 'rain' && w.time < event.start+47)
    rainStep(w,event, state => applyNature(state,null,tick))
  else applyNature(w, w.time < event.start+47 ? event : null, tick)
}

// One mutable live frontier. Reviewing always runs a separate, hydrated
// copy against the original decisions. Checkpoints are disposable.
export class NatureRun {
  constructor(bookmark = null) {
    // Keep an existing decision tape on its original rules, including
    // subsequent seasons. An untouched opening can use the new world.
    this.version = bookmark?.v === 1 && bookmark.choices.length ? 1 : 2
    this.latest = this.current = opening(6648, this.version === 2)
    this.person = 68
    this.history = []
    this.cache = new Map()
    this.memory = 0
    this.remember()
  }
  get reviewing() { return this.latest !== this.current }
  get canChoose() { return !this.reviewing && isDecision(this.current.time) }
  get entry() { return this.current.time > firstHour ? this.history[seasonIndex(this.current.time)] : null }
  get exhausted() { return this.current.time >= horizon - 1 || !this.current.tribes.some(c=>c.size) }
  bookmark() {
    return JSON.stringify({v:this.version, hour:this.latest.time, person:this.person,
      choices:this.history.map(event => Number(event.delay))})
  }
  remember() {
    const w = this.latest
    const copy = JSON.stringify(w)
    this.cache.set(w.time,copy)
    this.memory += copy.length
    while (this.cache.size > 2 && this.memory > 12000000) {
      const oldest = this.cache.keys()
      oldest.next() // Always keep the start of the story.
      const key = oldest.next().value
      this.memory -= this.cache.get(key).length
      this.cache.delete(key)
    }
  }
  step(delay = false) {
    if (this.exhausted || (delay && !this.canChoose)) return false
    const w = this.current
    if (this.reviewing && w.time+1 >= this.latest.time) {
      this.current = this.latest
      return true
    }
    const index = seasonIndex(w.time + 1)
    if (this.canChoose) {
      this.history.push({
        kind:forecastKind(w), start:w.time+1, index, delay, climate:w.climate.seed, before:census(w),
      })
    }
    const event = this.history[index]
    advance(w,event)
    if (!this.reviewing) {
      const elapsed = w.time - event.start
      if (elapsed === 23) event.night = census(w)
      if (elapsed === 47) event.after = census(w)
      if (elapsed === 0 || elapsed === 47 || w.time % (4 * DAY) === DAY) this.remember()
    }
    return true
  }
  // Returns the destination for a time-sliced rebuild with step().
  seek(at) {
    if (!Number.isFinite(at)) throw Error('Invalid Nature hour')
    const target = Math.max(firstHour,Math.min(this.latest.time,Math.round(at)))
    if (target === this.latest.time) this.current = this.latest
    else {
      let best = firstHour
      for (const hour of this.cache.keys()) if (hour <= target) best = hour
      if (this.current.time > target || this.current.time < best)
        this.current = hydrate(JSON.parse(this.cache.get(best)))
    }
    return target
  }
}
