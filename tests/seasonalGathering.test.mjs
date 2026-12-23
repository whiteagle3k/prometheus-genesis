import test from 'node:test'
import assert from 'node:assert/strict'
import { annualIsland, seasonalVariants, resilienceVariants } from '../src/annualPersistence.js'
import { continueBasket, gatherHour, planBasket, pickingRate } from '../src/gathering.js'
import { plantKcal, energyBalance } from '../src/nutrition.js'
import { patchChoice } from '../src/access.js'
import { tick } from '../src/world.js'
import { hydrate } from '../src/resources.js'
import { Timeline } from '../src/timeline.js'
import { foodPanel } from '../src/nutritionPanel.js'
import { setLanguage } from '../src/i18n.js'

function example() {
  const w = annualIsland(6648, 'seasonal')
  const c = w.tribes[0]
  const p = w.people.find(p => p.tribe === c.id)
  Object.assign(p,{x:c.x,z:c.z,thirst:0,hunger:0,energy:100,load:0})
  p.skills.gather = 1
  const site = w.groves.find(g => g.kind === 3)
  Object.assign(site,{x:c.x,z:c.z,amount:6})
  return {w,c,p,site}
}

test('Four hours of continuous digging charge labour once per unit, preserving credit between hours',()=>{
  const {w,c,p,site} = example()
  const plan = planBasket(w,p,c,site)
  assert.deepEqual(plan,{units:3, hours:4, rate:1955, kcal:2300})
  for (let i=1;i<=4;i++) {
    if (i>1) assert.equal(continueBasket(w,p,c,[site]),site)
    gatherHour(w,p,site)
    assert.equal(p.load,Math.floor(i*1955/2300))
    assert.equal(site.available + p.load,6)
    w.time++
  }
  assert.equal(continueBasket(w,p,c,[site]),null)
  assert.equal(w.foraging.stats.rootBaskets,1)
  assert.equal(w.foraging.stats.topUps,2)
  assert.equal(w.foraging.stats.harvestKcal,3*2300)
  assert.equal(w.foraging.stats.harvestKcal < 4*pickingRate(p,site.kind),true)
})

test('Unfinished effort grants no food. Interrupted trips and exhausted patches preserve the current load',()=>{
  const {w,c,p,site} = example()
  assert.equal(gatherHour(w,p,site),0)
  w.time+=2
  assert.equal(continueBasket(w,p,c,[site]),null)
  assert.equal(gatherHour(w,p,site),0)
  w.time++
  assert.equal(gatherHour(w,p,site),1)
  w.time++
  for (const change of [{hunger:90},{wound:w.time+1},{energy:9},{returning:true},{thirst:81}]) {
    assert.equal(continueBasket(w,{...p,...change},c,[site]),null)
  }
  site.harvest(w,5)
  assert.equal(continueBasket(w,p,c,[site]),null)
  assert.equal(p.load,1)
  assert.equal(site.available,0)
  assert.equal(w.foraging.stats.plantUnits,1)
})

test('A nut harvest respects carrying limits and darkness, and a snapshot offers no imaginary stock',()=>{
  const {w,c,p,site} = example()
  site.kind = 8
  p.skills.gather = 0
  assert.equal(planBasket(w,p,c,site).units,3)
  site.amount = 1
  assert.equal(planBasket(w,p,c,site).units,1)
  const sighting = patchChoice(w,p,c,[site],12,plantKcal)
  assert.equal(sighting,site)
  site.harvest(w,1)
  assert.equal(patchChoice(w,p,c,[site],12,plantKcal),null)
  site.amount = 3
  w.time = 21
  assert.equal(planBasket(w,p,c,site),null)
  assert.equal(patchChoice(w,p,c,[site],12,plantKcal),null)
})

test('Climate and rules preserve the opening world. Rewinding from a save restores the chosen experiment',()=>{
  const baseline = annualIsland(6648,'closed')
  assert.equal(baseline.foraging,undefined)
  for(const name of seasonalVariants) {
    const w=annualIsland(6648,name)
    if(resilienceVariants.includes(name)) {
      assert.deepEqual(w.people.map(({stamina,sleepDebt,reserve,fatLimit,...p})=>p),baseline.people)
    } else assert.deepEqual(w.people,baseline.people)
    assert.deepEqual(w.animals,baseline.animals)
    assert.equal(w.climate.seed,baseline.climate.seed)
    assert.equal(w.foraging.trips,name!=='coldControl')
    const timeline=Timeline.fresh(w)
    for(let i=0;i<20;i++) tick(w)
    const saved=Timeline.restore(JSON.parse(JSON.stringify(timeline.snapshot())))
    const first=hydrate(JSON.parse(saved.first))
    assert.equal(first.foraging.variant,name)
    for(let i=0;i<20;i++) tick(first)
    assert.deepEqual(first.foraging,w.foraging)
    assert.equal(first.seed,w.seed)
    assert.deepEqual(first.tribes.map(c=>c.diet.stock),w.tribes.map(c=>c.diet.stock))
    assert.equal(energyBalance(w),0)
  }
})

test('The seasonal comparison has distinct control labels, translated activity and storage counters',()=>{
  const ui={sub:x=>x+' ',para:x=>x,pack:()=>'',btn:()=>'',seasonalCopy:true}
  const worlds=['closed','seasonal','coldControl','seasonalCold'].map(key=>annualIsland(731,key))
  try {
    for(const lang of ['en','ru','zh','ko']) {
      setLanguage(lang,false)
      const titles=worlds.map(w=>foodPanel(w,ui).split(' · 731')[0])
      assert.equal(new Set(titles).size,4)
      assert.deepEqual(titles.map(t=>t[0]),['A','B','A','B'])
      const text=foodPanel(worlds[1],ui)
      assert.ok(!text.includes('undefined'))
      assert.equal(text.includes('Plant units / baskets'),lang==='en')
    }
  } finally {setLanguage('en',false)}
})
