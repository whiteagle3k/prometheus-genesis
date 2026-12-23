import test from 'node:test'
import assert from 'node:assert/strict'
import { annualIsland } from '../src/annualPersistence.js'
import { campSupport } from '../src/campSupport.js'
import { seasonalStep } from '../src/seasonalMoves.js'
import { seekHelp, courier } from '../src/exchange.js'
import { DAY, yearHours } from '../src/species.js'
import { energyBalance, spoil, dayFood, totalKcal, withdraw } from '../src/nutrition.js'

const log=()=>{}
function camps() {
  const w=annualIsland(6648,'seasonal')
  w.resilience={support:true,stats:{}}
  w.time=DAY+6
  w.exchange.seed=1
  const c=w.tribes[1], h=w.tribes[3]
  const [a,b]=w.people.filter(p=>p.tribe===c.id)
  const [host]=w.people.filter(p=>p.tribe===h.id)
  const group=[a,b,host]
  for(const p of group) {
    const site=w.tribes[p.tribe]
    Object.assign(p,{born:w.time-23*yearHours(w),x:site.x,z:site.z,sex:Number(p===host),
      hp:100,energy:100,hunger:20,thirst:0,wound:0,load:0,parents:[],path:null,
      lactatingUntil:0,trek:null,returning:false,settling:false,provisions:null,flask:0})
  }
  c.size=2
  c.water=12
  c.wood=0
  c.contacts={[h.id]:{at:w.time,x:h.x,z:h.z}}
  spoil(c,c.food-6)
  return {w,c,h,a,b,host,group,stats:w.resilience.stats}
}
function walk(w,c,group) {
  for(let i=0;i<130 && c.relocation;i++) {
    w.time++
    for(const p of group) if(p.tribe===c.id)seasonalStep(w,p,c)
    campSupport(w,group,log)
    assert.equal(energyBalance(w),0)
  }
  assert.ok(!c.relocation)
}

test('A small band travels to a remembered hearth before becoming residents',()=>{
  const {w,c,h,a,b,group,stats}=camps()
  const stock=h.food
  campSupport(w,group,log)
  assert.equal(stats.fusionAttempts,1)
  assert.equal(a.tribe,c.id)
  assert.equal(h.food,stock)
  assert.equal(energyBalance(w),0)
  walk(w,c,group)
  assert.equal(stats.fusions,1)
  assert.equal(stats.fusionPeople,2)
  assert.equal(a.tribe,h.id)
  assert.equal(b.tribe,h.id)
  assert.equal(c.size,0)
  assert.equal(h.food,stock+6)
  assert.ok(w.movements.at(-1).at>w.movements.at(-1).start)
})

test('Relatives, vanished hosts and overfull camps cannot trigger remote settlement',()=>{
  for(const reason of ['kin','gone','full']) {
    const {w,c,h,a,b,host,group,stats}=camps()
    if(reason==='kin')a.parents=b.parents=[host.id]
    if(reason==='gone')h.size=0
    if(reason==='full')h.size=17
    campSupport(w,group,log)
    assert.equal(stats.fusionAttempts,1)
    walk(w,c,group)
    assert.equal(a.tribe,c.id)
    assert.equal(stats.fusionReturns,1)
    assert.equal(stats.fusions,undefined)
    assert.equal(c.food,6)
  }
})

test('No departure when a local match exists, a worker is retrieving a cache, or a route is stale',()=>{
  for(const reason of ['local','busy','stale','disabled']) {
    const {w,c,b,group}=camps()
    if(reason==='local')b.sex=1
    if(reason==='busy')b.errand={cache:true}
    if(reason==='stale')w.time+=yearHours(w)+6*DAY
    if(reason==='disabled')w.resilience.support=false
    campSupport(w,group,log)
    assert.ok(!c.relocation)
    assert.equal(energyBalance(w),0)
  }
})

test('Food requests can start ahead of a deficit but the gift arrives only with its courier',()=>{
  const {w,c,h,a,b,group,stats}=camps()
  spoil(c,4)
  seekHelp(w,c,[a,b],log)
  assert.ok(!a.errand)
  seekHelp(w,c,[a,b],log,3)
  assert.ok(!a.errand)
  seekHelp(w,c,[a,b],log,1)
  assert.equal(stats.supportAttempts,1)
  const stock=c.food
  const cache={owner:h.id,x:h.x,z:h.z,stock:withdraw(h,6*dayFood)}
  w.region.saved+=totalKcal(cache.stock)
  w.region.caches.push(cache)
  for(let i=0;i<48 && !a.errand.back;i++) {
    w.time++
    courier(w,a,c,group,log)
    assert.equal(energyBalance(w),0)
  }
  assert.equal(stats.supportAsks,1)
  assert.equal(w.region.retrieved,4*dayFood)
  assert.equal(stats.supportArrivals,undefined)
  assert.equal(c.food,stock)
  for(let i=0;i<48 && a.errand;i++) {
    w.time++
    courier(w,a,c,group,log)
    assert.equal(energyBalance(w),0)
  }
  assert.equal(stats.supportArrivals,1)
  assert.equal(stats.supportDelivered,4*dayFood)
})

test('A forecast can justify a dawn food request, but retrieval has priority and plenty defers it',()=>{
  for (const reason of ['safe','warning','cache','report','moved']) {
    const {w,c,h,b,group,stats}=camps()
    b.sex=1
    c.outlook={perPerson:dayFood,gap:reason==='safe'?0:2}
    if(reason==='cache')b.errand={cache:true}
    if(reason==='report')c.provisionNews={[h.id]:{surplus:false,at:w.time}}
    if(reason==='moved')h.relocation={site:2}
    campSupport(w,group,log)
    if(reason==='moved') {
      // The visitor cannot learn about a distant move without going there.
      assert.equal(stats.supportAttempts,1)
      const p=group.find(q=>q.errand)
      for(let i=0;i<49;i++) {
        w.time++
        courier(w,p,c,group,log)
      }
      assert.equal(stats.supportAsks,undefined)
    } else assert.equal(stats.supportAttempts,reason==='warning'?1:undefined)
    assert.equal(energyBalance(w),0)
  }
})
