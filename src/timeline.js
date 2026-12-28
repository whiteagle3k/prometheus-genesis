import {provisionFromStart} from './routeStudy.js'
import {connectCamps} from './campNetwork.js'
import { configureLimits, limitArm } from './bottlenecks.js'
import { replayFrom } from './living.js'
import { exchangeSalt } from './exchange.js'
import { inheritanceSalt } from './affinity.js'
import { campName } from './names.js'
import { create, tick, DAY } from './world.js'
import { hydrate } from './resources.js'

// Bump for simulation changes. Terrain changes also require separate app storage.
const version = 13
const decode = (json) => hydrate(JSON.parse(json))
const maxChars = 32 * 1024 * 1024

function openingWorld(origin){
  const world=create(origin.seed,origin.size,origin.rules)
  if(origin.limits)configureLimits(world,origin.limits)
  if(origin.campNetwork)connectCamps(world)
  if(origin.dayOne){
    provisionFromStart(world)
    if(origin.birthsInTransit)world.logisticsStudy.birthsInTransit=true
  }
  return world
}

export class Timeline {
  constructor(world, origin, first) {
    this.latest = this.current = hydrate(world)
    this.origin = origin || { version, base: JSON.stringify(world) }
    this.first =
      this.origin.base ||
      JSON.stringify(first || openingWorld(this.origin))
    this.start = JSON.parse(this.first).time
    this.points = new Map()
    this.local = new Map()
    this.pending = null
  }

  static fresh(world) {
    return new Timeline(
      world,
      {
        version,
        seed: world.origin,
        ...(world.logisticsStudy?.dayOne ? {dayOne:true} : {}),
        ...(world.logisticsStudy?.birthsInTransit ? {birthsInTransit:true} : {}),
        ...(world.campNetwork ? {campNetwork:true} : {}),
        ...(world.limits ? {limits:limitArm(world.limits)} : {}),
        size: world.initialSize,
        rules: {
          founders: world.founders,
          ...(world.living ? {living:true} : {}),
          ...(world.persistence ? {persistence:world.persistence.mode} : {}),
          ...(world.frontier ? {frontier:world.frontier.mode} : {}),
          ...(world.foraging ? {foraging:world.foraging.variant} : {}),
          ...(world.fieldcraft ? {fieldcraft:{...world.fieldcraft}} : {}),
          ...(world.avoidCamps ? {avoidCamps:true} : {}),
          ...(world.agency ? {agency:true} : {}),
          ...(world.handSpears ? {handSpears:true} : {}),
          ...(world.shoreFishing ? {shoreFishing:true} : {}),
          ...(world.riverRecovery ? {riverRecovery:true} : {}),
          ...(world.riverAccess ? {riverAccess:true} : {}),
          ...(world.timedFishing ? {timedFishing:true} : {}),
          ...(world.riverside ? {riverside:true} : {}),
          ...(world.metricWalking ? {metricWalking:true} : {}),
          ...(world.metricWildlife ? {metricWildlife:true} : {}),
          ...(world.wildlifeResponse ? {wildlifeResponse:true} : {}),
          ...(world.yearDays ? {yearDays:world.yearDays} : {}),
          ...(world.links ? {connections:world.links.mode} : {}),
          ...(world.region ? {adaptation:world.region.mode} : {}),
          ...(world.cycle ? {cycle:world.cycle} : {}),
          ...(world.census ? { census: world.census } : {}),
          ...(world.coast ? { shoreRate: world.coast.rate } : {}),
          ...(world.calibration ? { calibration: world.calibration.profile } : {}),
          ...(world.nutrition ? { nutrition: true } : {}),
          ...(world.foodWeb ? { foodWeb: world.foodWeb.mode } : {}),
          ...(world.packs ? { packs: true } : {}),
          ...(world.specialize ? { specialize: true } : {}),
          setup: world.setup,
          ...(world.magic ? { magic: true } : {}),
          ...(world.magic?.society ? { crystalCulture: true } : {}),
          ...(world.alliances ? { alliances: true } : {}),
          ...(world.exchange ? { exchange: true, reciprocity: world.exchange.reciprocity } : {}),
          ...(world.provisioning ? { cooperation: true } : {}),
          field: !!world.field,
          climate: !!world.climate,
          audit: world.audit,
          network: world.network,
          extended: !!world.genetics,
          mutation: world.genetics?.rate ?? world.magic?.inheritance.rate,
          trace: !!world.genetics?.trace,
          innovation: !!world.innovation,
          ...(world.range ? {range:world.range.mode} : {}),
          ...(world.bands ? {socialBands:world.bands.reports?'reports':true} : {}),
          ...(world.community ? {community:true} : {}),
          ...(world.adaptiveCulture ? {adaptiveCulture:true} : {}),
          ...(world.openCulture ? {openCulture:true} : {}),
          demography: !!world.demography,
          fertility: world.fertility,
          ...(world.households ? { households: world.households.profile } : {}),
          ...(world.dailyWindow ? { dailyWindow: true } : {}),
          ...(world.nightRest ? {nightRest:true} : {}),
          ...(world.deepRest ? {deepRest:true} : {}),
          ...(world.riverCare ? {riverCare:true} : {}),
          ...(world.sharedFeeding ? { sharedFeeding: true } : {}),
          ...(world.fastDigging ? { fastDigging: true } : {}),
          ...(world.tribes[0].diet?.plantYield != null ? { plantYield: world.tribes[0].diet.plantYield } : {}),
          swap: world.swap,
          equalCosts: world.equalCosts,
        },
      },
      world,
    )
  }

  restart(seed) {
    // Limit switches are stored beside the constructor rules, including in
    // Watch. Apply both when starting over, without copying the old history.
    const origin = this.origin.rules ? this.origin : Timeline.fresh(this.current).origin
    return Timeline.fresh(openingWorld({ ...origin, seed }))
  }

  static restore(snapshot, branchSeed) {
    const { replay, replayPoint, playback, ...world } = structuredClone(snapshot)
    if (branchSeed !== undefined) {
      world.seed = branchSeed
      if (world.living) world.living.salt=branchSeed>>>0
      if (world.magic?.inheritance) world.magic.inheritance.seed = branchSeed ^ inheritanceSalt
      if (world.exchange) world.exchange.seed = branchSeed ^ exchangeSalt
      if (world.magic) world.magic.seed = branchSeed ^ 0x2410ab71
      if (world.dynamics) world.dynamics.seed = branchSeed ^ 0x763ab5
      if (world.herds) world.herds.seed = branchSeed ^ 0x17472ea
      if (world.provisioning?.restraint) world.provisioning.seed = branchSeed ^ 0x116c0ae
      if (world.region) world.region.seed = branchSeed ^ 0x116c0ae
      if (world.packs) world.packs.seed = branchSeed ^ 0x7538c981
      if (world.genetics) world.genetics.seed = branchSeed ^ 0x4ab127d
      if (world.demography) world.demography.seed = branchSeed ^ 0x61547c13
      if (world.innovation) world.innovation.seed = branchSeed ^ 0x7d3bcd
    }
    const compatible = branchSeed === undefined &&
      (replay?.version === version || replay?.version === 12 || replay?.version === 11 || replay?.version === 10 || replay?.version === 9 || replay?.version === 8 || (replay?.version === 7 && !world.magic))
    if (replay?.gameId && branchSeed !== undefined)
      throw new Error('Challenge saves cannot reroll the future.')
    const history = new Timeline(world, compatible ? replay : undefined)
    // Older mineral worlds resume at the saved hour. Replaying earlier hours
    // under different physics would invent history. Keep challenge ledgers.
    if (!compatible && replay?.gameId) {
      for (const key of ['gameId', 'choices', 'income', 'heroes'])
        if (replay[key] != null) history.origin[key] = replay[key]
    }
    if (compatible && replayPoint?.time > history.start && replayPoint.time < world.time) {
      history.points.set(replayPoint.time, JSON.stringify(replayPoint))
    }
    return history
  }

  // Autosaves stay at the frontier. Explicit snapshots can pin any reviewed hour.
  // Include one recent checkpoint to keep short rewinds fast after a reload.
  snapshot(manual = false) {
    const world = manual ? this.current : this.latest
    const snapshot = { ...world, replay: this.origin }
    if (manual && this.reviewing) {
      snapshot.replay = { ...this.origin }
      for (const field of ['renames', 'choices']) {
        if (this.origin[field])
          snapshot.replay[field] = Object.fromEntries(
            Object.entries(this.origin[field]).filter(([at]) => Number(at) <= world.time),
          )
      }
    }
    let best = Infinity,
      checkpoint
    for (const frames of [this.points, this.local]) {
      for (const [at, data] of frames) {
        const distance = Math.abs(world.time - 4 * DAY - at)
        if (at < world.time && distance < best) {
          checkpoint = data
          best = distance
        }
      }
    }
    if (checkpoint) snapshot.replayPoint = JSON.parse(checkpoint)
    return snapshot
  }

  rename(id, value) {
    const c = this.current.tribes[id]
    const name = campName(value)
    if (!name || !c || this.pending || this.reviewing) return false
    const changes = (this.origin.renames ??= {})
    const at = this.current.time
    ;(changes[at] ??= {})[id] = name
    c.name = name
    return true
  }
  choose(choice) {
    if (this.pending || this.reviewing) throw new Error('Choose at the live hour.')
    const at = this.current.time
    ;(this.origin.choices ??= {})[at] = choice
    this.applyEdits(this.current)
  }
  applyEdits(world) {
    const choice = this.origin.choices?.[world.time]
    if (choice) world.conditions = { ...choice }

    const changes = this.origin.renames?.[world.time]
    if (changes) for (const [id, name] of Object.entries(changes)) world.tribes[id].name = name
  }
  get reviewing() {
    return this.current !== this.latest
  }
  get target() {
    return this.pending?.target ?? this.current.time
  }

  cache(world, live) {
    const elapsed = world.time - this.start
    if (elapsed % DAY !== 0) return
    const data = JSON.stringify(world)
    // Keep dense recent checkpoints and thin older ones by a factor of four
    // at each age threshold. Also retain a small window around a past cursor.
    this.points.set(world.time, data)
    let used = 0
    for (const [at, json] of [...this.points].sort((a, b) => b[0] - a[0])) {
      const age = (this.latest.time - at) / DAY
      let stride = 1
      while (age >= 16 * stride) stride *= 4
      if (((at - this.start) / DAY) % stride || used + json.length > maxChars) this.points.delete(at)
      else used += json.length
    }
    if (live) return
    this.local.set(world.time, data)
    used = 0
    for (const [at, json] of [...this.local].reverse()) {
      if (Math.abs(world.time - at) > 12 * DAY || used + json.length > maxChars / 4)
        this.local.delete(at)
      else used += json.length
    }
  }

  advance() {
    this.pending = null
    if (this.reviewing && this.current.time + 1 >= this.latest.time) {
      this.current = this.latest
      return true
    }
    if (this.reviewing) replayFrom(this.current,this.latest)
    tick(this.current)
    this.applyEdits(this.current)
    this.cache(this.current, !this.reviewing)
    return false
  }

  seek(hour) {
    if (!Number.isFinite(hour)) throw new TypeError('Expected a finite hour')
    const target = Math.max(this.start, Math.min(this.latest.time, Math.round(hour)))
    if (target === this.latest.time || target === this.current.time) {
      if (target === this.latest.time) this.current = this.latest
      this.pending = null
      return
    }
    let from = this.start,
      data = this.first
    for (const frames of [this.points, this.local]) {
      for (const [at, json] of frames)
        if (at <= target && at > from) {
          from = at
          data = json
        }
    }
    // A drag can change its destination while an old interval is rebuilding.
    let world = this.pending?.world
    if (!world || world.time > target || world.time < from) world = decode(data)
    replayFrom(world,this.latest)
    this.applyEdits(world)
    this.pending = { world, target, from: world.time }
  }

  // A partial seek never leaks into the view, exports, or saves.
  rebuild(budgetMs = 10) {
    if (!this.pending) return true
    const { world, target } = this.pending
    const stop = performance.now() + budgetMs
    while (world.time < target) {
      tick(world)
      this.applyEdits(world)
      this.cache(world, false)
      if (world.time < target && performance.now() >= stop) return false
    }
    this.current = world
    this.pending = null
    return true
  }
}
