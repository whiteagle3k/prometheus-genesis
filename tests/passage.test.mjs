import test from 'node:test'
import assert from 'node:assert/strict'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {checksum} from '../experiments/living-census.mjs'
import {changeHome} from '../src/settlements.js'
import {departFamily,travelFamilies,travelStep,roadMeal} from '../src/passage.js'
import {spend,totalKcal} from '../src/nutrition.js'
import {bankWork} from '../src/leanSeason.js'
import {nurse} from '../src/households.js'
import {tick} from '../src/world.js'
import {dist} from '../src/island.js'

test('AB begins with identical AA people, animals, pregnancies and terrain',()=>{
  for(const seed of studySeeds){
    const a=rangeTrial(seed,'AA'),b=rangeTrial(seed,'AB')
    b.range.mode='AA'
    for(const k of ['crossing','reunion','passages'])delete b[k]
    assert.equal(checksum(b),checksum(a))
  }
})

function journey(){
  const w=rangeTrial(731,'AB')
  const [from,to]=w.tribes
  const p=w.people.find(q=>q.tribe===from.id && w.time-q.born>=18*8760)
  const child=w.people.find(q=>q.tribe===from.id && q!==p)
  for(const q of [p,child])Object.assign(q,{x:from.x,z:from.z,stay:{home:from.id,party:p.id,seasonal:true}})
  child.born=w.time-4*8760
  const stock=totalKcal(from.diet.stock)
  assert.ok(departFamily(w,[p,child],from,to))
  assert.equal(stock,totalKcal(from.diet.stock)+totalKcal(p.provisions))
  return {w,p,child,from,to}
}

test('A dated invitation gives no remote membership and an adult pays for meals in transit',()=>{
  const {w,p,child,from,to}=journey()
  const stock=totalKcal(to.diet.stock)
  child.hunger=35
  const before=totalKcal(p.provisions)
  roadMeal(w,child,from)
  assert.ok(w.crossing.onRoadKcal>0)
  assert.equal(totalKcal(p.provisions)+w.crossing.onRoadKcal,before)
  p.x=to.x;p.z=to.z
  travelFamilies(w,changeHome,()=>{})
  assert.equal(p.tribe,from.id)
  assert.equal(totalKcal(to.diet.stock),stock)
  child.x=to.x;child.z=to.z
  travelFamilies(w,changeHome,()=>{})
  assert.equal(w.passages.length,0)
  assert.equal(w.crossing.arrivals,1)
  assert.equal(p.tribe,to.id)
  assert.equal(child.tribe,to.id)
  assert.equal(p.stay.arrived,w.time)
  assert.equal(totalKcal(to.diet.stock),stock+before-w.crossing.onRoadKcal)
})

test('Closing a destination turns the family back without depositing there',()=>{
  const {w,p,child,from,to}=journey()
  const stock=totalKcal(to.diet.stock)
  for(const q of [p,child])Object.assign(q,{x:to.x,z:to.z})
  to.closed=w.time
  travelFamilies(w,changeHome,()=>{})
  assert.equal(w.crossing.turnbacks,1)
  assert.equal(child.tribe,from.id)
  assert.equal(totalKcal(to.diet.stock),stock)
  assert.ok(p.settling && !p.passage && !p.stay)
})

test('A carried child follows a nearby adult and adds a one-leg cost',()=>{
  const {w,p,child,from}=journey()
  child.born=w.time-8760
  child.body.mass=10
  travelStep(w,p)
  assert.equal(dist(p,child),0)
  assert.equal(p.carriedMass,10)
  spend(w,from,p,2,1,p)
  const loaded=p.lastKcal
  assert.equal(p.carriedMass,undefined)
  spend(w,from,p,2,1,p)
  assert.ok(loaded>p.lastKcal)
})

test('Only overlapping fishing work can teach. Practice and lessons stay separate',()=>{
  const w=rangeTrial(731,'AB'),r=w.fish[0],[a,b]=w.people
  for(const p of [a,b])Object.assign(p,{tribe:0,x:r.x,z:r.z,action:'fish',load:0,work:{uid:r.uid}})
  a.practice={fish:12};b.practice={fish:1}
  bankWork(w,a,r)
  w.time+=2
  bankWork(w,b,r)
  assert.equal(w.crossing.coached,0)
  bankWork(w,a,r)
  assert.equal(b.bankLessons,1)
  assert.equal(b.practice.fish,1)
  bankWork(w,b,r)
  assert.equal(w.crossing.coached,1)
})

test('A JSON checkpoint continues the same population and clears pending milk requests',()=>{
  const w=rangeTrial(731,'AB')
  for(let i=0;i<48;i++)tick(w)
  const copy=JSON.parse(JSON.stringify(w))
  for(let i=0;i<24;i++){tick(w);tick(copy)}
  // Hydration may insert keys in a different order. Compare all saved values.
  assert.deepEqual(JSON.parse(JSON.stringify(w)),JSON.parse(JSON.stringify(copy)))
  assert.deepEqual(w.reunion.waiting,[])
  assert.equal(w.reunion.after,false)
})

test('An orphan can use only the remaining donor allowance after movement',()=>{
  const w=rangeTrial(731,'AB')
  const [child,mother,donor]=w.people
  const camp=w.tribes[0]
  Object.assign(child,{tribe:0,x:camp.x,z:camp.z,born:w.time-100,parents:[mother.id],hunger:40})
  mother.died=w.time-1
  Object.assign(donor,{tribe:0,sex:1,lactatingUntil:w.time+24,x:camp.x+5,z:camp.z,
    youngest:null,hunger:20,milkAt:w.time,milkUsed:20})
  const alive=[child,donor]
  const before=w.households.stats.milk
  nurse(w,child,alive)
  assert.deepEqual(w.reunion.waiting,[child.id])
  w.reunion.after=true
  donor.x=camp.x
  nurse(w,child,alive)
  assert.equal(w.households.stats.milk-before,10)
  assert.equal(donor.milkUsed,30)
  assert.ok(donor.hunger>20)
  assert.deepEqual(w.reunion.waiting,[child.id])
})
