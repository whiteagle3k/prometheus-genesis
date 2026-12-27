import { projection } from './seasonal.mjs'
import { participants } from './participants.mjs'
import { prepareAgents } from '../src/entities.js'
import { guidedTick, teacherFor } from './decisions.mjs'
import { archive, records } from '../src/chronicle.js'
import { create, tick, YEAR } from '../src/world.js'
import { yearHours } from '../src/species.js'
import { cached } from '../src/seasons.js'
import { totalKcal } from '../src/nutrition.js'
import { hydrate } from '../src/resources.js'
import { Timeline } from '../src/timeline.js'
import { gzipSync, gunzipSync } from 'node:zlib'
import { parentPort } from 'node:worker_threads'

export const quarter = YEAR / 4

export function launch(config, rival) {
  const { geo, zone, supply, seed, innovation, mode, camps } = config
  const bands = rival ? strategy(mode) : camps.map(({ kind, size }) => ({ kind, size }))
  return create(seed, 12, {
    climate: true,
    living: config.living === true,
    openCulture: config.openCulture === true,
    adaptiveCulture: config.adaptiveCulture === true,
    community: config.community === true,
    socialBands: config.socialBands === 'reports' ? 'reports' : config.socialBands === true,
    // Legacy queued worlds have no flag and keep their original physics.
    agency: config.agency === true,
    riverside: config.riverside === true,
    handSpears: config.handSpears === true,
    shoreFishing: config.shoreFishing === true,
    riverRecovery: config.riverRecovery === true,
    riverAccess: config.riverAccess === true,
    timedFishing: config.timedFishing === true,
    metricWalking: config.metricWalking === true,
    metricWildlife: config.metricWildlife === true,
    avoidCamps: config.avoidCamps === true,
    nightRest: config.nightRest === true,
    deepRest: config.deepRest === true,
    riverCare: config.riverCare === true,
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
    ...(w.living ? {decisions:{local:w.living.local,teacher:w.living.teacher,learned:w.living.learned}} : {}),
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

// Build the server ledger before the world's 160-entry display buffer rolls over.
// Preserve the model's own state and random streams byte for byte.
export function reports(world, start, batch = []) {
  return records(world, start, batch).map(e => ({
    ...e,
    names: e.ids.map(id => world.people[id]?.name),
    sites: e.camps.map(id => world.tribes[id]?.name),
    reason: e.type === 'death' ? world.people[e.id]?.reason : undefined,
  }))
}

function* season(config, blob, journal, teacher, backend) {
  const worlds = blob
    ? JSON.parse(gunzipSync(blob)).map(hydrate)
    : [launch(config, false), ...(config.mode === 'solo' ? [] : [launch(config, true)])]
  const before = worlds.map(measure)
  const entries = []
  for (const world of worlds) {
    const start = world.time + Number(!!blob)
    const batch = [], reading = { latest: world }
    if (journal) archive(reading, [], batch)
    for (let i = 0; i < yearHours(world) / 4; i++) {
      if(backend && world.agency)yield prepareAgents(world,backend)
      if(teacher?.remaining && world.living) yield guidedTick(world,teacher)
      else tick(world)
      if (journal) archive(reading, [], batch)
      // Any hourly quarter can outlast the stall timeout. Report only
      // completed ticks, never partial checkpoints or synthetic keepalives.
      if((i+1)%96===0)parentPort?.postMessage({advanced:true})
    }
    if (journal) entries.push(reports(world, start - 1, batch).filter(e => e.at >= start))
  }
  return { ...(journal ? { entries, hour: worlds[0].time } : {}), blob: gzipSync(JSON.stringify(worlds), { level: 1 }), before, after: worlds.map(measure) }
}

export function snapshot(blob, lane = 0) {
  const w = hydrate(JSON.parse(gunzipSync(blob))[lane])
  return (w.magic?.migratedAt ? new Timeline(w) : Timeline.fresh(w)).snapshot()
}

export function advance(config, blob, journal = false) {
  return season(config,blob,journal,null).next().value
}

export async function guidedSeason(config,blob,journal,teacher,backend=null) {
  const turns=season(config,blob,journal,teacher,backend)
  for(let turn=turns.next();;turn=turns.next()) {
    if(turn.done) return turn.value
    await turn.value
  }
}

parentPort?.on('message', async ({ id, config, blob, journal, quarters }) => {
  let backend
  try {
    if(config.resolution==='seasonal'){
      const result=await projection(config,blob,null,quarters,launch,()=>backend=participants())
      await backend?.close()
      parentPort.postMessage(result)
      return
    }
    if(config.agency)backend=participants()
    const teacher=teacherFor(id,config)
    const result=teacher || backend ? await guidedSeason(config,blob,journal,teacher,backend) : advance(config,blob,journal)
    await backend?.close()
    parentPort.postMessage(result)
  } catch (e) {
    await backend?.close()
    parentPort.postMessage({ error: e.name })
  }
})
