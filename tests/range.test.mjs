import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rangeTrial,mainlandRegions} from '../src/annualPersistence.js'
import {DAY,yearHours} from '../src/species.js'
import {Timeline} from '../src/timeline.js'
import {continueBasket,digQuarter,gatherHour,planBasket} from '../src/gathering.js'
import {childrenFirst} from '../src/households.js'
import {packForMove} from '../src/seasonalMoves.js'
import {dayFood,deliver,energyBalance,spoil,totalKcal,withdraw} from '../src/nutrition.js'
import {donorReserve,hearthReport,returnStory} from '../src/community.js'
import {gatherNeed} from '../src/seasons.js'
import {bankPath} from '../src/island.js'
import {layoutFor} from '../src/earth.js'
import {describe} from '../experiments/range-land.mjs'
import {checksum} from '../experiments/living-census.mjs'

test('Matched populations, founding stock and terrain, with a larger projected catchment',()=>{
  const a=rangeTrial(6648,'A'),b=rangeTrial(6648,'B'),r=rangeTrial(6648,'R')
  const rows=readFileSync(new URL('../docs/bands/census.csv',import.meta.url),'utf8').trim().split('\n')
  assert.ok(rows.find(l=>l.startsWith('G,6648,0,')).includes(checksum(a)))
  assert.equal(a.range,undefined)
  assert.equal(b.range.adaptive,true)
  assert.equal(r.range.adaptive,false)
  assert.equal(yearHours(b),8760)
  assert.equal(b.region.area,72/.0444)
  assert.equal(b.region.area,r.region.area)
  const small=rangeTrial(6648,'S'),large=rangeTrial(6648,'Q')
  assert.equal(small.region.area,a.region.area)
  assert.equal(large.region.area,b.region.area)
  assert.ok(small.range.adaptive && small.range.portions && !small.range.logistics)
  assert.ok(b.region.km>a.region.km)
  // Opening decisions are already priced in kilometres. Compare the
  // actual founder traits and pedigrees, independent of their first task.
  const founders=w=>w.people.map(p=>[p.id,p.tribe,p.born,p.parents,p.sex,p.alleles,p.genes,p.reserve])
  assert.deepEqual(founders(small),founders(large))
  assert.deepEqual(founders(b),founders(a))
  assert.deepEqual(founders(b),founders(r))
  assert.deepEqual(a.groves.map(g=>[g.x,g.z,g.amount]),b.groves.map(g=>[g.x,g.z,g.amount]))
  assert.deepEqual(a.animals.map(a=>a.kind),b.animals.map(a=>a.kind))
  assert.equal(a.nutrition.initial,b.nutrition.initial)
  assert.ok(b.groves[0].capacity>a.groves[0].capacity)
  assert.ok(b.frontier.herdState.winterStock[0]>a.frontier.herdState.winterStock[0])
  for(const w of [a,b,r])assert.equal(energyBalance(w),0)
})

test('Bounded mainland runs use mapped rivers and physical pixel sizes',()=>{
  assert.throws(()=>rangeTrial(9437,'C'))
  assert.throws(()=>rangeTrial(731,'invalid'))
  for(const id of Object.keys(mainlandRegions)){
    const w=rangeTrial(+id,'C')
    assert.equal(w.setup.geo,'earth')
    assert.equal(w.region.km,.25)
    assert.equal(w.tribes.length,6)
    for(const c of w.tribes)assert.ok(bankPath(layoutFor(w.setup),c,c.spring))
  }
})

test('Union of walking ranges grows more slowly than gross area',()=>{
  const a=describe('A',731),b=describe('B',731)
  for(const m of [a,b]){
    assert.ok(m.short<m.middle && m.middle<m.long && m.long<m.connected)
    assert.ok(m.middle<=6*Math.PI*4**2)
    assert.equal(m.raster.filter((_,i)=>i%2).reduce((a,b)=>a+b),m.width*m.height)
  }
  assert.ok(b.middle>a.middle && b.middle/a.middle<b.area/a.area)
})

test('A dated food report is neither a live lookup nor a credit to the visitor',()=>{
  const w=rangeTrial(731,'B')
  const [c,h]=w.tribes,p=w.people[0]
  const before=c.food
  h.outlook.perPerson=1800
  assert.equal(donorReserve(w,h),h.size*2700)
  const report=hearthReport(w,h)
  assert.ok(report.surplus)
  spoil(h,h.food)
  assert.ok(!hearthReport(w,h).surplus)
  w.time+=8*DAY
  p.heardRoute=report
  returnStory(w,p,c)
  assert.equal(c.provisionNews?.[h.id],undefined)
  p.heardRoute=hearthReport(w,h)
  returnStory(w,p,c)
  assert.equal(c.provisionNews[h.id].surplus,false)
  assert.equal(c.food,before)
  assert.equal(energyBalance(w),0)
})

test('Autumn planning changes decisions without adding food or winter production',()=>{
  const w=rangeTrial(6648,'B'),c=w.tribes[0]
  w.time=190*DAY
  assert.equal(gatherNeed(w,c,.7),1.12)
  assert.equal(w.range.stats.autumnEffort,1)
  w.time=295*DAY
  assert.equal(gatherNeed(w,c,.7),.7)
  const root=w.groves.find(g=>g.kind===3)
  root.amount=0
  root.daily(w)
  assert.equal(root.amount,0)
  assert.equal(energyBalance(w),0)
})

test('Restoring and rewinding a mainland scenario preserves social rules and geography',()=>{
  const w=rangeTrial(2089,'C'),t=Timeline.fresh(w)
  assert.equal(t.origin.rules.range,'C')
  const start=checksum(t.current)
  for(let i=0;i<48;i++)t.advance()
  const end=checksum(t.current)
  t.seek(8)
  while(!t.rebuild(1000)){}
  assert.equal(checksum(t.current),start)
  while(t.reviewing)t.advance()
  assert.equal(checksum(t.current),end)
  assert.equal(energyBalance(t.current),0)
})

test('An empty-handed hungry gatherer can finish a two-hour dig and has to carry the unit back',()=>{
  for(const arm of ['B','D','E','F']){
    const w=rangeTrial(4943,arm),c=w.tribes[1]
    const p=w.people.find(p=>p.tribe===c.id)
    const site=w.groves.find(g=>g.kind===3)
    Object.assign(p,{x:c.x,z:c.z,thirst:0,hunger:85,energy:100,load:0})
    p.skills.gather=1
    Object.assign(site,{x:c.x,z:c.z,amount:6})
    const before=c.food
    assert.equal(gatherHour(w,p,site),0)
    w.time++
    const next=actor=>continueBasket(w,actor,c,[site])
    if(arm==='B'||arm==='D'){
      assert.equal(next(p),null)
      continue
    }
    for(const change of [{wound:w.time+1},{energy:9},{returning:true},{thirst:81}])
      assert.equal(next({...p,...change}),null)
    assert.equal(next(p),site)
    assert.equal(gatherHour(w,p,site),1)
    assert.equal(w.range.stats.hungryUnits,1)
    assert.equal(site.available,5)
    assert.equal(p.load,1)
    assert.equal(c.food,before)
    w.time++
    assert.equal(next(p),null)
  }
})

test('A departing carrier can take stored food only from the local cache and only up to the load limit',()=>{
  const w=rangeTrial(731,'F'),c=w.tribes[0],p=w.people[0]
  const stock=withdraw(c,6*dayFood)
  const before=totalKcal(stock)
  const local={owner:c.id,x:c.x,z:c.z,stock}
  const remote={...local,x:c.x+10,stock:withdraw(c,dayFood)}
  w.region.caches=[remote,local]
  c.cacheReports=[{x:c.x,z:c.z,at:1,kcal:before}]
  p.provisions=withdraw(c,dayFood)
  p.rations=1
  const balance=energyBalance(w)
  packForMove(w,c,[p])
  assert.equal(p.rations,4)
  assert.equal(totalKcal(local.stock),before-3*dayFood)
  assert.equal(c.cacheReports[0].kcal,totalKcal(local.stock))
  assert.equal(totalKcal(remote.stock),dayFood)
  assert.equal(energyBalance(w),balance)
  packForMove(w,c,[p])
  assert.equal(w.range.stats.packedKcal,3*dayFood)
})

test('A quarter hour of digging produces real divisible food before a full field unit is reached',()=>{
  const w=rangeTrial(731,'Q'),c=w.tribes[0],p=w.people[0]
  Object.assign(p,{x:c.x,z:c.z,load:0,energy:100,thirst:0,hunger:88})
  p.skills.gather=1
  const site=w.groves.find(g=>g.kind===3)
  Object.assign(site,{x:c.x,z:c.z,amount:2})
  assert.equal(site.pieces,20)
  const job={...planBasket(w,p,c,site),credit:0}
  const before=totalKcal(c.diet.stock)
  const balance=energyBalance(w)
  assert.equal(digQuarter(w,p,site,job),4)
  assert.equal(w.range.stats.dugKcal,460)
  assert.equal(w.range.stats.fieldKcal,345)
  assert.equal(p.hunger,88-345/48)
  assert.equal(p.load,0.05)
  assert.equal(site.available,1.8)
  assert.equal(totalKcal(c.diet.stock),before)
  deliver(c,p)
  assert.equal(totalKcal(c.diet.stock),before+115)
  assert.equal(energyBalance(w),balance)
})

test('Small root patches deplete exactly with no duplication across gatherers or overtime',()=>{
  const w=rangeTrial(6648,'Q'),c=w.tribes[0]
  const g=w.groves.find(x=>x.kind===10)
  Object.assign(g,{x:c.x,z:c.z,amount:0.25})
  const before=totalKcal(c.diet.stock)
  for(const p of w.people.slice(0,2)){
    Object.assign(p,{x:c.x,z:c.z,load:0,thirst:0,energy:100,hunger:85})
    gatherHour(w,p,g)
    if(p.load)deliver(c,p)
  }
  assert.equal(g.available,0)
  assert.equal(w.range.stats.dugKcal,530)
  assert.equal(totalKcal(c.diet.stock)-before,530)
  assert.equal(energyBalance(w),0)
})

function rationCase(amount){
  const w=rangeTrial(731,'H'), c=w.tribes[0]
  const [a,b]=w.people
  const child=w.people[8],baby=w.people[6]
  for(const p of [a,b,child,baby])Object.assign(p,{x:c.x,z:c.z,hunger:90})
  baby.born=w.time-24
  const stock=totalKcal(c.diet.stock)
  spoil(c,(stock-amount)/dayFood)
  assert.equal(totalKcal(c.diet.stock),amount)
  assert.equal(energyBalance(w),0)
  return {w,c,a,b,child,baby}
}

test('A hungry adult gets the last ration before a child with a small deficit and a milk-only infant',()=>{
  const {w,c,a,b,child,baby}=rationCase(960)
  b.x+=10
  b.hunger=109
  child.hunger=15
  childrenFirst(w,[baby,child,b,a])
  assert.equal(a.hunger,70)
  assert.equal(child.hunger,15)
  assert.equal(baby.hunger,90)
  assert.equal(b.hunger,109)
  assert.equal(c.food,0)
  assert.equal(energyBalance(w),0)
})

test('Short meals level the largest deficits first, independently of census order',()=>{
  for(const reverse of [true,false]){
    const {w,c,a,b,child}=rationCase(1440)
    b.hunger=80
    child.hunger=60
    const people=[a,b,child]
    childrenFirst(w,reverse?people.reverse():people,c)
    assert.deepEqual([a.hunger,b.hunger,child.hunger],[70,70,60])
    assert.equal(w.range.stats.shortMeals,1)
    assert.equal(energyBalance(w),0)
  }
})

test('A local keeper can open stored food for adults, inaccessible stores stay untouched',()=>{
  const {w,c,a,b}=rationCase(1920)
  const stock=withdraw(c,1920)
  const cache={owner:c.id,x:c.x+12,z:c.z,stock}
  w.region.caches.push(cache)
  childrenFirst(w,[a,b])
  assert.equal(totalKcal(stock),1920)
  cache.x=c.x
  childrenFirst(w,[a,b])
  assert.equal(totalKcal(stock),0)
  assert.deepEqual([a.hunger,b.hunger],[70,70])
  assert.equal(energyBalance(w),0)
})
