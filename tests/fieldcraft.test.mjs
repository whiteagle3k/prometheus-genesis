import test from 'node:test'
import assert from 'node:assert/strict'
import { create, DAY, tick } from '../src/world.js'
import { Timeline } from '../src/timeline.js'
import { dist } from '../src/island.js'
import { occupiedCamps } from '../src/disturbance.js'
import { reportGround, huntingCamps, expeditionStep } from '../src/huntingCamp.js'
import { energyBalance } from '../src/nutrition.js'

const watch = {
  audit:true, magic:true, cooperation:true, exchange:true, crystalCulture:true,
  trace:true, demography:true, specialize:true, innovation:true, climate:true,
  avoidCamps:true,
}
const start = (fieldcraft=true, extra={}) => create(6648,12,{...watch,fieldcraft,...extra})

test('Short-year toggles keep the same founders, game, food and opening decisions', () => {
  const control = start(false)
  const reports = start({reports:true})
  assert.equal(control.fieldwork, undefined)
  assert.equal(reports.expeditions, undefined)
  assert.equal(reports.seasonalMoves, undefined)
  assert.equal(reports.fieldwork.hunting,false)
  assert.equal(reports.fieldwork.logistics,false)
  assert.equal(reports.fieldwork.reports,true)
  for (const key of ['seed','people','tribes','animals']) assert.deepEqual(reports[key],control[key])
  assert.throws(()=>start({invalid:true}),/fieldcraft/)
  assert.throws(()=>start(true,{yearDays:365}),/short-year/)
  assert.equal(Timeline.restore(Timeline.fresh(control).snapshot()).current.fieldcraft,undefined)
})

test('A sighting only reaches home via the witness. It expires and never tracks a live target', () => {
  const w=start(), c=w.tribes[0]
  const prey={x:c.x+24,z:c.z,profile:{party:2}}, p={...prey}
  reportGround(w,p,c,prey)
  assert.equal(c.ground,undefined)
  prey.x+=20
  p.x=c.x
  reportGround(w,p,c)
  assert.deepEqual(c.ground,{x:c.x+24,z:c.z,at:w.time})
  assert.equal(p.ground,undefined)
  w.time = 4*DAY+6
  huntingCamps(w,w.people,()=>assert.fail())
  assert.equal(w.expeditions.departures,0)
})

test('A paid two-person trip walks to a shelter, sleeps, brings meat home and replays after reload', () => {
  const t=Timeline.fresh(start())
  const w=t.current
  while(!w.expeditions.departures && w.time<5*DAY)t.advance()
  const c=w.tribes.find(c=>c.outpost)
  assert.ok(c)
  const site=c.outpost
  assert.equal(site.members.length,2)
  assert.ok(site.members.every(id=>dist(w.people[id],c)<8 && w.people[id].expedition))
  assert.ok(dist(site,c)>=10 && !site.established)
  assert.ok(!occupiedCamps(w).some(a=>dist(a,site)<1))
  while(!site.established && w.time<site.expires)t.advance()
  assert.ok(site.established && site.work>=2)
  assert.ok(occupiedCamps(w).some(a=>dist(a,site)<1))
  const hour=w.time
  const state=world=>JSON.stringify([world.seed,world.expeditions,world.fieldwork,world.tribes[c.id].outpost,
    site.members.map(i=>[world.people[i].action,world.people[i].x,world.people[i].z,world.people[i].load])])
  const checkpoint=state(w)
  let flank=false
  while(w.time<site.expires+2*DAY){
    t.advance()
    if (w.people.some(p=>p.reason==='Moving into ambush')) flank=true
  }
  assert.ok(site.slept && w.expeditions.delivered>0)
  assert.notEqual(c.outpost,site)
  assert.ok(w.fieldwork.tracks && flank && w.fieldwork.porters)
  assert.ok(w.fieldwork.deliveredPortions>0 && w.fieldwork.deliveredKg===0)
  const resumed=Timeline.restore(JSON.parse(JSON.stringify(t.snapshot())))
  assert.deepEqual(resumed.origin.rules.fieldcraft,w.fieldcraft)
  resumed.seek(hour)
  while(!resumed.rebuild()) {}
  assert.equal(state(resumed.current),checkpoint)
  while(resumed.current.time<w.time-1)resumed.advance()
  tick(resumed.current)
  assert.equal(state(resumed.current),state(w))
})

test('Failed forays leave no free food or ghost shelter and preserve the calorie budget', () => {
  const w=start(true,{calibration:'combined',nutrition:true,foodWeb:'seasonal',alliances:true})
  while(!w.expeditions.departures && w.time<5*DAY)tick(w)
  const camp=w.tribes.find(c=>c.outpost)
  assert.ok(camp)
  assert.equal(energyBalance(w),0)
  const site=camp.outpost, hunters=site.members.map(i=>w.people[i])
  assert.ok(hunters.every(p=>p.rations>0 && p.flask>0))
  const before=camp.food
  site.expires=w.time
  huntingCamps(w,w.people,()=>{})
  assert.ok(!camp.outpost && w.expeditions.abandoned>0)
  for(const p of hunters){
    expeditionStep(w,p,camp,assert.fail)
    assert.ok(p.returning)
  }
  assert.equal(camp.food,before)
  assert.equal(w.expeditions.delivered,0)
  for(let i=0;i<4*DAY;i++)tick(w)
  assert.equal(energyBalance(w),0)
  assert.ok(w.fieldwork.deliveredKg>0)
})
