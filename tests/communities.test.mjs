import { depart, travel } from '../src/encounters.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, canDepart } from '../src/world.js'
import { energyBalance, withdraw, dayFood } from '../src/nutrition.js'
import { shareMeal, foodSecurity, reportPatch, searchRoute, storeSurplus, useReserve } from '../src/provisioning.js'
import { reunite } from '../src/settlements.js'
import { competing, council, masterLine, mediation, observedPartner } from '../src/crystalCulture.js'
import { Timeline } from '../src/timeline.js'
import { yearHours } from '../src/species.js'
import { hydrate } from '../src/resources.js'

const options = { nutrition: true, demography: true, cooperation: true, magic: true, crystalCulture: true }
const make = () => create(6648, 12, options)
const asJSON = x => JSON.parse(JSON.stringify(x))

test('The last ration is shared locally, including children but no second infant meal', () => {
  const w = make(), c = w.tribes[0]
  const group = w.people.slice(0, 4)
  for (const p of group) Object.assign(p, { x: c.x, z: c.z, hunger: 80 })
  group[0].born = w.time - 2 * yearHours(w)
  group[3].x += 10
  const waste = withdraw(c, (c.food - 1) * dayFood)
  waste.forEach((v, i) => { c.diet.waste[i] += v })
  shareMeal(w, c, group)
  assert.deepEqual(group.map(p => p.hunger), [80,55,55,80])
  assert.equal(w.provisioning.children, 1)
  assert.equal(w.provisioning.shared, dayFood)
  assert.equal(energyBalance(w), 0)
  assert.equal(c.food, 0)
  shareMeal(w, c, group)
  assert.equal(w.provisioning.shared, dayFood)
})

test('Food security scales with mouths and excludes distant or foreign caches', () => {
  const w = make(), c = w.tribes[0]
  c.size = 4
  c.food = 2
  for (const [owner, dx] of [[1,0],[0,20],[0,0]]) {
    w.provisioning.caches.push({ owner, x: c.x + dx, z: c.z, stock: [2*dayFood,0,0] })
  }
  assert.equal(foodSecurity(w,c),1)
  c.size = 8
  assert.equal(foodSecurity(w,c),0.5)
})

test('A plant report is an expiring observation, with no remote harvest', () => {
  const w = make(), c = w.tribes[0], p = w.people[2]
  Object.assign(p,{ x: c.x+11, z: c.z })
  delete c.foodReports
  const g = { x: p.x, z: p.z, available: 2, uid: 49 }
  reportPatch(w,p,c,g)
  assert.ok(!c.foodReports)
  p.x = c.x
  reportPatch(w,p,c,null)
  c.food = 0
  g.available = 0
  assert.equal(searchRoute(w,p,c,8).uid,49)
  assert.equal(c.food,0)
  w.time += 8*24
  assert.equal(searchRoute(w,p,c,8),undefined)
})

test('A small household must know a provisioned host and walk to it', () => {
  const w = make(), c = w.tribes[1], host = w.tribes[3]
  const p = w.people[12]
  Object.assign(p,{ x:c.x, z:c.z })
  c.size = 1
  assert.equal(reunite(w,c,[p],assert.fail),false)
  c.parent = host.id
  host.food = host.water = 30
  const pos = [p.x,p.z]
  assert.equal(reunite(w,c,[p],()=>{}),true)
  assert.equal(p.tribe,host.id)
  assert.ok(p.settling)
  assert.deepEqual([p.x,p.z],pos)
  assert.equal(host.food,30)
})

test('A school needs practicing pupils and a successor must earn local support', () => {
  const w = make(), c = w.tribes[0]
  const [a,b,x,y,z] = w.people.slice(2,7)
  const members = [a,b,x,y,z]
  for (const p of members) {
    Object.assign(p,{ born:w.time - 22*yearHours(w), methods:[0], crystalUses:[8,0,0], x:c.x, z:c.z })
  }
  b.parents = [a.id,1]
  x.parents = [b.id,0]
  b.crystalMentors = x.crystalMentors = { 0:a.id }
  x.crystalUses[0] = 0
  const update = () => council(w,members,()=>{})
  update()
  assert.equal(w.magic.society.schools.length,0)
  assert.equal(masterLine(w,x,0).length,0)
  x.crystalUses[0] = 8
  update()
  assert.equal(c.speaker,a.id)
  assert.equal(masterLine(w,x,0).length,3)
  b.bonds[a.id] = x.bonds[a.id] = 50
  assert.ok(mediation(w,b,x)>0)
  a.died = w.time
  update()
  assert.equal(c.speaker,undefined)
  y.crystalMentors = z.crystalMentors = { 0:b.id }
  update()
  update()
  assert.equal(c.speaker,b.id)
  assert.equal(w.magic.society.stats.familySuccessions,1)
  z.tribe++
  update()
  assert.equal(c.speaker,undefined)
})

test('Preferences require demonstrated skill and competition needs a usable scarce charge', () => {
  const w = make(), d = w.deposits[0]
  const [p,q,r] = w.people.slice(2,5)
  for (const a of [p,q,r]) Object.assign(a,{ x:d.x,z:d.z,action:'study',mineral:d.uid })
  q.x += 1
  r.x += 1.1
  p.methods = [0]
  p.genes.curious = 1
  r.crystalUses = [9,0,0]
  assert.equal(observedPartner(w,p,[q,r],q),q)
  r.ember = w.time+1
  assert.equal(observedPartner(w,p,[q,r],q),r)
  assert.ok(competing(w,p,q))
  d.charge = 850
  assert.ok(!competing(w,p,q))
  d.amount = 0
  assert.ok(!competing(w,p,q))
})

test('New cooperation and schools replay exactly, disabled rules stay absent', () => {
  const w = make(), t = Timeline.fresh(w)
  assert.ok(t.origin.rules.cooperation && t.origin.rules.crystalCulture)
  for (let i=0;i<120;i++) t.advance()
  const ref = asJSON(t.current)
  const other = hydrate(asJSON(t.current))
  const restored = Timeline.restore(asJSON(t.snapshot()))
  restored.seek(32)
  restored.rebuild(Infinity)
  while (restored.current.time < ref.time) restored.advance()
  assert.deepEqual(asJSON(restored.current),ref)
  for (let i=0;i<100;i++) {tick(other);t.advance()}
  assert.deepEqual(asJSON(t.current),asJSON(other))
  assert.equal(energyBalance(t.current),0)
  const plain = create(6648,12,{...options,magic:false,cooperation:false})
  assert.ok(!plain.magic && !plain.provisioning)
})

test('A body reserve pays hunger only after funded surplus meals', () => {
  const w = make(), c = w.tribes[0], p = w.people[2]
  Object.assign(p,{ x:c.x, z:c.z, hunger:20 })
  assert.equal(useReserve(w,p,105),105)
  const before = c.diet.stock[0]
  storeSurplus(w,c,[p])
  const paid = before - c.diet.stock[0]
  assert.ok(paid>0)
  assert.equal(p.reserve + w.provisioning.storageCost, paid)
  const saved = p.reserve
  assert.equal(useReserve(w,p,80),80)
  assert.equal(useReserve(w,p,109),109 - saved/48)
  assert.equal(useReserve(w,p,109),109)
  assert.equal(w.provisioning.used,saved)
  assert.equal(energyBalance(w),0)
  c.diet.stock.fill(0)
  c.food = 0
  storeSurplus(w,c,[p])
  assert.equal(p.reserve,0)
})

test('An aborted expedition cannot overwrite the remaining ration', () => {
  const w = make(), c = w.tribes[0], p = w.people[2]
  Object.assign(p, { x: c.x, z: c.z, returning: false, trek: null, rations: 1,
    provisions: withdraw(c, dayFood), flask: 1 })
  const before = c.food
  depart(w, p, c, w.tribes[1], false)
  assert.equal(p.rations, 2)
  assert.equal(c.food, before - 1)
  assert.equal(energyBalance(w), 0)
  p.trek = null
  travel(w, p, c, true, assert.fail)
  assert.equal(p.rations, 0)
  assert.equal(c.food, before + 1)
  assert.equal(energyBalance(w), 0)
})

test('Hungry scouts need a known target and enough supplies to risk a raid', () => {
  const w = make(), c = w.tribes[0], p = w.people[2]
  p.genes.empathy = 0.3
  p.knownCamp = 1
  c.food = c.size - 1
  p.sawCamp = false
  assert.ok(!canDepart(w, p, c))
  p.sawCamp = true
  assert.ok(canDepart(w, p, c))
  c.food = 2
  assert.ok(!canDepart(w, p, c))
  c.food = c.size + 2
  p.sawCamp = false
  assert.ok(canDepart(w, p, c))
})
