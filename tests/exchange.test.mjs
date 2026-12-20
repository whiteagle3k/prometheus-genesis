import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { DAY, yearHours } from '../src/species.js'
import { Timeline } from '../src/timeline.js'
import { returnSteps } from '../src/island.js'
import { energyBalance, spoil, dayFood, withdraw } from '../src/nutrition.js'
import {
  hearReport, bringReport, exchangeSalt, exchangeState, grantChance, historyEffect, raidMemory, attackMemory,
  seekHelp, courier,
} from '../src/exchange.js'

const options = { nutrition: true, demography: true, cooperation: true, exchange: true }
const noop = () => {}
const json = x => JSON.parse(JSON.stringify(x))
function setup() {
  const w = create(307, 12, options)
  const c = w.tribes[1]
  const h = w.tribes.find(a => a !== c && returnSteps(a,c) <= 52)
  const [p, worker] = w.people.slice(14, 16)
  const host = w.people[h.id * 12 + 2]
  for (const [a, site] of [[p, c], [worker, c], [host, h]]) {
    Object.assign(a, { x: site.x, z: site.z, hp: 100, hunger: 20, thirst: 10, energy: a === p ? 100 : 70,
      born: w.time - 24 * yearHours(w), ill: 0, trek: null, returning: false, flask: 0, due: null,
      provisions: null, load: 0, path: null })
  }
  spoil(c, c.food - 2)
  c.wood = 0
  c.contacts = { [h.id]: { x: h.x, z: h.z, at: w.time } }
  const go = () => seekHelp(w,c,[p,worker],noop)
  const arrive = () => {
    p.x = h.x
    p.z = h.z
    courier(w,p,c,[p,host],noop)
  }
  const home = () => {
    p.x = c.x
    p.z = c.z
    courier(w,p,c,[p,worker],noop)
  }
  w.exchange.seed = 1
  return { w, c, h, p, worker, host, go, arrive, home, s: w.exchange.stats }
}

test('Balanced binary reciprocity reference has the selected contrast, without guaranteed grants', () => {
  for (const r of [0, 0.14, 0.24, 0.33]) {
    const probability = prior => grantChance(r, prior, 0.5, 0.5, 0, 0, 0)
    assert.ok(Math.abs(probability(1) - probability(0) - r) < 1e-12)
    assert.ok(probability(1) < 1 && probability(0) > 0)
    assert.ok(grantChance(r,0,0.5,0.5,0,1,0) < probability(0))
  }
  assert.throws(() => exchangeState(2, 1))
})

test('A request requires a known route, a spare adult and physical contact', () => {
  const { w, c, h, p, worker, go, s } = setup()
  const contacts = c.contacts
  c.contacts = {}
  go()
  c.contacts = contacts
  seekHelp(w,c,[p],noop)
  assert.equal(s.trips,0)
  go()
  assert.equal(p.errand.host,h.id)
  assert.equal(s.trips,1)
  const before = h.food
  courier(w,p,c,[p,worker],noop)
  assert.equal(h.food,before)
  p.x = h.x
  p.z = h.z
  courier(w,p,c,[p,worker],noop)
  assert.equal(s.requests,0)
  w.time += 2 * DAY
  courier(w,p,c,[p,worker],noop)
  assert.equal(s.missed,1)
  assert.equal(energyBalance(w),0)
})

test('A gift stays on the carrier until it reaches home and creates time-limited goodwill', () => {
  const { w, c, h, p, go, arrive, home, s } = setup()
  go()
  const pantry = c.food
  arrive()
  assert.equal(s.gifts,1)
  assert.equal(c.food,pantry)
  assert.equal(s.delivered,0)
  assert.equal(s.sent,4 * dayFood)
  assert.equal(p.cargo,'aid')
  assert.equal(energyBalance(w),0)
  home()
  assert.equal(c.food,6)
  assert.equal(s.delivered,s.sent)
  assert.equal(s.deliveries,1)
  assert.equal(energyBalance(w),0)
  assert.ok(historyEffect(w,c.id,h.id)>0)
  assert.equal(historyEffect(w,h.id,c.id),0)
  w.time += yearHours(w)
  assert.equal(historyEffect(w,c.id,h.id),0)
  assert.ok(!p.errand && !p.loot && !p.provisions)
})

test('Barter uses actual wood and leaves the donor floor intact', () => {
  const { w,c,h,go,arrive,home,s } = setup()
  c.wood = 4
  h.wood = 1
  spoil(h,h.food - h.size * 1.5 - 0.5)
  go()
  arrive()
  assert.equal(s.trades,1)
  assert.equal(s.gifts,0)
  assert.equal(h.food,h.size*1.5)
  assert.equal(s.sent,dayFood/2)
  home()
  assert.equal(c.wood + h.wood,5)
  assert.equal(h.wood,2)
  assert.equal(energyBalance(w),0)
})

test('Lack of surplus differs from refusal, neither is an attack', () => {
  for (const insufficient of [true,false]) {
    const { w,c,h,go,arrive,home,s } = setup()
    c.wood = 6
    if (insufficient) spoil(h,h.food - h.size)
    else w.exchange.seed = 1950
    go()
    arrive()
    home()
    assert.equal(c.wood,6)
    assert.equal(s.sent,0)
    assert.equal(s.unavailable, Number(insufficient))
    assert.equal(s.refused, Number(!insufficient))
    assert.equal(w.relations.external,0)
    assert.equal(energyBalance(w),0)
    raidMemory(w,h.id,c.id)
    assert.equal(s.afterRefusal, Number(!insufficient))
    assert.equal(historyEffect(w,h.id,c.id),-1)
    attackMemory(w,h.id,c.id)
    assert.equal(historyEffect(w,h.id,c.id),-2)
  }
})

test('A dead courier cannot deliver a second copy', () => {
  const { w,p,go,arrive,s } = setup()
  go()
  arrive()
  p.hp = -100
  tick(w)
  assert.equal(p.died,w.time)
  assert.equal(s.lost,4 * dayFood)
  assert.equal(s.delivered,0)
  assert.equal(energyBalance(w),0)
  assert.ok(!p.errand && !p.loot)
})

test('Snapshots preserve live shipments, branches change draws, old worlds retain their rules', () => {
  const { w,p,go,arrive } = setup()
  go()
  arrive()
  const timeline = new Timeline(w)
  const snapshot = json(timeline.snapshot())
  const resumed = Timeline.restore(snapshot)
  assert.equal(resumed.current.people[p.id].errand.kcal,4 * dayFood)
  assert.equal(Timeline.restore(snapshot,9).current.exchange.seed,9 ^ exchangeSalt)
  for (let i=0;i<80;i++) {
    timeline.advance()
    resumed.advance()
  }
  assert.deepEqual(json(resumed.current),json(timeline.current))
  assert.equal(energyBalance(resumed.current),0)
  const old = Timeline.fresh(create(731,12,{...options,exchange:false}))
  old.origin.version = 9
  assert.ok(!Timeline.restore(json(old.snapshot())).current.exchange)
  assert.ok(!create(731,12,{exchange:true}).exchange)
  const fresh = Timeline.fresh(create(731,12,{...options,reciprocity:0.14}))
  assert.equal(fresh.origin.rules.reciprocity,0.14)
  for (let i=0;i<72;i++) fresh.advance()
  const restored = Timeline.restore(json(fresh.snapshot()))
  restored.seek(14)
  restored.rebuild(Infinity)
  while (restored.current.time < fresh.current.time) restored.advance()
  assert.deepEqual(json(restored.current),json(fresh.current))
})

test('Emergency cache arm only opens the donor’s own on-site reserves', () => {
  for (const mode of ['sealed', 'remote', 'foreign', 'local']) {
    const {w,h,go,arrive,home,s} = setup()
    w.exchange.openCache = mode !== 'sealed'
    s.cacheKcal = 0
    const a = {owner:h.id + Number(mode === 'foreign'), x:h.x + Number(mode === 'remote'),
      z:h.z, stock:withdraw(h,10 * dayFood)}
    w.provisioning.caches.push(a)
    const before = h.food
    go()
    arrive()
    home()
    assert.equal(h.food,before)
    assert.equal(s.cacheKcal,mode === 'local' ? 4 * dayFood : 0)
    assert.equal(s.delivered,s.cacheKcal)
    assert.equal(energyBalance(w),0)
  }
})

test('A food report requires a return trip and expires, without revealing distant changes', () => {
  const {w,c,h,p,worker,go,s} = setup()
  w.exchange.informed = true
  c.ledger.leanStreak = 1
  Object.assign(worker, {x:h.x,z:h.z})
  hearReport(w,worker,h)
  bringReport(w,worker,c)
  assert.ok(!c.provisionNews)
  go()
  assert.equal(s.trips,0)
  spoil(h,h.food)
  Object.assign(worker, {x:c.x,z:c.z})
  bringReport(w,worker,c)
  assert.equal(c.provisionNews[h.id].surplus,true)
  w.time += 7 * DAY + 1
  go()
  assert.equal(s.trips,0)
  c.ledger.leanStreak = 2
  go()
  assert.equal(s.trips,1)
  assert.equal(p.errand.host,h.id)
  assert.equal(energyBalance(w),0)
})
