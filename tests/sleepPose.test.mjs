import { metre } from '../src/sceneScale.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { between, choreograph, settleAtBed, shelterSize, shelters } from '../src/staging.js'
import { bodyBox, CollisionField, populate } from '../src/collisions.js'
import { forecast } from '../src/observation.js'

// The terrain reuses its doorway objects for the forecast's cloned camps.
function floorPlan() {
  const plans = new Map()
  return c => {
    if (!plans.has(c.id)) plans.set(c.id, shelters(c, () => 1))
    return plans.get(c.id)
  }
}

test('Watch keeps the last hour on the mat, then permits the actual departure', () => {
  const w = create(6648, 12, {
    audit:true, magic:true, cooperation:true, exchange:true, crystalCulture:true,
    trace:true, demography:true, specialize:true, innovation:true, climate:true,
    avoidCamps:true, fieldcraft:true, nightRest:true,
  })
  const layout = floorPlan()
  let scene
  for (; w.time < 40; tick(w)) {
    scene = choreograph(w, layout, undefined, scene)
    if (![...scene.values()].some(p => p.restUntil === w.time + 1)) continue
    const saved = JSON.stringify(w)
    const preview = forecast(w, layout, undefined, scene).poses
    assert.equal(JSON.stringify(w), saved)
    const leaving = w.people.filter(p => scene.get(p.id)?.restUntil === w.time + 1)
    for (const p of leaving) {
      const start = scene.get(p.id), goal = preview.get(p.id)
      assert.equal(goal, start)
      const field = new CollisionField(() => true)
      field.add(start.hut, 1.65, 1.65, 2)
      let prior
      for (const t of [0, .125, .25, .5, .99, 1]) {
        const frame = { ...between(start, goal, t), door:start.hut }
        const body = bodyBox(w, p, [frame.x, frame.z, frame.walk, frame])
        body.goal = goal
        const at = field.solve([body], prior ? .1 : -1).get(p)
        settleAtBed(at, prior, frame, prior ? .1 : -1)
        assert.deepEqual([at.x, at.z, frame.sleep, frame.walk], [start.x, start.z, 1, 0])
        prior = at
      }
    }
    tick(w)
    const awake = choreograph(w, layout, undefined, scene)
    const walker = leaving.find(p => !p.died && !awake.get(p.id).asleep)
    assert.ok(walker)
    const bed = scene.get(walker.id), next = awake.get(walker.id)
    assert.equal(between(bed, next, 0).sleep, 1)
    assert.equal(between(bed, next, 1).sleep, 0)
    return
  }
  assert.fail('Expected a resident to finish a protected rest')
})

function camp() {
  const c = {id:0, size:13, x:0, z:0}
  const people = Array.from({length:c.size}, (_, id) => ({
    id, tribe:0, action:'sleep', x:0, z:0, bed:{x:0, z:0}, restUntil:29,
  }))
  return {time:22, nightRest:true, tribes:[c], people, animals:[], wood:[], groves:[], carcasses:[]}
}

test('A death leaves each sleeper on the original mat and keeps the occupied outer hut solid', () => {
  const w = camp(), c = w.tribes[0], layout = floorPlan()
  w.people[4].action = 'play'
  const before = choreograph(w, layout)
  const outer = before.get(12).hut
  w.people[0].died = ++w.time
  c.size--
  w.people[4].action = 'sleep'
  const after = choreograph(w, layout, undefined, before)
  const taken = new Set()
  for (const [id, spot] of after) {
    if (id !== 4) assert.deepEqual(spot, before.get(id))
    taken.add([spot.x, spot.z].join())
  }
  assert.equal(taken.size, c.size)
  assert.equal(shelterSize(c, after), 13)
  const field = new CollisionField(() => true)
  populate(field, w, layout, new Set(), after)
  assert.ok(field.objects.entries.some(b => b.owner === outer))
  w.time = 29
  for (const p of w.people) p.action = 'play'
  const dawn = choreograph(w, layout, undefined, after)
  assert.equal(shelterSize(c, dawn), 12)
  populate(field, w, layout, new Set(), dawn)
  assert.ok(!field.objects.entries.some(b => b.owner === outer))
})

test('Legacy sleep and walking towards a bed do not reserve a mat', () => {
  const w = camp(), layout = floorPlan()
  w.people[1].x = 2
  const now = choreograph(w, layout)
  assert.ok(!now.get(1).asleep && !now.get(1).restUntil)
  delete w.nightRest
  for (const spot of choreograph(w, layout, undefined, now).values()) {
    assert.equal(spot.restUntil, undefined)
    assert.equal(spot.mat, undefined)
  }
})

test('A neighbour getting up cannot push a sleeper off the mat', () => {
  const field = new CollisionField(() => true)
  const hut = { x:0, z:0, a:0 }
  const bed = { ...hut, hut, restUntil:29 }
  const box = (owner, x, rx, goal) => ({ owner, x:x*metre, z:0, rx:rx*metre, rz:rx*metre, door:hut, goal })
  const init = field.solve([box('leaving', -.2, .2, bed), box('staying', .22, .2, bed)], -1)
  const previous = init.get('staying')
  previous.sleep = 1
  const next = field.solve([box('leaving', -.2, .28, { x:0, z:-2 }), box('staying', .22, .2, bed)], .05)
  const frame = { sleep:1, walk:0, door:hut }
  const now = next.get('staying')
  settleAtBed(now, previous, frame, .05)
  assert.equal(now.x, previous.x)
  assert.equal(frame.sleep, 1)
  assert.ok(now.x - next.get('leaving').x >= .48*metre - 1e-7)
})

test('A blocked last step can use a free patch inside the hut, never the entrance', () => {
  function blocked(x, restUntil) {
    x *= metre
    const field = new CollisionField((u,v) => u === x && v === 0)
    const hut = { x:0, z:0, a:0 }
    const goal = { ...hut, hut, restUntil }
    const actor = () => ({ owner:'sleeper', x, z:0, rx:.2*metre, rz:.2*metre, door:hut, goal })
    let previous = field.solve([actor()], -1).get('sleeper')
    for (let i=0; i<20; i++) {
      const frame = { sleep:1, walk:0, door:hut }
      const next = field.solve([actor()], .05).get('sleeper')
      settleAtBed(next, previous, frame, .05)
      if (i<5) assert.equal(frame.sleep, 0)
      previous = next
    }
    return previous.sleep
  }
  assert.equal(blocked(.7, 29), 1)
  assert.equal(blocked(1.6, 29), 0)
  assert.equal(blocked(.7, undefined), 0)
})
