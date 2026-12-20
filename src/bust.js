import * as T from 'three'
import { actorModel } from './portrait.js'
import { pose } from './motion.js'
import { sleeping } from './staging.js'

// Keep the island camera intact while the visitor turns a bust in neutral light.
export function displayBust(canvas, p, years, hour) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(2, Math.max(1.5, devicePixelRatio)))
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(29, 1, 0.05, 4)
  const model = actorModel(p, years, undefined, true)
  const { mesh } = model
  scene.add(mesh, new T.HemisphereLight(0xffefe3, 0xffd8bb, 1.31))
  function light(color, x, y, z, intensity) {
    const lamp = new T.DirectionalLight(color, intensity)
    lamp.position.set(x, y, z)
    scene.add(lamp)
  }
  light(0xffe6c6, -2, 2, 2, 2.4)
  light(0xa6cde2, 2, 0, 1, 0.83)
  light(0xffc583, 1, 1, -1.7, 3.8)
  camera.position.set(0, 1.65, 0.917)
  camera.lookAt(0, 1.632, 0)
  let yaw = 0.31,
    start,
    frame,
    last = 0
  const resting = sleeping(p)
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const origin = performance.now()
  const perform = (now) => {
    const seconds = (now - origin) / 1000
    model.express(p, seconds, pose(p, hour, seconds, 0, resting))
  }
  perform(origin)
  const draw = () => {
    mesh.rotation.y = yaw
    renderer.render(scene, camera)
  }
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    draw()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  canvas.onpointerdown = (e) => {
    start = { x: e.clientX, yaw }
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (start && canvas.hasPointerCapture(e.pointerId)) {
      yaw = start.yaw + (e.clientX - start.x) * 0.012
      draw()
    }
  }
  canvas.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.stopPropagation()
      e.preventDefault()
      yaw += e.key === 'ArrowLeft' ? -0.13 : 0.13
      draw()
    }
  }
  // The inspection light and short portrait loop have their own clock.
  // Turning a portrait never advances the island's paused simulation.
  function play(now) {
    if (!document.hidden && now - last >= 1000 / 30) {
      perform(now)
      draw()
      last = now
    }
    frame = requestAnimationFrame(play)
  }
  function motion() {
    cancelAnimationFrame(frame)
    if (!still.matches) frame = requestAnimationFrame(play)
  }
  still.addEventListener('change', motion)
  motion()
  resize()
  return () => {
    still.removeEventListener('change', motion)
    cancelAnimationFrame(frame)
    observer.disconnect()
    canvas.onpointerdown = canvas.onpointermove = canvas.onkeydown = null
    model.dispose()
    mesh.material.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }
}
