import test from 'node:test'
import assert from 'node:assert/strict'
import { DAY } from '../src/species.js'
import { annualIsland } from '../src/annualPersistence.js'
import { tick } from '../src/world.js'
import { hydrate } from '../src/resources.js'
import { seasonalChoices, deferPatch, rememberHarvest, teachSeasons } from '../src/seasonalKnowledge.js'

const year = 365 * DAY
function example() {
  const c = { id:0, x:0, z:0, size:2, food:6 }
  const w = { time:6*DAY, yearDays:365, tribes:[c], foraging:{ memory:true, reserves:true, stats:{} } }
  const plant = { x:14, z:0, uid:1, kind:3, available:5 }
  const adult = { tribe:0, x:14, z:0, born:-30*year, hunger:20 }
  const child = { tribe:0, x:0, z:0, born:-8*year, hunger:20 }
  const options = (p, local=[]) => {
    const offers = []
    seasonalChoices(w, p, c, local, 5, (g, confidence) => {
      if (!deferPatch(w,p,c,g)) offers.push({g,confidence})
    })
    return offers
  }
  return { w, c, plant, adult, child, options, stats:w.foraging.stats }
}

test('A seasonal lead can be shared locally, outlive the teacher and lead to an empty patch', () => {
  const {w,c,plant,adult,child,options,stats} = example()
  w.foraging.reserves = false
  rememberHarvest(w,adult,plant,2)
  plant.available = 0
  w.time = 7*DAY
  teachSeasons(w,[adult,child])
  assert.equal(child.seasonalSites,undefined)
  adult.x = c.x
  teachSeasons(w,[adult,child])
  assert.equal(stats.childLessons,1)
  assert.notEqual(adult.seasonalSites[0][0],child.seasonalSites[0][0])
  adult.died = w.time
  w.time += 100*DAY
  assert.deepEqual(options(child),[])
  w.time = year + 7*DAY
  const [recall] = options(child, [plant])
  assert.equal(recall.g.available,7)
  assert.equal(recall.g.seen,6*DAY)
  assert.ok(recall.confidence > 0 && recall.confidence < 1)
  child.seasonalRecall = recall.g
  child.x = plant.x
  assert.deepEqual(options(child, [plant]),[])
  assert.equal(stats.seasonalVisits,1)
  assert.equal(stats.annualVisits,1)
  assert.equal(stats.taughtVisits,1)
  assert.equal(stats.seasonalMisses,1)
  child.x = 0
  assert.deepEqual(options(child),[])
  w.time += 8*DAY
  assert.equal(options(child).length,1)
  w.time = 8*year + 7*DAY
  assert.deepEqual(options(child),[])
})

test('A reserve leaves physical stock available to others until real work earns food', () => {
  const {w,c,plant,adult,child,options,stats} = example()
  rememberHarvest(w,adult,plant,1)
  assert.equal(c.sparedGround,undefined)
  adult.x = 0
  w.time = 7*DAY
  teachSeasons(w,[adult,child])
  assert.equal(c.sparedGround.length,1)
  assert.equal(plant.available,5)
  assert.equal(c.food,6)
  assert.equal(deferPatch(w,child,c,plant),true)
  assert.equal(deferPatch(w,child,{id:1,size:2,food:6},plant),false)
  adult.gatherTrip = { uid:1, at:w.time-1 }
  assert.equal(deferPatch(w,adult,c,plant),false)
  assert.deepEqual(options(child),[])
  child.hunger = 85
  assert.equal(deferPatch(w,child,c,plant),false)
  child.hunger = 20
  c.food = 2
  assert.equal(deferPatch(w,child,c,plant),false)
  w.time += 92*DAY
  plant.available = 0
  const [lead] = options(child,[plant])
  assert.equal(lead.g.available,5)
  assert.equal(plant.available,0)
  rememberHarvest(w,child,plant,0)
  assert.equal(stats.reservesUsed,undefined)
  rememberHarvest(w,child,lead.g,2)
  assert.equal(c.sparedGround.length,1)
  // A later withdrawal from regrowth can reopen the patch exactly once.
  rememberHarvest(w,child,plant,1)
  assert.equal(stats.reservesUsed,1)
  assert.equal(stats.reservedUnits,1)
  assert.equal(c.sparedGround.length,0)
  assert.equal(c.food,2)
})

test('Current observations outrank finite seasonal memory and stories cannot renew their age', () => {
  const {w,plant,adult,child,options} = example()
  for (let uid=1;uid<=6;uid++) rememberHarvest(w,adult,{...plant,uid},1)
  adult.x = 0
  const sites = adult.seasonalSites[0]
  assert.deepEqual(sites.map(s=>s.uid),[3,4,5,6])
  adult.places = [{ ...sites[1], life:DAY }]
  assert.deepEqual(options(adult).map(o=>o.g.uid),[3,5,6])
  w.time = 7*DAY
  teachSeasons(w,[adult,child])
  w.time = Math.ceil((8*365 + 6) / 7) * 7 * DAY
  teachSeasons(w,[adult,child])
  assert.deepEqual(child.seasonalSites[0],[])
  assert.deepEqual(adult.seasonalSites[0],[])
})

test('Camp limits, perishable crops, expiry and an inactive mode leave the field untouched', () => {
  const {w,c,plant,adult,child,stats,options} = example()
  adult.x = 0
  for (const kind of [0,3,13,14]) {
    w.time += DAY
    rememberHarvest(w,adult,{ ...plant, kind, uid:kind+1 },1)
    teachSeasons(w,[adult,child])
  }
  assert.deepEqual(c.sparedGround.map(s=>s.kind),[3,13])
  w.time += 180*DAY
  teachSeasons(w,[adult,child])
  assert.equal(stats.reservesExpired,2)
  assert.equal(c.sparedGround.length,0)
  assert.equal(plant.available,5)
  delete w.foraging
  const before = JSON.stringify([w,c,adult,child,plant])
  rememberHarvest(w,adult,plant,1)
  teachSeasons(w,[adult,child])
  assert.deepEqual(options(adult),[])
  assert.equal(JSON.stringify([w,c,adult,child,plant]),before)
})

test('A seasonal island keeps identical choices and observations across a saved checkpoint', () => {
  const w = annualIsland(6648, 'seasonal')
  for (let h=0;h<48;h++) tick(w)
  assert.ok(w.foraging.stats.learned > 0)
  const saved = hydrate(JSON.parse(JSON.stringify(w)))
  for (let h=0;h<24;h++) {
    tick(w)
    tick(saved)
  }
  const snapshot = world => [
    world.seed, world.foraging.stats, world.tribes.map(c => c.sparedGround),
    world.people.map(p => [p.action, p.seasonalSites, p.seasonalRecall, p.spareReport, p.emptySites]),
  ]
  assert.deepEqual(snapshot(saved),snapshot(w))
})
