import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { DAY, YEAR } from '../src/species.js'
import { dist, returnSteps } from '../src/island.js'
import { energyBalance, totalKcal } from '../src/nutrition.js'
import { seasonalRules, seasonalMoves, seasonalStep } from '../src/seasonalMoves.js'

const noop = () => {}
function island(calibrated = true) {
  const w = create(731,12,{
    ...(calibrated && {calibration:'combined'}),
    cooperation:true, exchange:true, avoidCamps:true,
  })
  w.seasonalMoves = seasonalRules()
  w.time = YEAR/4 + 6
  const c = w.tribes[0]
  const people = w.people.filter(p => p.tribe === c.id)
  const target = w.sites.find(s => returnSteps(s,c) <= 35 && w.tribes.every(t => dist(s,t) >= 16))
  const report = {at:w.time-DAY,value:1e5,hardy:0,water:70}
  c.reports = {[target.index]:report}
  c.known = [target.index]
  for (const p of people) Object.assign(p,{x:c.x,z:c.z,energy:100,hunger:0,thirst:0,load:0})
  return {w,c,people,target,report}
}

test('A seasonal decision needs a scout to return with a fresh observation', () => {
  const {w,c,people,target} = island()
  delete c.reports
  const scout = people.find(p=>w.time-p.born>14*YEAR)
  Object.assign(scout,{x:target.x,z:target.z})
  seasonalMoves(w,w.people,noop)
  assert.ok(scout.siteNotes[target.index].at === w.time)
  assert.equal(c.reports,undefined)
  assert.ok(!c.relocation)
  Object.assign(scout,{x:c.x,z:c.z})
  w.time += 3
  seasonalMoves(w,w.people,noop)
  assert.equal(c.reports[target.index].at,w.time-3)
  assert.equal(scout.siteNotes,undefined)
})

test('Outposts, stale reports, occupied land, dry sites and excess stores preclude a move', () => {
  for (const block of [
    ({c,target})=>{c.outpost = target},
    ({report})=>{report.at -= 12 * DAY},
    ({report})=>{report.water = 0},
    ({w,target})=>{w.tribes[1].outpost = target},
    ({c})=>{c.food = 180},
    ({w})=>{w.time += 4 * DAY},
  ]) {
    const state = island()
    block(state)
    seasonalMoves(state.w,state.w.people,noop)
    assert.ok(!state.c.relocation)
  }
  const {w,c} = island()
  w.time += 4 * DAY
  c.ledger.leanStreak = 2
  seasonalMoves(w,w.people,noop)
  assert.ok(c.relocation)
})

for (const calibrated of [false,true]) test('Residential moves carry finite stores on foot in '+(calibrated?'Calibrated':'Watch'), () => {
  const {w,c,people,target} = island(calibrated)
  const origin = {x:c.x,z:c.z}
  const food = c.food
  const initial = calibrated && totalKcal(c.diet.stock)
  const entries = []
  const log = (...args) => entries.push(args[2])
  seasonalMoves(w,w.people,log)
  assert.equal(c.relocation.site,target.index)
  assert.equal(dist(c,origin),0)
  assert.equal(c.food,0)
  assert.equal(c.fire,0)
  assert.ok(people.every(p => dist(p,origin) === 0 && !p.bed))
  if (calibrated) assert.equal(people.reduce((sum,p)=>sum+(p.provisions ? totalKcal(p.provisions) : 0),0),initial)
  else assert.equal(people.reduce((sum,p)=>sum+(p.rations || 0),0),food)
  for (let i=0;i<48 && c.relocation;i++) {
    for (const p of people) {
      const start = {x:p.x,z:p.z}
      seasonalStep(w,p,c)
      assert.ok(dist(p,start) <= 3.5)
    }
    w.time++
    seasonalMoves(w,w.people,log)
    if (calibrated) assert.equal(energyBalance(w),0)
  }
  assert.equal(w.seasonalMoves.moves,1)
  assert.ok(w.seasonalMoves.moveHours>1)
  assert.equal(w.movements.at(-1).kind,'seasonal')
  assert.equal(entries.length,1)
  assert.equal(c.food,food)
  assert.ok(!c.relocation)
  assert.ok(people.every(p => dist(p,target) <= 4 && !p.provisions && !p.rations && !p.settling))
  assert.equal(dist(c,target),0)
  if (calibrated) assert.equal(totalKcal(c.diet.stock),initial)
})

test('A later claim makes the group walk back with its remaining rations', () => {
  const {w,c,people,target} = island()
  const food = c.food, wood = c.wood, water = c.water
  seasonalMoves(w,w.people,noop)
  for (let i=0;i<5;i++) {
    for (const p of people) seasonalStep(w,p,c)
    w.time++
  }
  w.tribes[1].outpost = target
  seasonalMoves(w,w.people,noop)
  assert.equal(w.seasonalMoves.cancelled,1)
  assert.ok(c.relocation.returning)
  assert.equal(w.movements.length,0)
  assert.equal(energyBalance(w),0)
  assert.equal(c.food,0)
  for (let i=0;i<24 && c.relocation;i++) {
    for (const p of people) seasonalStep(w,p,c)
    w.time++
    seasonalMoves(w,w.people,noop)
  }
  assert.ok(!c.relocation)
  assert.equal(energyBalance(w),0)
  assert.deepEqual([c.food,c.wood,c.water],[food,wood,water])
  assert.ok(people.every(p=>!p.provisions && !p.settling && dist(p,c)<=4))
})

test('Short-calendar moves use the simulation clock and replay with exact food accounting', () => {
  const options = {cooperation:true,exchange:true,calibration:'combined',avoidCamps:true}
  const control = create(731,12,options)
  assert.equal(control.seasonalMoves,undefined)
  const w = create(731,12,{...options,fieldcraft:{seasonal:true}})
  assert.deepEqual(w.people,control.people)
  assert.deepEqual(w.animals,control.animals)
  assert.deepEqual(w.seasonalMoves,seasonalRules())
  w.time = YEAR/4 + 5
  const c = w.tribes[0]
  const target = w.sites.find(s => returnSteps(s,c) <= 35 && w.tribes.every(t => dist(s,t) >= 16))
  c.reports = {[target.index]:{at:w.time,value:1e5,hardy:0,water:70}}
  for (const p of w.people.filter(p=>p.tribe===c.id)) Object.assign(p,{x:c.x,z:c.z,energy:100,hunger:0,thirst:0,load:0})
  tick(w)
  assert.ok(c.relocation)
  const replay = structuredClone(w)
  for (let h=0;h<48 && c.relocation;h++) {
    tick(w)
    tick(replay)
    assert.equal(energyBalance(w),0)
    assert.equal(energyBalance(replay),0)
  }
  assert.ok(!c.relocation)
  assert.equal(dist(c,target),0)
  assert.deepEqual(w.seasonalMoves,replay.seasonalMoves)
  assert.deepEqual(w.movements,replay.movements)
  assert.deepEqual(w.people,replay.people)
})
