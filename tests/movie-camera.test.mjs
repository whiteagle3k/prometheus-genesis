import { metre } from '../src/sceneScale.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { movieCamera } from '../src/movieCamera.js'

const flat = () => 0
const hero = Object.freeze({ x:1, z:2, angle:.7, body:{height:169} })
const person = Object.freeze({ key:'scene', kind:'person', elapsed:0, subject:hero })
const empty = new Map()

test('a dolly settles into a medium shot and cuts cleanly on a new story', () => {
  const film = movieCamera(flat)
  let frame = film(person,empty,1.6,.02,8)
  const wide = frame
  assert.ok(frame.cut)
  for (let i=1;i<=660;i++) {
    const next = film({...person,elapsed:i/60},empty,1.6,1/60,8)
    assert.ok(!next.cut)
    assert.ok(next.distance<=frame.distance && frame.distance-next.distance<.05)
    assert.ok(Math.abs(next.angle - frame.angle)<=.35/60)
    frame = next
  }
  assert.ok(frame.distance<wide.distance*.8)
  assert.ok(Math.abs(frame.angle-wide.angle)>.34)
  assert.ok(frame.pitch<wide.pitch)
  const fire = film({kind:'fire',key:'fire',subject:{x:-71,z:63},elapsed:0},empty,1.6,.1,8)
  assert.ok(fire.cut && fire.x===-71 && fire.z===63 && fire.distance>19)
})

test('the camera follows interpolated poses and fits both subjects in a portrait or landscape lens', () => {
  const deer = Object.freeze({type:'animal',body:1,kind:0,profile:{scale:1.04},maturity:48,born:-55})
  const poses = new Map([[hero,[17,23]],[deer,[23,24]]])
  const hunt = {...person,kind:'hunt',partner:deer}
  for (const aspect of [390/844,1,1440/800]) {
    // The test coordinates and the one-metre framing margin are in metres.
    const film = movieCamera(flat, 1)
    const f = film(hunt,poses,aspect,.02,8)
    assert.equal(f.x,20)
    assert.equal(f.z,23.5)
    for (const [px,pz] of poses.values()) {
      const along = (px-f.x)*Math.sin(f.angle)+(pz-f.z)*Math.cos(f.angle)
      const across = (px-f.x)*Math.cos(f.angle)-(pz-f.z)*Math.sin(f.angle)
      const width = 2*Math.tan(Math.PI/10)*(f.distance-along*Math.cos(f.pitch))*aspect
      assert.ok(Math.abs(across)+1<width/2)
    }
    const cut = film({...hunt,kind:'cut',subject:{x:21,z:24},partner:{x:22,z:24}},poses,aspect,.02,9)
    assert.ok(!cut.cut && cut.x>20 && cut.x<21.5)
    assert.ok(Math.abs(cut.angle-f.angle)<.01)
  }
})

test('a reduced-motion shot stays still when the actor turns and avoids the ridge', () => {
  const landscape = (x,z) => x>0 ? x*3 : 0
  const film = movieCamera(landscape)
  const p = {x:0,z:0,angle:0}
  const shot = {...person,subject:p,reduced:true,kind:'hunt'}
  const first = film(shot,empty,1.2,.1,8)
  assert.ok(Math.sin(first.angle)<0)
  for (let i=1; i<=60; i++) {
    const moved = film({...shot,subject:{...p,angle:i*.1},elapsed:i*.2},empty,1.2,.2,9)
    assert.equal(moved.angle,first.angle)
    assert.equal(moved.pitch,first.pitch)
    assert.equal(moved.distance,first.distance)
  }
})

test('a pinned subject gets distinct close, tracking and wide angles only at the planned cuts', () => {
  for (const aspect of [390/844,1440/800]) {
    const film = movieCamera(flat)
    const views = []
    for (let plan=0;plan<4;plan++) {
      const shot = {...person,pinned:true,plan,key:'plan'+plan}
      let frame = film(shot,empty,aspect,1/60,8)
      assert.ok(frame.cut)
      for (let i=1;i<=600;i++) {
        const next = film({...shot,elapsed:i/60},empty,aspect,1/60,8)
        assert.ok(!next.cut)
        assert.ok(Math.abs(next.angle-frame.angle)<.35/60+1e-8)
        assert.ok(Math.abs(next.distance-frame.distance)<.05)
        frame = next
      }
      views.push(frame)
    }
    const [tracking,close,wide,profile] = views
    assert.ok(close.distance<profile.distance && profile.distance<tracking.distance)
    assert.ok(wide.distance>close.distance*2 && wide.pitch>tracking.pitch)
    assert.ok(close.y>tracking.y)
    assert.equal(new Set(views.map(view => view.angle.toFixed(1))).size,4)
  }
})

test('pinning during a hunt gives the hunter priority even when large prey runs away', () => {
  const prey = {type:'animal',body:1,kind:9,profile:{scale:3.4},maturity:48,born:-900}
  const shot = {...person,kind:'hunt',partner:prey,pinned:true}
  for (const aspect of [320/844,1440/800]) {
    const film = movieCamera(flat)
    for (let plan=0;plan<4;plan++) {
      for (let i=0;i<180;i++) {
        const x = 17+i/60, z = 23
        const poses = new Map([[hero,[x,z]],[prey,[x+3+i/10,z+1]]])
        const f = film({...shot,plan,key:'hunt'+plan,elapsed:i/60},poses,aspect,1/60,8)
        const along = (x-f.x)*Math.sin(f.angle)+(z-f.z)*Math.cos(f.angle)
        const across = (x-f.x)*Math.cos(f.angle)-(z-f.z)*Math.sin(f.angle)
        const width = 2*Math.tan(Math.PI/10)*(f.distance-along*Math.cos(f.pitch))*aspect
        assert.ok(Math.abs(across)<width*.22)
        assert.ok(Math.hypot(f.x-x,f.z-z)<1)
      }
    }
  }
})

test('pinning, changing activities and releasing the pin do not cause cuts', () => {
  const film = movieCamera(flat)
  let frame = film(person,empty,1.6,1/60,8)
  for (const shot of [{pinned:true},{pinned:true,kind:'work'},{pinned:false}]) {
    const next = film({...person,...shot},empty,1.6,1/60,8)
    assert.ok(!next.cut)
    assert.ok(Math.abs(next.angle-frame.angle)<=.35/60+1e-8)
    assert.ok(Math.abs(next.pitch-frame.pitch)<.02)
    assert.ok(Math.abs(next.distance-frame.distance)<.2)
    frame = next
  }
})

test('a reduced-motion pin frames the sleeper through the door and holds steady between cuts', () => {
  const film = movieCamera(flat)
  const door = {a:1.9}
  const poses = new Map([[hero,[2,7,0,{door,sleep:1}]]])
  for (let plan=0;plan<4;plan++) {
    const shot = {...person,kind:'shelter',key:'sleep'+plan,pinned:true,plan,reduced:true}
    const f = film(shot,poses,.5,.1,8)
    assert.ok(f.cut && Math.cos(f.angle-door.a-Math.PI)>.67)
    assert.deepEqual([f.x,f.z,f.y],[2,7,.36 * metre])
    assert.deepEqual(film({...shot,elapsed:9},poses,.5,.1,9),{...f,cut:false})
  }
})
