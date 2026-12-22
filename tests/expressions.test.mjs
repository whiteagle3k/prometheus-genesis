import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferAttribute } from 'three'
import { expression, facialRig } from '../src/expression.js'
import { pose } from '../src/motion.js'

const actor = Object.freeze({ id: 39, action: 'home', energy: 90 })
const frame = (p, t) => expression(p, t, pose(p, 8, t, 0, p.action === 'sleep'))

test('Eyes lead the head and blink at varied intervals, independent of sample order', () => {
  const blinks = []
  let previous = frame(actor,0), leads = 0
  for (let i=1; i<=1800; i++) {
    const t = i/60
    const f = frame(actor,t)
    if (f.lid > .95 && previous.lid <= .95) blinks.push(t)
    if (Math.abs(f.gaze-previous.gaze) > .035 && Math.abs(f.turn-previous.turn) < .001) leads++
    assert.ok(Math.abs(f.gaze)<=1 && Math.abs(f.turn)<.31)
    previous = f
  }
  assert.ok(blinks.length >= 5 && blinks.length <= 12)
  const periods = blinks.slice(1).map((t,i)=>t-blinks[i])
  assert.ok(Math.max(...periods)-Math.min(...periods) > .32)
  assert.ok(leads>5)
  assert.deepEqual(frame(actor,30),previous)
})

test('Personality affects expression while work and sleep have distinct lines of sight', () => {
  const smile = social => frame({...actor, genes:{social}},1.4).smile
  assert.ok(smile(.9)>smile(.1))
  const hunt = {...actor, action:'hunt', work:{action:'hunt', at:8}}
  const gather = {...actor, action:'forage', work:{action:'forage', at:8}}
  for (let i=0;i<200;i++) {
    const t = i/25
    assert.ok(frame(hunt,t).down < frame(gather,t).down)
    assert.ok(Math.abs(frame(hunt,t).turn)<.03)
    const sleep = frame({...actor,action:'sleep'},t)
    assert.equal(sleep.lid,1)
    assert.ok(!sleep.gaze && !sleep.jaw && !sleep.down)
  }
})

test('Even the most alert fleeing actor has smooth, bounded neck turns across fixation boundaries', () => {
  const p = {...actor,action:'flee',frame:{run:1},genes:{curious:1,caution:1}}
  let last = frame(p,14400), glances = 0
  for (let i=1;i<=1800;i++) {
    const f = frame(p,14400+i/60)
    if (Math.abs(f.turn)>.39) glances++
    assert.ok(Math.abs(f.turn)<.75)
    assert.ok(Math.abs(f.turn-last.turn)<.06)
    assert.ok(Math.abs(f.nod-last.nod)<.01)
    last = f
  }
  assert.ok(glances > 0 && glances < 900)
})

test('Both pupils pivot around their own eyeball centers, with no drift in depth', () => {
  const x = .035, y = 1.65, z = .114, radius = .016
  const positions = new BufferAttribute(new Float32Array([-x,y,z+radius, x,y,z+radius]),3)
  const deform = facialRig(positions,[['iris',0,6]],x,y,1.52,y,z)
  const open = {...frame(actor,1),lid:0,down:.55}
  for (const gaze of [-.9,.9,0,-.7]) {
    deform({...open,gaze})
    for (let i=0;i<2;i++) {
      const dx = positions.getX(i) - (i ? x : -x)
      const dy = positions.getY(i) - y
      const dz = positions.getZ(i) - z
      assert.ok(Math.abs(Math.hypot(dx,dy,dz)-radius)<1e-7)
      assert.ok(dy<0 && dz<radius)
      if (gaze) assert.equal(Math.sign(dx),Math.sign(gaze))
    }
  }
})
