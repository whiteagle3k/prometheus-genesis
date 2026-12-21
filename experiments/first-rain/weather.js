import { create, DAY, season, tick } from '../../src/world.js'
import { dist, rand } from '../../src/island.js'
import { zoneFor } from '../../src/scenarios.js'
import { hydrate } from '../../src/resources.js'
import { seasonDays } from '../../src/species.js'

const watch = {
  audit: true, magic: true, cooperation: true, exchange: true, crystalCulture: true,
  trace: true, demography: true, specialize: true, innovation: true, climate: true,
}

// Only consider two whole days of the same spring. During this interval the
// independent climate stream advances exactly once per day, at midnight.
function front(w) {
  const cutoff = zoneFor(w).rain[season(w)]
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

export function opening(seed) {
  const w = create(seed, 12, watch)
  const end = DAY * (seasonDays(w) - 1)
  while (w.time < end - 1) {
    if (w.time % DAY === DAY - 1 && front(w)) return w
    tick(w)
  }
  return null
}

// Advance only the selected branch. The calendar here is limited to the
// first spring and never crosses the annual harvest draw.
export function* scenes(start, delay) {
  const w = hydrate(structuredClone(start))
  const stream = { ...w.climate }
  const first = stream.seed
  rand(stream)
  const second = stream.seed
  rand(stream)
  for (let day = 0; day < 2; day++) {
    // Swap only the two independent climate draws. The normal tick still
    // determines the weather and resolves every person's decisions.
    if (delay) w.climate.seed = day ? first : second
    tick(w)
    const wet = day === Number(delay)
    if (w.climate.seed !== (wet ? second : stream.seed) || w.weather !== Number(wet))
      throw Error('This scene needs one wet day followed by one dry day.')
    if (delay) w.climate.seed = day ? stream.seed : second
    yield w
    for (let hour = 1; hour < DAY; hour++) {
      tick(w)
      if ([10, 18, 23].includes(hour)) yield w
    }
  }
  if (w.climate.seed !== stream.seed) throw Error('Climate stream changed.')
}
