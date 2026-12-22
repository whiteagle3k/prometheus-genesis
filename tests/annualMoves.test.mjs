import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { DAY, yearHours } from '../src/species.js'
import { dist, returnSteps } from '../src/island.js'
import { dayFood, energyBalance, withdraw, totalKcal } from '../src/nutrition.js'
import { cached, migrateCamp } from '../src/seasons.js'
import { seasonalRules, seasonalMoves } from '../src/seasonalMoves.js'
import { defaultSetup } from '../src/scenarios.js'
import { fosterCarer } from '../src/households.js'

const noop = () => {}
function regional() {
  const w = create(731,12,{
    setup:defaultSetup(), avoidCamps:true, cooperation:true, exchange:true,
    alliances:true, climate:true, demography:true, nutrition:true, specialize:true,
    households:'generations', innovation:true, trace:true, audit:true,
    yearDays:365,cycle:'full',connections:'wildlands',adaptation:'regional',persistence:'mobility',
  })
  assert.equal(w.persistence.mobility,true)
  assert.deepEqual(w.seasonalMoves,seasonalRules())
  const c = w.tribes[0]
  const group = w.people.filter(p=>p.tribe===c.id)
  w.time = 56*DAY + 6
  const site = w.sites.find(s=>returnSteps(s,c)<=40 && w.tribes.every(t=>dist(t,s)>=17))
  assert.ok(site)
  const report = {at:w.time-DAY,water:70,value:1e5,hardy:0}
  c.reports = {[site.index]:report}
  c.known = [site.index]
  for (const p of group) Object.assign(p,{x:c.x,z:c.z,energy:100,hunger:0,thirst:0,load:0})
  return {w,c,group,site,report}
}

test('Regional decisions require a recent report brought back by an adult', () => {
  const {w,c,group,site} = regional()
  const adult = group.find(p=>w.time - p.born > 18*yearHours(w))
  const child = group.find(p=>w.time - p.born < 14*yearHours(w))
  delete c.reports
  Object.assign(adult,{x:site.x,z:site.z})
  Object.assign(child,{x:site.x,z:site.z})
  seasonalMoves(w,w.people,noop)
  assert.equal(child.siteNotes,undefined)
  assert.equal(adult.siteNotes[site.index].at,w.time)
  assert.equal(adult.siteNotes[site.index].cache,0)
  assert.equal(c.reports,undefined)
  w.region.caches.push({owner:c.id,x:site.x,z:site.z,stock:[dayFood,0,0]})
  Object.assign(adult,{x:c.x,z:c.z})
  w.time+=3
  seasonalMoves(w,w.people,noop)
  assert.equal(c.reports[site.index].at,w.time-3)
  assert.equal(c.reports[site.index].cache,0)
  assert.equal(adult.siteNotes,undefined)
})

test('A toddler with a stale settling flag follows a local carer on the walk',()=>{
  const {w,c,group,site}=regional()
  const toddler=group[0],local=group.find(p=>p!==toddler && w.time-p.born>=18*yearHours(w))
  const visitor=w.people.find(p=>p.tribe!==c.id && w.time-p.born>=18*yearHours(w))
  Object.assign(toddler,{born:w.time-DAY,parents:[],settling:true,guardian:visitor.id})
  Object.assign(visitor,{x:c.x,z:c.z,lactatingUntil:w.time+DAY})
  assert.equal(fosterCarer(w,toddler,[local,visitor]),visitor)
  seasonalMoves(w,w.people,noop)
  assert.equal(c.relocation.site,site.index)
  assert.equal(fosterCarer(w,toddler,[local,visitor]),local)
})

test('A failed walk brings the same finite food back and never counts as a move',()=>{
  const {w,c,group}=regional()
  const food=totalKcal(c.diet.stock)
  seasonalMoves(w,w.people,noop)
  assert.ok(c.relocation)
  w.time+=2*DAY+1
  seasonalMoves(w,w.people,noop)
  assert.ok(!c.relocation && group.every(p=>!p.rations && !p.flask))
  assert.equal(w.region.moves,0)
  assert.equal(w.seasonalMoves.cancelled,1)
  assert.equal(totalKcal(c.diet.stock),food)
  assert.equal(energyBalance(w),0)
})

test('Regional controls prevent a duplicate instant move or a stale winter recommendation', () => {
  const {w,c,group,site,report} = regional()
  w.time = 280*DAY
  report.at = w.time - 91*DAY
  report.hardy = 1e5
  w.region.caches.push({owner:c.id,x:site.x,z:site.z,stock:withdraw(c,dayFood)})
  w.region.saved += dayFood
  assert.ok(!migrateCamp(w,c,group,noop))
  w.time+=6
  seasonalMoves(w,w.people,noop)
  assert.ok(!c.relocation)
  report.at = w.time-DAY
  seasonalMoves(w,w.people,noop)
  assert.equal(c.relocation.site,site.index)
  assert.equal(w.region.moves,0)
  assert.equal(energyBalance(w),0)
})

test('Regional mobility preserves the old cache and credits only completed walks in local kilometres', () => {
  const {w,c,group,site} = regional()
  const origin = {x:c.x,z:c.z}
  const cache = {owner:c.id,...origin,stock:withdraw(c,dayFood)}
  w.region.caches.push(cache)
  w.region.saved += dayFood
  const before = totalKcal(c.diet.stock)
  const km = returnSteps(site,c) * w.region.km
  w.time--
  tick(w)
  assert.equal(c.relocation.site,site.index)
  assert.equal(w.region.moves,0)
  assert.equal(dist(c,origin),0)
  assert.equal(c.food,0)
  assert.ok(group.some(p=>p.lastHaul?.cargo==='provisions'))
  assert.equal(group.reduce((sum,p)=>sum+(p.provisions ? totalKcal(p.provisions) : 0),0),before)
  assert.equal(energyBalance(w),0)
  const replay = structuredClone(w)
  for (let h=0;h<48 && c.relocation;h++) {
    tick(w)
    tick(replay)
    assert.equal(energyBalance(w),0)
    assert.equal(w.region.saved,w.region.rot+cached(w)+w.region.retrieved)
  }
  assert.equal(dist(c,site),0)
  assert.equal(dist(cache,origin),0)
  assert.equal(w.region.moves,1)
  assert.equal(w.region.moveKm,km)
  assert.equal(w.region.moveDays.reduce((sum,t)=>sum+t,0),1)
  assert.ok(w.seasonalMoves.moveHours>1)
  assert.deepEqual(w.region,replay.region)
  assert.deepEqual(w.movements,replay.movements)
  assert.deepEqual(w.people,replay.people)
})
