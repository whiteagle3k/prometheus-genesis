import test from 'node:test'
import assert from 'node:assert/strict'
import { annualIsland } from '../src/annualPersistence.js'
import { islandVisitors } from '../src/islandVisitors.js'
import { energyBalance } from '../src/nutrition.js'
import { DAY, yearHours } from '../src/species.js'
import { tick } from '../src/world.js'

function island(open=false,seed=6648) {
  const w=annualIsland(seed,'combined')
  w.frontier={partners:true,open}
  return w
}
const contact=(w)=>9*yearHours(w)+120*DAY

test('The annual contact rules are optional and cannot repopulate empty or starving islands',()=>{
  const w=island()
  w.time=contact(w)
  const seed=w.seed
  islandVisitors(w,w.people)
  assert.equal(w.frontier.visitors.attempts,0)
  assert.equal(w.seed,seed)
  for (const empty of [true,false]) {
    const world=island(true)
    world.time=contact(world)
    if (!empty) for (const c of world.tribes) c.food=0
    for (let i=0;i<2;i++) islandVisitors(world,empty?[]:world.people)
    assert.equal(world.frontier.visitors.attempts,1)
    assert.equal(world.frontier.visitors.arrivals,0)
    assert.equal(world.households.stats.arrivals,0)
  }
})

test('A group split creates two dated route memories that stay fixed when the camps move',()=>{
  const w=island(), [home,child]=w.tribes
  w.time=DAY
  child.founded=w.time
  child.parent=home.id
  islandVisitors(w,w.people)
  assert.deepEqual(child.contacts[home.id],{at:DAY,x:home.x,z:home.z})
  assert.deepEqual(home.contacts[child.id],{at:DAY,x:child.x,z:child.z})
  child.x+=12
  w.time+=DAY
  islandVisitors(w,w.people)
  assert.equal(home.contacts[child.id].x,child.x-12)
})

test('A traveller must come home to report a location and cannot report a stale sighting',()=>{
  const w=island(), [home,site]=w.tribes, p=w.people[0]
  w.time=DAY
  Object.assign(p,{born:-22*yearHours(w),knownCamp:site.id,trek:{x:site.x,z:site.z},x:site.x,z:site.z})
  islandVisitors(w,w.people)
  assert.equal(home.contacts?.[site.id],undefined)
  assert.equal(p.hearthSighting.id,site.id)
  const late=JSON.parse(JSON.stringify(w))
  for (const world of [w,late]) {
    world.time+=world===w ? DAY : yearHours(world)
    world.tribes[site.id].x+=6
    Object.assign(world.people[0],{x:home.x,z:home.z,trek:null})
    islandVisitors(world,world.people)
    assert.equal(world.people[0].hearthSighting,undefined)
  }
  assert.deepEqual(home.contacts[site.id],{at:DAY,x:site.x-6,z:site.z})
  assert.equal(w.frontier.visitors.reports,1)
  assert.equal(late.frontier.visitors.reports,0)
  assert.equal(late.tribes[0].contacts?.[site.id],undefined)
})

test('A summer visit spends actual rations and water without creating any partner',()=>{
  const w=island(), c=w.tribes[1], other=w.tribes[3]
  w.time=106*DAY
  c.contacts={[other.id]:{at:w.time-DAY,x:other.x,z:other.z}}
  for(const p of w.people.filter(p=>p.tribe===c.id))
    Object.assign(p,{x:c.x,z:c.z,sex:0,born:-21*yearHours(w),energy:90,hp:100,bonds:{}})
  const {food,water}=c
  islandVisitors(w,w.people)
  assert.equal(w.frontier.visitors.trips,1)
  assert.equal(w.links.trips,1)
  const p=w.people.find(p=>p.visit===other.id)
  assert.deepEqual(p.trek,{x:other.x,z:other.z})
  assert.equal(p.tribe,c.id)
  assert.deepEqual(p.bonds,{})
  assert.equal(c.food,food-2)
  assert.equal(c.water,water-3)
  assert.ok(p.provisions)
  assert.ok(Math.abs(energyBalance(w))<1e-6)
})

test('The open boundary adds an unpaired adult founder and survives a JSON replay',()=>{
  const w=island(true)
  w.time=contact(w)-1
  for (const p of w.people) {
    const c=w.tribes[p.tribe]
    Object.assign(p,{x:c.x,z:c.z})
  }
  const copy=JSON.parse(JSON.stringify(w))
  tick(w)
  tick(copy)
  const p=w.people.find(person=>person.external)
  assert.equal(w.frontier.visitors.attempts,1)
  assert.equal(w.frontier.visitors.arrivals,1)
  assert.equal(w.households.stats.arrivals,1)
  assert.equal(w.people.length,72+w.counts.births+1)
  assert.ok(p && p.birthCamp<0 && p.settling)
  assert.ok(w.time-p.born>=18*yearHours(w) && w.time-p.born<=32*yearHours(w))
  assert.deepEqual(p.parents,[])
  assert.deepEqual(p.bonds,{})
  assert.equal(p.alleles.length,w.people[0].alleles.length)
  assert.equal(w.tribes[p.tribe].size,w.people.filter(q=>q.tribe===p.tribe&&!q.died).length)
  assert.deepEqual(copy.people[p.id],p)
  assert.deepEqual(copy.frontier.visitors,w.frontier.visitors)
  assert.ok(Math.abs(energyBalance(w))<1e-6)
})
