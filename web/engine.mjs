import { create, tick, YEAR } from '../src/world.js'
import { yearHours } from '../src/species.js'
import { cached } from '../src/seasons.js'
import { totalKcal } from '../src/nutrition.js'
import { hydrate } from '../src/resources.js'
import { Timeline } from '../src/timeline.js'
import { gzipSync, gunzipSync } from 'node:zlib'
import { parentPort } from 'node:worker_threads'

export const quarter = YEAR / 4

function launch(config, rival) {
  const { geo, zone, supply, seed, innovation, mode, camps } = config
  const bands = rival ? strategy(mode) : camps.map(({ kind, size }) => ({ kind, size }))
  return create(seed, 12, {
    climate: true,
    // Legacy queued worlds have no flag and keep their original physics.
    magic: config.magic === true,
    cooperation: config.cooperation === true,
    exchange: config.exchange === true,
    households: config.households ?? false,
    alliances: config.alliances === true,
    crystalCulture: config.crystalCulture === true,
    demography: true,
    specialize: config.specialize !== false,
    nutrition: config.nutrition === true,
    yearDays: config.yearDays ?? 48,
    connections: config.connections ?? false,
    adaptation: config.adaptation ?? false,
    cycle: config.cycle ?? false,
    calibration: config.calibration === 'combined' && 'combined',
    trace: true,
    innovation,
    audit: true,
    setup: { geo, zone, supply, bands },
  })
}

export function strategy(mode) {
  const sizes = mode === 'balance' ? [12, 12, 12, 12, 12, 12] : [15, 15, 12, 10, 10, 10]
  return sizes.map((size, i) => ({ kind: [0, 1, 1, 0, 0, 1][i], size }))
}

function measure(w) {
  const alive = w.people.filter((p) => !p.died)
  const living = new Set(alive.map((p) => p.tribe))
  return {
    population: alive.length,
    ...(w.alliances ? {
      jointHunts: w.alliances.stats.jointHunts, guestStays: w.alliances.stats.stays,
      earlyMergers: w.alliances.stats.earlyMergers,
    } : {}),
    ...(w.exchange ? {
      foodRequests: w.exchange.stats.requests, exchangeKcal: w.exchange.stats.delivered,
      foodGifts: w.exchange.stats.gifts, barter: w.exchange.stats.trades,
    } : {}),
    ...(w.magic ? {
      pulses: w.magic.pulses,
      ...(w.magic.society ? { schools: w.magic.society.schools.length,
        familySuccessions: w.magic.society.stats.familySuccessions } : {}),
      practitioners: alive.filter(p => p.crystalUses?.some(n => n > 0)).length,
      mineralStock: w.deposits.reduce((n, d) => n + d.available, 0),
    } : {}),
    ...(w.dynamics ? {
      scouts:w.dynamics.events.scouts, reunions:w.dynamics.events.rejoined,
      resettled:w.dynamics.events.relocated.reduce((s,n)=>s+n,0),
    } : {}),
    ...(w.herds ? {sharedAlarms:w.herds.shared, pastureReturns:w.herds.revisits} : {}),
    ...(w.access ? {wolfKm:Math.round(w.access.pathKm), revisits:w.access.patchVisits, misses:w.access.misses} : {}),
    ...(w.links?{crossBirths:w.links.crossBirths,visits:w.links.trips,wolfHunger:w.links.wolves.starved}:{}),
    camps: living.size,
    ...(w.nutrition
      ? {
          ...(w.region
            ? { cachedKcal: cached(w), campMoves: w.region.moves, defused: w.region.defused }
            : w.provisioning ? { cachedKcal: cached(w) } : {}),
          storedKcal: w.tribes.reduce((s, c) => s + totalKcal(c.diet.stock), 0),
          plantKcal: w.tribes.reduce((s, c) => s + c.diet.eaten[0], 0),
          meatKcal: w.tribes.reduce((s, c) => s + c.diet.eaten[1], 0),
          fishKcal: w.tribes.reduce((s, c) => s + c.diet.eaten[2], 0),
          spentKcal: w.tribes.reduce((s, c) => s + c.diet.expense, 0),
          wolves: w.animals.filter((a) => !a.dead && a.kind === 7).length,
          patrols: w.ranges.patrols,
          retreats: w.ranges.turns,
        }
      : { food: Math.floor(w.tribes.reduce((sum, c) => sum + c.food, 0)) }),
    species: new Set(w.animals.filter((a) => !a.dead).map((a) => a.kind)).size,
    generation: Math.max(0, ...alive.map((p) => p.generation)),
    mutations: w.people.reduce((sum, p) => sum + (p.mutations?.length || 0), 0),
    signalUsers: alive.filter((p) => Object.keys(p.words).length > 0).length,
    known: w.innovation ? new Set(alive.flatMap((p) => Object.keys(p.know ?? {}))).size : undefined,
    techniques: w.innovation ? Object.keys(w.innovation.first).length : undefined,
    lessons: w.innovation?.lessons,
    discoveries: w.innovation?.discoveries,
    uses: w.innovation?.uses,
    ...w.counts,
  }
}

export function advance(config, blob) {
  const worlds = blob
    ? JSON.parse(gunzipSync(blob)).map(hydrate)
    : [launch(config, false), ...(config.mode === 'solo' ? [] : [launch(config, true)])]
  const before = worlds.map(measure)
  for (const world of worlds) {
    for (let i = 0; i < yearHours(world) / 4; i++) tick(world)
  }
  return { blob: gzipSync(JSON.stringify(worlds), { level: 1 }), before, after: worlds.map(measure) }
}

export function snapshot(blob, lane = 0) {
  const w = hydrate(JSON.parse(gunzipSync(blob))[lane])
  return (w.magic?.migratedAt ? new Timeline(w) : Timeline.fresh(w)).snapshot()
}

parentPort?.on('message', ({ config, blob }) => {
  try {
    parentPort.postMessage(advance(config, blob))
  } catch (e) {
    parentPort.postMessage({ error: e.name })
  }
})
