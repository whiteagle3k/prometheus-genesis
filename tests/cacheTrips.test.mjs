import test from 'node:test'
import assert from 'node:assert/strict'
import { annualIsland } from '../src/annualPersistence.js'
import { tick } from '../src/world.js'
import { DAY, yearHours } from '../src/species.js'
import { dist, returnSteps } from '../src/island.js'
import { abandonFood, dayFood, deliver, energyBalance, totalKcal, withdraw } from '../src/nutrition.js'
import { cached, preserve, weatherCaches } from '../src/seasons.js'
import { cacheStep, estimateCache, lostCacheTrip, observeCaches, planCacheTrips } from '../src/cacheTrips.js'

const noop=()=>{}
function check(w) {
  const s=w.resilience.stats
  assert.equal(energyBalance(w),0)
  assert.equal(w.region.saved,w.region.rot+cached(w)+w.region.retrieved)
  assert.equal(s.cachePickedKcal??0,(s.cacheEatenKcal??0)+(s.cacheDeliveredKcal??0)+
    (s.cacheLostKcal??0)+w.people.reduce((sum,p)=>sum+(p.errand?.cache ? totalKcal(p.loot??[0,0,0]) : 0),0))
}
function setup() {
  const w=annualIsland(6648,'seasonal')
  w.resilience={retrieval:true,stats:{}}
  const c=w.tribes[0]
  const target=w.sites.find(s=>dist(s,c)>14 && returnSteps(s,c)<=36)
  const group=w.people.filter(p=>p.tribe===c.id)
  for(const p of group) Object.assign(p,{x:c.x,z:c.z,hunger:0,energy:100,thirst:0})
  const home={x:c.x,z:c.z}
  const a={owner:c.id,x:target.x,z:target.z,stock:withdraw(c,20*dayFood)}
  w.region.saved+=totalKcal(a.stock)
  w.region.caches.push(a)
  Object.assign(c,{x:target.x,z:target.z})
  observeCaches(w)
  Object.assign(c,home)
  w.time=DAY+6
  check(w)
  const launch=()=>{
    planCacheTrips(w,w.people,noop)
    return group.find(p=>p.errand?.cache)
  }
  return {w,c,a,group,launch}
}
function advance(w,p,c,done) {
  for(let i=0;i<80 && !done();i++) {
    w.time++
    cacheStep(w,p,c,noop)
    check(w)
  }
  assert.ok(done())
}

test('Owned food travels to camp without changing its type or creating a new harvest',()=>{
  const {w,c,a,launch}=setup()
  const original=totalKcal(a.stock), start=totalKcal(c.diet.stock)
  const p=launch()
  assert.ok(p)
  assert.equal(p.errand.host,c.id)
  assert.equal(totalKcal(a.stock),original)
  const until=estimateCache(w,c,a)
  assert.ok(until>0 && until<original)
  cacheStep(w,p,c,noop)
  assert.ok(dist(p,c)>0 && dist(p,a)>1)
  assert.equal(totalKcal(a.stock),original)
  weatherCaches(w)
  assert.equal(estimateCache(w,c,a),until)
  advance(w,p,c,()=>p.errand.back)
  assert.ok(dist(p,a)<0.65)
  assert.ok(p.load>0 && p.loot[3]===totalKcal(p.loot))
  assert.ok(w.resilience.stats.cachePickedKcal<=12*1400)
  assert.equal(totalKcal(a.stock)+w.region.rot+w.region.retrieved,original)
  assert.ok(totalKcal(c.diet.stock)<=start)
  assert.equal(c.cacheReports[0].kcal,original)
  p.hunger=96
  advance(w,p,c,()=>!p.errand)
  assert.ok(dist(p,c)<3)
  assert.ok(w.resilience.stats.cacheEatenKcal>0)
  assert.equal(c.cacheReports[0].kcal,totalKcal(a.stock))
  assert.equal(c.diet.stock[3],totalKcal(c.diet.stock))
  assert.deepEqual(c.diet.delivered,[0,0,0])
  assert.equal(w.resilience.stats.cacheDeliveries,1)
  assert.equal(w.resilience.stats.cacheTrips,1)
  assert.equal(c.noRecacheUntil,w.time+DAY)
  assert.equal(p.load,0)
  assert.equal(p.loot,null)
  assert.ok(w.resilience.stats.cacheDistanceKm>0)
  check(w)
})

test('A dated observation is not a right to food at a changed or empty destination',()=>{
  for(const changedOwner of [true,false]) {
    const {w,c,a,launch}=setup()
    if(changedOwner) a.owner=1
    else {
      w.region.rot+=totalKcal(a.stock)
      w.region.caches.length=0
    }
    const p=launch()
    assert.ok(p)
    advance(w,p,c,()=>!p.errand)
    assert.equal(w.resilience.stats.cacheMissed,1)
    assert.equal(w.region.retrieved,0)
    assert.equal(estimateCache(w,c,a),0)
  }
})
test('Cache travel does not override another journey, family care, missing information or ample local stock',()=>{
  for(const block of [
    ({w})=>{delete w.resilience},
    ({c})=>{c.relocation={site:2}},
    ({w})=>{w.time+=yearHours(w)},
    ({c})=>{c.cacheReports=[]},
    ({c})=>{c.water=2},
    ({group})=>{group[0].errand={host:1}},
    ({group})=>{for(const p of group.slice(1)) p.trek={x:1,z:1}},
    ({group})=>{for(const p of group) p.bringChild=Infinity},
    ({w,c,a})=>{
      const food=72*dayFood
      w.region.saved+=food
      w.nutrition.initial+=food
      w.region.caches.push({owner:c.id,x:c.x,z:c.z,stock:[food,0,0]})
    },
  ]){
    const fixture=setup()
    block(fixture)
    assert.equal(fixture.launch(),undefined)
    assert.equal(fixture.w.region.retrieved,0)
  }
})
test('A failed attempt returns with no cargo, and losing the carrier wastes the load once',()=>{
  for (const missed of [false,true]) {
    const {w,c,launch}=setup()
    const p=launch()
    if (missed) {
      w.time+=DAY
      cacheStep(w,p,c,noop)
      assert.equal(p.errand,null)
      assert.equal(w.resilience.stats.cacheMissed,1)
      assert.equal(w.region.retrieved,0)
    } else {
      advance(w,p,c,()=>p.errand.back)
      const load=totalKcal(p.loot)
      lostCacheTrip(w,p)
      abandonFood(c,p)
      assert.equal(w.resilience.stats.cacheLostKcal,load)
      assert.equal(w.resilience.stats.cacheDeaths,1)
    }
    check(w)
  }
})
test('A rest prevents movement and a checkpoint retains ownership on the way home',()=>{
  const {w,c,launch}=setup()
  const p=launch()
  p.energy=3
  cacheStep(w,p,c,noop)
  assert.equal(p.action,'sleep')
  assert.equal(dist(p,c),0)
  advance(w,p,c,()=>p.errand.back)
  const saved=JSON.parse(JSON.stringify(w))
  const q=saved.people[p.id],home=saved.tribes[c.id]
  advance(w,p,c,()=>!p.errand)
  advance(saved,q,home,()=>!q.errand)
  assert.deepEqual(saved.resilience,w.resilience)
  assert.deepEqual(home.diet.stock,c.diet.stock)
})

test('A delivery pauses new caching for a full day even with a large fresh harvest',()=>{
  const {w,c,launch}=setup()
  const p=launch()
  advance(w,p,c,()=>!p.errand)
  deliver(c,{load:20,plant:5,cargo:'fruit'})
  c.wood=5
  c.fire=5
  const saved=w.region.saved
  w.time+=DAY-1
  preserve(w,c,[p])
  assert.equal(w.region.saved,saved)
  w.time++
  preserve(w,c,[p])
  assert.ok(w.region.saved>saved)
  check(w)
})

test('Hourly dispatch, movement, consumption and homecoming conserve the full island ledger',()=>{
  const w=annualIsland(6648,'resilient')
  const c=w.tribes[0]
  const site=w.sites.find(a=>dist(a,c)>14 && returnSteps(a,c)<=36)
  const kcal=21*dayFood
  w.region.caches.push({owner:c.id,x:site.x,z:site.z,stock:withdraw(c,kcal)})
  w.region.saved+=kcal
  c.cacheReports=[{x:site.x,z:site.z,at:w.time,kcal}]
  w.time=DAY+5
  for (const p of w.people.filter(p=>p.tribe===c.id))
    Object.assign(p,{x:c.x,z:c.z,energy:100,thirst:0,hunger:0})
  const s=w.resilience.stats
  for (let h=0;h<3*DAY && !s.cacheDeliveries;h++) {
    tick(w)
    check(w)
    for (const p of w.people) if (p.errand?.cache) {
      assert.equal(p.errand.host,p.tribe)
      assert.ok(!w.tribes[p.tribe].relocation)
      assert.equal(p.load,p.errand.kcal/dayFood)
    }
  }
  assert.ok(s.cacheDistanceKm>0 && s.cacheDeliveredKcal>0)
  assert.ok(s.cachePickedKcal<=kcal)
})
