import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { Animal, Carcass, hydrate } from '../src/resources.js'
import { wolfMean, wolfReference, wolfRequirement, fieldMeatKcal } from '../src/calibration.js'
import { balance, closeKin, huntTogether, pupLoss, WOLF } from '../src/wolves.js'
import { metabolicHour, residual } from '../src/reserves.js'
import { Timeline } from '../src/timeline.js'
import { DAY, yearHours } from '../src/species.js'
import { dist } from '../src/island.js'
import { annualIsland } from '../src/annualPersistence.js'

const island = persistence => annualIsland(731,persistence || 'control')
const pack = w => w.animals.filter(a=>a.kind===WOLF)

test('Annual trials start with the same animals and people and only change the selected rules',()=>{
  assert.throws(()=>create(731,12,{persistence:'wolves'}), /365-day/)
  assert.throws(()=>island('unknown'), /Invalid annual island/)
  const control = island(false)
  assert.equal(control.persistence,undefined)
  assert.equal(pack(control).length,8)
  for (const mode of ['wolves','mobility','combined']) {
    const w=island(mode)
    assert.equal(yearHours(w),8760)
    assert.equal(w.avoidCamps,true)
    assert.deepEqual(w.animals,control.animals)
    assert.deepEqual(w.people,control.people)
    assert.equal(w.seed,control.seed)
    assert.equal(!!w.seasonalMoves,mode!=='wolves')
    assert.equal(wolfReference(w),mode==='mobility'?wolfMean:Math.round(15800/4.184))
  }
})

test('Replay reconstructs the treatment from its seed and preserves the opening decisions',()=>{
  const history=Timeline.fresh(island('combined'))
  const restored=Timeline.restore(JSON.parse(JSON.stringify(history.snapshot())))
  assert.equal(restored.origin.rules.persistence,'combined')
  const replay=hydrate(JSON.parse(restored.first))
  for(let h=0;h<24;h++){
    tick(history.current)
    tick(replay)
  }
  assert.deepEqual(replay.persistence,history.current.persistence)
  assert.deepEqual(replay.links.wolves,history.current.links.wolves)
  assert.deepEqual(replay.seasonalMoves,history.current.seasonalMoves)
  assert.equal(replay.seed,history.current.seed)
})

test('Only offspring use the winter age threshold and close kin remain ineligible',()=>{
  for(const mode of [false,'wolves']){
    const w=island(mode), [sire,dam]=pack(w)
    for (const sex of [0,1]) {
      const young = new Animal(w,dam,WOLF,[dam,sire],sex)
      const months = mode ? 22 : sex ? 24 : 36
      assert.equal(young.maturity,months*730)
      assert.equal(young.adult(young.born+young.maturity-1),false)
      assert.equal(young.adult(young.born+young.maturity),true)
      assert.ok(closeKin(young,sire) && closeKin(young,dam))
      assert.equal(dam.breedingMonths,undefined)
    }
  }
})

test('After four weeks a nearby adult can pay for an orphan’s meal',()=>{
  const w=island('wolves'), [helper,dam]=pack(w)
  const pup=new Animal(w,helper,WOLF,[dam,helper],1)
  pup.pack=helper.pack
  w.animals.push(pup)
  w.time=pup.born+28*DAY-1
  metabolicHour(w,helper,null,[helper])
  const before=helper.kcal
  metabolicHour(w,pup,null,[helper])
  assert.equal(helper.kcal,before)
  w.time++
  const previous=pup.kcal
  metabolicHour(w,pup,null,[helper])
  assert.equal(pup.kcal,previous)
  assert.ok(w.links.wolves.milk>0)
  assert.ok(Math.abs(before-helper.kcal-w.links.wolves.milk)<1e-8)
  assert.ok(Math.abs(residual(w))<1e-8)
  helper.pack++
  metabolicHour(w,pup,null,[helper])
  assert.ok(pup.kcal<previous)
  assert.ok(Math.abs(residual(w))<1e-8)
})

test('The emergence hazard only applies while dependent, with a living provider',()=>{
  const w=island('wolves'), [sire,dam]=pack(w)
  const pup=new Animal(w,dam,WOLF,[dam,sire],0)
  let deaths=0
  for(let seed=0;seed<10000;seed++) {
    w.packs.seed=seed
    if(pupLoss(w,pup,dam,4)) deaths++
  }
  assert.ok(Math.abs(6.5*(1-deaths/10000)**56-4.4)<0.15)
  const before=w.packs.seed
  assert.equal(pupLoss(w,pup,null,4),false)
  w.time+=56*DAY
  assert.equal(pupLoss(w,pup,dam,4),false)
  assert.equal(before,w.packs.seed)
})

test('A hungry follower can use fresh local meat once, even without a leader',()=>{
  const near=(a,list,r,valid)=>list.find(b=>dist(a,b)<r && valid(b))
  for(const mode of [false,'wolves']) {
    const w=island(mode), [a]=pack(w)
    metabolicHour(w,a,null,[a])
    assert.equal(a.daily,wolfRequirement(w,a))
    const before=a.kcal
    const meal=new Carcass(w,{...a,kind:1},2,'natural')
    w.carcasses.push(meal)
    const feed=()=>huntTogether(w,a,{group:[a]},near)
    const expires=meal.expires
    meal.expires=w.time
    feed()
    meal.expires=expires
    meal.x+=2
    feed()
    assert.equal(meal.available,2)
    meal.x=a.x
    feed()
    feed()
    assert.equal(meal.available,mode?0:2)
    assert.equal(a.kcal,before+(mode?2*fieldMeatKcal:0))
    assert.equal(balance(w,'natural'),0)
    assert.ok(Math.abs(residual(w))<1e-8)
  }
})
