import { create, DAY, season, tick } from './world.js'
import { dist, rand } from './island.js'
import { zoneFor } from './scenarios.js'
import { hydrate } from './resources.js'
import { seasonDays } from './species.js'

const watch = {
  audit: true, magic: true, cooperation: true, exchange: true, crystalCulture: true,
  trace: true, demography: true, specialize: true, innovation: true, climate: true,
}

// Forecast from the hour before midnight. The first draw belongs to the
// incoming season. Avoid New Year, which has an extra harvest draw.
export function front(w) {
  const cutoff = zoneFor(w).rain[season({ time: w.time + 1, yearDays: w.yearDays })]
  const forecast = { ...w.climate }
  const first = rand(forecast)
  const second = rand(forecast)
  return first < cutoff && second >= cutoff
}

export function moment(w) {
  const home = w.tribes[5]
  const spring = w.springs.find(s => !dist(s, w.tribes[2].spring))
  const activity = id => {
    const p = w.people[id]
    return [p.action, p.cargo, p.load]
  }
  return {
    hour: w.time, rain: w.weather, spring: spring.amount, fire: +home.fire.toFixed(1),
    wood: home.wood, fish: home.ledger.fish, food: home.food,
    islandFish: w.tribes.reduce((sum,c) => sum + c.ledger.fish, 0),
    islandFood: w.tribes.reduce((sum,c) => sum + c.food, 0),
    meiron: activity(68), bani: activity(69), yaram: activity(70),
  }
}

// The original First Rain experiment replays the pre-disturbance rules.
export function opening(seed, avoidCamps = false) {
  const w = create(seed, 12, { ...watch, avoidCamps })
  const end = DAY * (seasonDays(w) - 1)
  while (w.time < end - 1) {
    if (w.time % DAY === DAY - 1 && front(w)) return w
    tick(w)
  }
  return null
}

// Swap the two daily climate draws. We never replace the world RNG or
// alter the weather probabilities shared by other worlds. Only used away
// from the annual harvest draw, which also consumes the climate stream.
export function rainStep(w, event, advance = tick) {
  const offset = w.time + 1 - event.start
  if (!event.delay || (offset !== 0 && offset !== DAY)) return advance(w)
  const stream = { seed: event.climate }
  rand(stream)
  const second = stream.seed
  rand(stream)
  w.climate.seed = offset ? event.climate : second
  advance(w)
  if (w.climate.seed !== (offset ? second : stream.seed) || w.weather !== Number(!!offset))
    throw Error('Expected adjacent wet and dry days')
  w.climate.seed = offset ? stream.seed : second
}

export function* scenes(start, delay) {
  const w = hydrate(structuredClone(start))
  const event = { start: start.time + 1, delay, climate: start.climate.seed }
  for (let h = 0; h < 2 * DAY; h++) {
    rainStep(w, event)
    if ([0, 10, 18, 23].includes(h % DAY)) yield w
  }
}
