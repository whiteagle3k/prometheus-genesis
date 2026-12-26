import test from 'node:test'
import assert from 'node:assert/strict'
import { CollisionField } from '../src/collisions.js'
import { eyeMotion, flightAcross, landing } from '../src/strideView.js'
import { animalSurface } from '../src/fauna.js'
import { flintPoint } from '../src/portrait.js'

test('First-person motion follows footprint phase, stops at rest and respects reduced motion', () => {
  const running = {walk:1, run:1, stridePhase:.46}
  const camera = eyeMotion(running,null,1,.5)
  const still = {height:0,side:0,pitch:0,roll:0,surge:0,fov:0}
  for(const kind of [null,0,2,7,9]){
    const quiet = eyeMotion(running,kind,1,.5,0)
    for(const key in still) assert.ok(quiet[key]===0)
    const resting = eyeMotion({...running,walk:0},kind,1,0)
    for(const key in still) assert.ok(resting[key]===0)
  }
  assert.notDeepEqual(camera,eyeMotion(running,7,1,.5))
  assert.ok(camera.fov > eyeMotion({...running,run:0},null,1,.5).fov)
  for(const key in camera){
    const wrapped = eyeMotion({...running,stridePhase:.46+100*Math.PI},null,1,.5)
    assert.ok(Math.abs(camera[key]-wrapped[key])<1e-10)
  }
})

test('Clearance comes from a traversable rock at both map scales, not an arbitrary jump timer', () => {
  for(const m of [1/220,1/1300]){
    const field = new CollisionField(()=>true,m)
    field.addRock({x:0,z:0,k:.305})
    const foot = {x:0,z:-.68*m,rx:.2*m,rz:.2*m,stepHeight:.32*m}
    assert.equal(field.rise(foot),0)
    const launch=field.rise(foot,5,0)
    assert.ok(launch>0)
    assert.equal(field.rise(foot,5,Math.PI/2),0)
    assert.equal(field.rise({...foot,stepHeight:.1*m},5,0),0)
    assert.ok(field.rise({...foot,z:0},5,0)>launch)
    assert.equal(field.rise({...foot,z:.68*m},5,0),launch)
    assert.equal(field.rise({...foot,z:3*m},5,0),0)
  }
  assert.equal(flightAcross(0,0,.2,.04,7),0)
  assert.equal(landing(.1,.2,.05),.2)
  assert.ok(Math.abs(landing(landing(.2,0,.04),0,.06)-landing(.2,0,.1))<1e-9)
})

test('Close animal meshes and spear have finite, aligned attributes and valid triangles', () => {
  const models=[flintPoint(),...Array.from({length:10},(_,i)=>animalSurface(i,true))]
  for(const model of models){
    const n=model.attributes.position.count
    for(const attr of Object.values(model.attributes)){
      assert.equal(attr.count,n)
      assert.ok(attr.array.every(Number.isFinite))
    }
    if(model.index)assert.ok(model.index.array.every(v=>v<n))
    model.dispose()
  }
})
