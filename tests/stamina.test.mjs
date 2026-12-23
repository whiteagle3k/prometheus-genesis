import test from 'node:test'
import assert from 'node:assert/strict'
import { annualIsland } from '../src/annualPersistence.js'
import { capacity, endurance, hungerDamage, startCondition } from '../src/stamina.js'
import { useReserve, storeSurplus } from '../src/provisioning.js'
import { totalKcal, hungerKcal, energyBalance } from '../src/nutrition.js'
import { staminaPace } from '../src/island.js'
import { Timeline } from '../src/timeline.js'

function fixture(age=26) {
  const w={time:0,yearDays:365,region:{km:0.2},resilience:{stats:{}},provisioning:{used:0}}
  const p={body:{mass:60,fatigue:1},born:-8760*age,sex:0,hunger:0,thirst:0,hp:100}
  startCondition(w,p)
  return [w,p]
}
function hours(w,p,n,action,distance,load=0) {
  p.action=action
  for(let i=0;i<n;i++) {
    w.time++
    endurance(w,p,distance,{load})
  }
  return p.stamina
}
test('An ordinary walk, loaded return and running differ at equal distance. Map scale cancels out',()=>{
  const walk=hours(...fixture(),8,'home',3)
  const loaded=hours(...fixture(),8,'home',3,5)
  const run=hours(...fixture(),8,'hunt',3)
  assert.ok(walk>loaded && loaded>run)
  const [w,p]=fixture()
  w.region.km/=2
  assert.equal(hours(w,p,8,'hunt',6),run)
  assert.equal(w.resilience.stats.runHours,8)
  assert.equal(staminaPace({}),1)
  assert.ok(staminaPace({stamina:15})<staminaPace(p))
})
test('Pausing and sleeping restore stamina. Moving towards a shelter does not count as sleep',()=>{
  const [w,p]=fixture()
  const run=hours(w,p,12,'flee',4)
  const pause=hours(w,p,1,'idle',0)
  assert.ok(pause>run)
  const debt=p.sleepDebt
  assert.ok(hours(w,p,1,'sleep',3)<pause)
  assert.ok(p.sleepDebt>debt)
  assert.ok(hours(w,p,6,'sleep',0)>pause)
  assert.equal(p.sleepDebt,0)
  assert.equal(w.resilience.stats.restHours,6)
})
test('Repeated sleep restriction impairs work even with food. Hunger reduces recovery without minting calories',()=>{
  const [w,p]=fixture(), [v,q]=fixture()
  for(let d=0;d<6;d++){
    hours(w,p,17,'home',2)
    hours(w,p,7,'sleep',0)
    hours(v,q,21,'home',2)
    hours(v,q,3,'sleep',0)
  }
  assert.ok(q.sleepDebt>p.sleepDebt && q.stamina<p.stamina)
  assert.equal(p.hp,100)
  q.hunger=99
  q.stamina=0
  q.reserve=0
  assert.ok(hours(v,q,2,'sleep',0)<20)
  assert.equal(q.reserve,0)
  assert.equal(v.provisioning.used,0)
})
test('Reaching zero stamina alone does not kill. Sustained sleepless exertion damages health',()=>{
  const [w,p]=fixture()
  p.stamina=0
  hours(w,p,1,'hunt',3)
  assert.equal(p.hp,100)
  hours(w,p,62,'hunt',3)
  assert.ok(w.resilience.stats.collapseHours>0 && p.hp<100 && p.hp>0)
  p.hp=.1
  hours(w,p,1,'hunt',3)
  assert.equal(p.fatal,'Exhaustion')
  const [v,q]=fixture(2)
  hours(v,q,120,'hunt',3)
  assert.equal(q.hp,100)
  assert.equal(v.resilience.stats.collapseHours,undefined)
})
test('Reserve draws cover unmet demand once. Growth increases capacity without filling it',()=>{
  const [w,p]=fixture(5)
  const initial=p.reserve
  assert.equal(initial,w.resilience.stats.initialKcal)
  assert.equal(useReserve(w,p,85),85)
  assert.equal(useReserve(w,p,86),85)
  assert.equal(p.reserve,initial-hungerKcal)
  assert.equal(w.provisioning.used,hungerKcal)
  const childDamage=hungerDamage(w,p)
  w.time+=13*8760
  assert.ok(capacity(w,p)>p.fatLimit)
  assert.ok(hungerDamage(w,p)<childDamage)
  assert.equal(p.reserve,initial-hungerKcal)
  assert.ok(useReserve(w,p,85+initial/hungerKcal)>85)
  assert.equal(p.reserve,0)
  assert.equal(w.provisioning.used,initial)
  assert.equal(useReserve(w,p,100),100)
})
test('The age-damage sensitivity switch keeps body reserves but restores the earlier injury rule',()=>{
  const [w,p]=fixture(4)
  assert.ok(hungerDamage(w,p)>0.32)
  w.resilience.ageDamage=false
  assert.equal(hungerDamage(w,p),0.32)
  assert.ok(p.reserve>0)
  assert.equal(useReserve(w,p,87),85)
})
test('Restoring reserves consumes food, never bypasses the common stock or counts storage losses twice',()=>{
  const w=annualIsland(6648,'resilient'),c=w.tribes[0]
  const p=w.people.find(p=>p.tribe===c.id && w.time-p.born>=18*8760)
  Object.assign(p,{x:c.x,z:c.z,hunger:0})
  const before=totalKcal(c.diet.stock),body=p.reserve
  storeSurplus(w,c,[p])
  assert.ok(p.reserve>body && p.reserve<=p.fatLimit)
  assert.equal(p.reserve-body,w.provisioning.stored)
  assert.equal(before-totalKcal(c.diet.stock),p.reserve-body+w.provisioning.storageCost)
  assert.equal(energyBalance(w),0)
})
test('Restoring and rewinding preserve stamina, camp memory, wolf observations and the climate stream',()=>{
  const measure=w=>JSON.stringify([w.seed,w.climate.seed,w.people.map(p=>[p.stamina,p.sleepDebt,p.reserve,p.hp,p.action]),
    w.resilience,w.tribes.map(c=>[c.outlook,c.diet.stock]),w.animals.filter(a=>a.kind===7).map(a=>a.kcal)])
  for(const key of ['resilient','resilientCold']) {
    const t=Timeline.fresh(annualIsland(731,key))
    for(let i=0;i<42;i++)t.advance()
    const mid=measure(t.current)
    for(let i=0;i<36;i++)t.advance()
    const restored=Timeline.restore(JSON.parse(JSON.stringify(t.snapshot())))
    restored.seek(restored.start+42)
    assert.ok(restored.rebuild(Infinity))
    assert.ok(measure(restored.current)===mid)
    t.advance()
    restored.seek(restored.latest.time)
    restored.advance()
    assert.ok(measure(restored.current)===measure(t.current))
  }
})
