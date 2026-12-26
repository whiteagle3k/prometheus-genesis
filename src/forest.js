import * as T from 'three'
import { treeModel } from './treeModel.js'

// Add detail to the same silhouette instead of swapping entire trees.
// The shader folds each layer into the crown between its two radii.
const bands = [[275,395,17], [80,128,6], [30,55,2], [12,25,1]]

export function forestLayers(scene, material, woodland, metre) {
  const matrix = new T.Matrix4(), color = new T.Color(), scale = new T.Vector3()
  const stems = []
  const frustum = new T.Frustum(), center = new T.Vector3(), direction = new T.Vector3()
  const previous = new T.Vector3(), projection = new T.Matrix4()
  const view = new T.Matrix4()
  // The cheap woody core casts shadows even when leaf detail is outside
  // the view. A branch card must never cast the shadow of a solid rectangle.
  const depth = new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  const observer = new T.Vector3()
  depth.onBeforeCompile = shader => {
    shader.uniforms.eye = {value:observer}
    shader.vertexShader = 'uniform vec3 eye; attribute vec3 lodBand;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      float d=distance(eye,instanceMatrix[3].xyz)/${metre.toFixed(10)};
      transformed*=1.-smoothstep(lodBand.x,lodBand.y,d);`)
  }
  const layers = bands.map(([,end,margin],level) => {
    const radius = (end+margin)*metre
    // At most one stem per 8 m square. Reserve the full grid per species
    // so a dense, all-broadleaf tropical stand is never clipped.
    const capacity = (Math.ceil(2*(end+margin+1)/8)+2)**2
    const meshes = [false,true].map(pine => {
      const m = new T.InstancedMesh(treeModel(pine,level,...bands[level]),material,capacity)
      m.name = (pine ? 'Conifers' : 'Broadleaves') + ' ' + level
      m.instanceMatrix.setUsage(T.DynamicDrawUsage)
      m.frustumCulled = false
      m.receiveShadow = true
      m.castShadow = level === 0
      if (!level) m.customDepthMaterial = depth
      m.visible = false
      m.count = 0
      scene.add(m)
      return m
    })
    return {meshes,radius,margin:margin*metre, x:Infinity,y:Infinity,z:Infinity}
  })
  function update(camera, distance) {
    const eye = camera.position
    observer.copy(eye)
    camera.getWorldDirection(direction)
    const rotated = direction.dot(previous)<.997 ||
      [0,5,8,9].some(i=>Math.abs(projection.elements[i]-camera.projectionMatrix.elements[i])>.025)
    if (rotated) {
      previous.copy(direction)
      projection.copy(camera.projectionMatrix)
    }
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for (const layer of layers) {
      const {meshes,radius,margin} = layer
      // The ground can rise toward the camera. Use height above the local
      // surface for this rejection, not the distance to the chosen actor.
      if (distance > radius*1.6) {
        for (const m of meshes) m.visible = false
        layer.x = Infinity
        continue
      }
      if (!rotated && (eye.x-layer.x)**2+(eye.y-layer.y)**2+(eye.z-layer.z)**2 < margin*margin) continue
      layer.x=eye.x
      layer.y=eye.y
      layer.z=eye.z
      stems.length=0
      woodland.collect(stems,eye.x,eye.z,radius,radius)
      for (const m of meshes) m.count=0
      for (const {owner:t} of stems) {
        const ds=(t.x-eye.x)**2+(t.y-eye.y)**2+(t.z-eye.z)**2
        if (ds > radius*radius) continue
        // Allow for rotation between updates, for the full crown and for
        // shadows from trunks just beyond the edge of the frame.
        const padding = t.h*.78 + margin + Math.sqrt(ds)*.088 + (layer===layers[0]?22*metre:0)
        center.set(t.x,t.y+t.h*.51,t.z)
        if (frustum.planes.some(plane=>plane.distanceToPoint(center)<-padding)) continue
        const m = meshes[Number(t.pine)]
        matrix.makeRotationY(t.angle).scale(scale.set(t.width,t.h,t.depth)).setPosition(t.x,t.y,t.z)
        color.setRGB(.62+.84*t.tint,.77+.38*t.tint,1.12-.43*t.tint)
        m.setMatrixAt(m.count,matrix)
        m.setColorAt(m.count++,color)
      }
      for (const m of meshes) {
        m.visible=m.count>0
        if (!m.visible) continue
        for (const buffer of [m.instanceMatrix,m.instanceColor]) {
          buffer.clearUpdateRanges()
          buffer.addUpdateRange(0,m.count*buffer.itemSize)
          buffer.needsUpdate=true
        }
      }
    }
  }
  update.dispose = () => depth.dispose()
  return update
}
