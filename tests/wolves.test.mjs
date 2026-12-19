import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, YEAR } from '../src/world.js'
import { Carcass, hydrate } from '../src/resources.js'
import { claim, balance, takeMeat, feedPack, preyStock, pairWolves, travel } from '../src/wolves.js'
import { Timeline } from '../src/timeline.js'
import { collect } from '../src/harvest.js'

const world = () => create(731, 12, { climate: true, demography: true, packs: true })
const pack = (w) => w.animals.filter((a) => a.kind === 7)
const copy = (w) => JSON.parse(JSON.stringify(w))

test('Equal head counts have different value by yield and proximity. Empty habitat has zero value', () => {
  const w = world(),
    deer = w.animals.find((b) => b.kind === 0),
    hare = w.animals.find((b) => b.kind === 2)
  assert.ok(preyStock(deer, [deer]) > preyStock(hare, [hare]))
  assert.ok(preyStock(deer, [deer]) > preyStock({ x: deer.x + 70, z: deer.z }, [deer]))
  deer.take(1)
  assert.equal(preyStock(deer, [deer]), 0)
})

test('Hunters can lose a target to a pack, collect leftovers and compete for their own kill', () => {
  const w = world(),
    [a, b] = pack(w)
  const target = w.animals.find((a) => a.kind === 0)
  const p = w.people[0]
  Object.assign(p, { action: 'hunt', hunting: target.uid })
  claim(w, 'wolf', target, [p, p])
  assert.equal(w.packs.wolfFirst, 1)
  const meat = new Carcass(w, target, 12, 'wolf')
  w.carcasses.push(meat)
  assert.equal(feedPack(w, [a, b], meat), 2)
  assert.equal(meat.available, 4)
  Object.assign(p, { action: 'butcher', load: 0, work: null })
  for (let i = 0; i < 3; i++) {
    w.time++
    collect(w, p, meat, () => {})
  }
  assert.equal(p.load, 4)
  assert.equal(w.packs.meat.wolf.human, 4)
  assert.equal(w.packs.meat.wolf.wolf, 8)
  assert.equal(balance(w, 'wolf'), 0)
  const second = w.animals.find((a) => a.kind === 1)
  w.packs.targets = { 0: second.uid, 1: second.uid }
  claim(w, 'human', second)
  assert.equal(w.packs.humanFirst, 1)
  const humanKill = new Carcass(w, second, 3)
  w.carcasses.push(humanKill)
  assert.equal(takeMeat(w, humanKill, 5, 'wolf'), 3)
  assert.equal(takeMeat(w, humanKill, 2, 'human'), 0)
  assert.equal(balance(w, 'human'), 0)
  assert.equal(w.packs.meat.human.wolf, 3)
})

test('Wolves must travel to a partner and pairs still obey season and kinship', () => {
  const w = world(),
    [male, , , , , female] = pack(w)
  const herd = new Map(pack(w).map((a) => [a.uid, a]))
  male.seek = female.uid
  female.seek = male.uid
  male.until = w.time + 120
  male.travelling = true
  assert.ok(travel(w, male, herd))
  assert.notEqual(male.pack, female.pack)
  male.x = female.x
  male.z = female.z
  assert.ok(travel(w, male, herd))
  assert.equal(w.packs.dispersals, 1)
  assert.equal(male.pack, female.pack)
  female.mate = male.uid
  male.approach = female.uid
  female.parents = [male.uid]
  assert.equal(pairWolves(w, female, herd), false)
  female.parents = []
  w.time = YEAR / 2
  assert.equal(pairWolves(w, female, herd), false)
  w.time = YEAR
  assert.ok(pairWolves(w, female, herd))
  assert.equal(female.pregnancy.sire.uid, male.uid)
})

test('All carcass portions balance during live play, restore and rewind without touching old worlds', () => {
  const t = Timeline.fresh(world())
  assert.equal(t.origin.rules.packs, true)
  const old = Timeline.fresh(create(731))
  assert.ok(!('packs' in old.origin.rules))
  for (let i = 0; i < 380; i++) {
    t.advance()
    for (const source of Object.keys(t.current.packs.meat)) assert.equal(balance(t.current, source), 0)
  }
  const at = copy(t.current),
    restored = hydrate(copy(t.current))
  assert.ok(t.current.packs.attempts > 0)
  for (let i = 0; i < 10; i++) {
    t.advance()
    tick(restored)
  }
  assert.deepEqual(copy(t.current), copy(restored))
  const replay = Timeline.restore(copy(t.snapshot()))
  replay.seek(at.time)
  assert.ok(replay.rebuild(Infinity))
  assert.deepEqual(copy(replay.current), at)
  assert.ok(!('packs' in Timeline.restore(copy(old.snapshot())).current))
})
