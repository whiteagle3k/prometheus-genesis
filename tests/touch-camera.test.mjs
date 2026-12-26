import test from 'node:test'
import assert from 'node:assert/strict'
import {twoFingerCamera} from '../src/touchCamera.js'

const point=(clientX,clientY)=>({clientX,clientY})
const pair=(x=0,y=0,d=120,t=0)=>[-1,1].map(s=>point(x+s*d*.5*Math.cos(t),y+s*d*.5*Math.sin(t)))
const zero={yaw:0,pitch:0,factor:1}
test('Dragging together preserves scale and a pinch alone does not turn the camera',()=>{
  const move=twoFingerCamera(...pair())
  assert.deepEqual(move(...pair(2,2,121,.01)),zero)
  const drag=move(...pair(0,40))
  assert.ok(drag.pitch>0)
  assert.equal(drag.yaw,0)
  assert.equal(drag.factor,1)
  const pinch=twoFingerCamera(...pair())
  assert.deepEqual(pinch(...pair(0,0,240)),{...zero,factor:.5})
})
test('Twist crosses the angle seam and works together with tilt and zoom',()=>{
  const move=twoFingerCamera(...pair(0,0,120,Math.PI-.03))
  const result=move(...pair(0,-40,180,-Math.PI+.09))
  assert.ok(Math.abs(result.yaw-.12)<1e-8)
  assert.ok(result.pitch<0)
  assert.ok(Math.abs(result.factor-2/3)<1e-8)
})
test('A crossed pair never snaps by half a turn or zooms to infinity',()=>{
  const move=twoFingerCamera(...pair())
  assert.deepEqual(move(...pair(0,0,0)),zero)
  assert.deepEqual(move(...pair(0,0,95,Math.PI)),zero)
  assert.deepEqual(move(...pair(0,0,95,0)),zero)
})
