import test from 'node:test'
import assert from 'node:assert/strict'
import { annualIsland } from '../src/annualPersistence.js'
import { tick } from '../src/world.js'
import { hydrate } from '../src/resources.js'
import { courier } from '../src/exchange.js'
import { yearHours } from '../src/species.js'
import { abandonFood, dayFood, deliver, deposit, divideFood, draw, eat, energyBalance, pantry,
  provisions, returnRations, spoil, storeFood, totalKcal, withdraw } from '../src/nutrition.js'
import { cached, preserve, weatherCaches } from '../src/seasons.js'
import { classify, decayStorage, packStorage, startStorage } from '../src/seasonalStorage.js'

function check(stock) {
  assert.equal(stock.length, 9)
  assert.ok(stock.every(n => Number.isSafeInteger(n) && n >= 0))
  assert.ok(stock[3] + stock[4] + stock[5] + stock[7] <= stock[0])
  assert.ok(stock[6] <= stock[1])
  assert.ok(stock[8] <= stock[2])
}
function audit(w) {
  for (const c of w.tribes) {
    check(c.diet.stock)
    assert.equal(c.diet.stock[6], c.diet.dried || 0)
    assert.equal(totalKcal(c.diet.stock)/dayFood, c.food)
    for (const name of ['delivered','eaten','waste']) assert.equal(c.diet[name].length, 3)
  }
  for (const a of w.region.caches) check(a.stock)
  for (const p of w.people) {
    if (p.provisions) check(p.provisions)
    if (p.loot) check(p.loot)
  }
  assert.equal(w.region.saved, w.region.retrieved + w.region.rot + cached(w))
  assert.equal(energyBalance(w), 0)
}
const mixed = [127, 93, 52, 30, 20, 19, 51, 24, 21]

test('Every integer split conserves each subtype, including when a ration is returned or overflows', () => {
  for (let n = 0; n <= totalKcal(mixed) + 1; n++) {
    const stock = [...mixed]
    const remaining = draw(stock, n)
    check(stock)
    check(remaining)
    assert.equal(totalKcal(remaining), Math.min(n, totalKcal(mixed)))
    assert.deepEqual(stock.map((v, i) => v + remaining[i]), mixed)
    const c = {diet: pantry({stock, weights:[1, 1, 1]})}
    c.diet.stock = stock
    deposit(c, remaining)
    assert.deepEqual(c.diet.stock, mixed)
  }
  const c = { diet: pantry() }
  c.diet.stock = classify([180 * dayFood - 20, 0, 0], 5)
  const incoming = [...mixed]
  const kept = deposit(c, incoming)
  check(kept)
  check(incoming)
  check(c.diet.stock)
  assert.equal(c.food, 180)
  assert.equal(totalKcal(c.diet.waste), totalKcal(mixed) - 20)
})

test('Dormant storage leaves the legacy array and snapshot shape untouched', () => {
  const legacy = annualIsland(731, 'coldControl')
  const before = JSON.stringify(legacy)
  startStorage(legacy)
  assert.equal(JSON.stringify(legacy), before)
  const c = legacy.tribes[0]
  assert.equal(c.diet.stock.length, 3)
  assert.equal(withdraw(c, 21).length, 3)
  assert.equal(pantry(c.diet).stock.length, 3)
})

test('Fresh fruit, roots, nuts and seeds deteriorate at different rates and weather matters', () => {
  const remains = (kind, exposure) => {
    const stock = classify([100000, 0, 0], kind)
    const lost = decayStorage(stock, exposure)
    check(stock)
    assert.equal(totalKcal(stock) + totalKcal(lost), 100000)
    return stock[0]
  }
  const levels = [0, 3, 5, 13].map(k => remains(k, 1))
  assert.deepEqual(levels, [...new Set(levels)].sort((a,b) => a-b))
  assert.ok(remains(0, 0.4) > remains(0, 1))
  assert.equal(remains(0, 0), 100000)
  const animal = classify([0, 100000, 100000])
  decayStorage(animal, 1)
  assert.equal(animal[2], 50000)
  assert.ok(animal[1] > animal[2])
})

test('Fuel, effort and processing loss are paid before preservation, including cache retrieval', () => {
  const w = annualIsland(731, 'seasonal')
  const c = w.tribes[0]
  const keeper = w.people.find(p => p.tribe===c.id && p.born < -16*365*24)
  Object.assign(keeper, { x:c.x, z:c.z, energy:90 })
  for (const plant of [0,3,5,8,11,13,14]) deliver(c, {load: 2, cargo:'fruit', plant})
  deliver(c, {load: 20, cargo:'meat'})
  deliver(c, {load: 10, cargo:'fish'})
  const stock = c.diet.stock
  assert.ok(stock[3] > w.nutrition.initial / w.tribes.length)
  assert.ok(stock[4] > 0 && stock[5] > 0)
  c.wood = 6
  c.fire = 0
  preserve(w, c, [keeper])
  assert.equal(cached(w), 0)
  c.fire = 5
  storeFood(w, c, [keeper], 0.1)
  assert.ok(stock[6] > 0)
  assert.equal(c.wood, 5)
  preserve(w, c, [keeper])
  assert.equal(c.wood, 4)
  assert.equal(keeper.energy, 81)
  assert.ok(w.region.processed > 0)
  weatherCaches(w)
  assert.ok(w.region.rot > 0)
  audit(w)
  const cachedStock = [...w.region.caches[0].stock]
  assert.equal(cachedStock[1], cachedStock[6])
  assert.equal(cachedStock[2], cachedStock[8])
  spoil(c, c.food)
  preserve(w, c, [keeper])
  assert.deepEqual(c.diet.stock, cachedStock)
  audit(w)
  const charge = {processed:0, saved:0}
  const cache = [0,0,0], waste = [0,0,0]
  packStorage([70,80,90,0,0,0,80,70,90], cache, waste, charge)
  assert.equal(charge.processed, 0)
  assert.equal(totalKcal(cache), 240)
})

test('Trail eating, raid returns, camp founding and abandoned provisions balance exactly', () => {
  const w = annualIsland(731,'seasonal')
  const [a,b] = w.tribes
  const p = w.people[0]
  deliver(a, {load: 4, cargo:'fruit', plant:8})
  provisions(a, p)
  p.hunger = 25
  eat(a, p, true)
  p.loot = withdraw(b, 310)
  p.cargo = 'stolen'
  audit(w)
  deliver(a, p)
  returnRations(a, p)
  const dest = {}
  divideFood(a, dest, 0.25)
  w.tribes.push(dest)
  provisions(dest, p)
  p.loot = withdraw(a, dayFood)
  abandonFood(dest,p)
  audit(w)
})

test('A mixed aid shipment keeps the donor cache and hearth composition on the courier', () => {
  const w = annualIsland(731, 'seasonal')
  const [home, host] = w.tribes
  const adult = c => w.people.find(p => p.tribe === c.id && w.time-p.born >= 18*yearHours(w))
  const p = adult(home), q = adult(host)
  const location = { x:host.x, z:host.z }
  Object.assign(p, location, { load:0, energy:95, thirst:0, hunger:0, trek:location, flask:0,
    errand:{...location, host:host.id, until:w.time+24, need:1, wood:0} })
  Object.assign(q, location)
  w.exchange.seed = 1
  w.exchange.openCache = true
  w.exchange.stats.cacheKcal = 0
  const stock = withdraw(host, 5*dayFood)
  w.region.saved += totalKcal(stock)
  w.region.caches.push({ ...location, owner:host.id, stock })
  const before = home.diet.stock[3]
  courier(w, p, home, [p,q], () => {})
  assert.equal(w.exchange.stats.cacheKcal, 3*dayFood)
  assert.equal(p.loot[3], 4*dayFood)
  audit(w)
  Object.assign(p, {x:home.x, z:home.z})
  courier(w, p, home, [p,q], () => {})
  assert.equal(home.diet.stock[3] - before, 4*dayFood)
  audit(w)
})

test('Two days of hourly decisions and a midpoint JSON reload conserve every storage pool', () => {
  const w = annualIsland(731, 'seasonal')
  for (let n=0; n<24; n++) tick(w)
  audit(w)
  const copy = hydrate(JSON.parse(JSON.stringify(w)))
  for (let n=0; n<24; n++) {
    tick(w)
    tick(copy)
    audit(w)
    audit(copy)
  }
  assert.equal(copy.seed, w.seed)
  assert.deepEqual(copy.tribes.map(c => c.diet), w.tribes.map(c => c.diet))
  assert.deepEqual(copy.region.caches, w.region.caches)
})
