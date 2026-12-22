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
    const film = movieCamera(flat)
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
