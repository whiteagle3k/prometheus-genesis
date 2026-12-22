import test from 'node:test'
import assert from 'node:assert/strict'
import { lens } from '../src/lens.js'

test('A dissolve grades the old frame once, renders one world, and releases the still on exit', () => {
  let width = 900, buffer = null, scenes = 0, disposed = false
  const scene = {}, passes = []
  const renderer = {
    getDrawingBufferSize(size) { size.set(width,600) },
    setRenderTarget(out) { buffer = out },
    render(mesh) {
      if (mesh === scene) { scenes++; return }
      const {previousMap, previousWeight} = mesh.material.uniforms
      if (buffer) {
        assert.notEqual(buffer.texture,previousMap.value)
        buffer.addEventListener('dispose',()=>{ disposed = true })
      }
      passes.push({buffer, weight:previousWeight.value, old:previousMap.value})
    },
  }
  const camera = lens(renderer,scene,{near:.15,far:3600})
  camera.render(7)
  camera.render(9,1)
  assert.equal(scenes,2)
  assert.equal(passes.length,3)
  const capture = passes[1], start = passes[2]
  assert.equal(capture.weight,0)
  assert.equal(start.old,capture.buffer.texture)
  assert.equal(start.weight,1)
  camera.render(9,.5)
  assert.equal(passes.at(-1).weight,.5)
  assert.equal(scenes,3)
  width = 340
  camera.render(9,.25)
  assert.equal(passes.at(-1).weight,0)
  camera.render(80)
  assert.ok(disposed)
  assert.equal(buffer,null)
  camera.dispose()
})
