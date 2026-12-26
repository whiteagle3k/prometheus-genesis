import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { woodland } from '../src/woodland.js'
import { forestLayers } from '../src/forest.js'
import { leafAtlas } from '../src/leafAtlas.js'
import { CollisionField } from '../src/collisions.js'

const metre=1/260
const site={x:0,z:0}
const flat=()=>2
function stems(woods,x=0,z=0,radius=150) {
  const out=[]
  woods.collect(out,x,z,radius*metre,radius*metre)
  return out
}

test('rewind and distant visits restore exact trunks, including across negative grid cells',()=>{
  const woods=woodland(flat,[site],metre,'temperate')
  const trees=stems(woods)
  assert.ok(trees.length>20)
  assert.ok(trees.every(t=>Math.hypot(t.x,t.z)>=16*metre))
  assert.ok(trees.some(t=>t.x<0)&&trees.some(t=>t.z>0))
  stems(woods,256*8*metre,0)
  assert.deepEqual(stems(woods),trees)
  assert.deepEqual(stems(woodland(flat,[site],metre,'temperate')),trees)
  assert.equal(stems(woods,141,0).length,0)
  assert.equal(stems(woodland(()=>-.01,[],metre)).length,0)
  assert.equal(stems(woodland(()=>9,[],metre)).length,0)
  const tropical=stems(woodland(flat,[],metre,'tropics'))
  assert.ok(tropical.length>0&&tropical.every(t=>!t.owner.pine))
})

test('trunks remain solid without rendering and leave room for a walk around the tree',()=>{
  const woods=woodland(flat,[site],metre)
  const trunk=stems(woods)[0]
  const field=new CollisionField(()=>true,metre,woods)
  const actor={owner:{},rx:.24*metre,rz:.24*metre,x:trunk.x,z:trunk.z}
  assert.ok(!field.open(actor))
  actor.x-=metre
  assert.ok(field.open(actor))
  actor.tx=trunk.x+metre
  actor.tz=trunk.z
  for(let i=0;i<30;i++) {
    actor.retry=0
    field.advance(actor,.25*metre)
    assert.ok(field.open(actor))
  }
  assert.ok(Math.abs(actor.x-actor.tx)<.1*metre)
})

test('canopy batches are bounded, disappear at map scale and return without stale matrices',()=>{
  const woods=woodland(flat,[],metre,'temperate')
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(54,1.7,.01*metre,2000)
  const render=forestLayers(scene,new T.MeshLambertMaterial(),woods,metre)
  function view(altitude) {
    camera.position.set(0,2+altitude*metre,0)
    camera.lookAt(0,2,-12*metre)
    camera.updateMatrixWorld()
    render(camera,altitude*metre)
    return scene.children.filter(m=>m.visible).map(m=>{
      assert.ok(m.count<=m.instanceMatrix.count)
      assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
      return [m.name,m.count,m.instanceMatrix.array.slice(0,16)]
    })
  }
  const near=view(3)
  assert.ok(near.length>2)
  assert.ok(view(200).every(([name])=>name.endsWith('0')))
  assert.deepEqual(view(800),[])
  assert.deepEqual(view(3),near)
  const atlas=leafAtlas()
  assert.ok(atlas.image.data.some(x=>x>200)&&atlas.image.data.includes(0))
  atlas.dispose()
  render.dispose()
})
