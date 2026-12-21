import { terrainMap } from './wizard.js'
import { defaultSetup } from './scenarios.js'

// North stays up on this map. The focus cone rotates with the camera.
// Reuse the setup screen's elevation raster, never sample the WebGL framebuffer.
export function atlas(canvas, camera) {
  const ctx = canvas.getContext('2d')
  const fallback = defaultSetup()
  const wide = matchMedia('(min-width: 1030px) and (min-height: 640px)')
  let near = false, last = 0, signature, world, layer
  function move(e) {
    const rect = canvas.getBoundingClientRect()
    camera().panTo((e.clientX-rect.left)/rect.width*280-140, (e.clientY-rect.top)/rect.height*208-104)
  }
  canvas.onpointerdown = e => {
    if (e.button || !e.isPrimary) return
    canvas.setPointerCapture(e.pointerId)
    move(e)
  }
  canvas.onpointermove = e => { if (canvas.hasPointerCapture(e.pointerId)) move(e) }
  canvas.onkeydown = e => {
    const dx = (e.key === 'ArrowRight') - (e.key === 'ArrowLeft')
    const dz = (e.key === 'ArrowDown') - (e.key === 'ArrowUp')
    if (!dx && !dz) return
    e.preventDefault()
    e.stopPropagation()
    const v = camera()
    v.panTo(v.centerX + dx * 10, v.centerZ + dz * 10)
  }
  return (now,w,hidden) => {
    const v = camera()
    // A cross-island flight can briefly pull out past the overview threshold.
    // Keep the map and its pointer capture until the destination zoom settles.
    if (!v.inFlight) near = v.distance <= 132
    hidden ||= !wide.matches || !near
    if (canvas.hidden !== hidden) canvas.hidden = hidden
    if (hidden || now-last < 60) return
    last = now
    if (w !== world) {
      world = w
      layer = terrainMap(w.setup || fallback)
      signature = null
    }
    const key = [w.time, Math.round(v.centerX), Math.round(v.centerZ), Math.round(v.angle*50)].join()
    if (key === signature) return
    signature = key
    ctx.drawImage(layer,0,0)
    ctx.fillStyle = '#0725333d'
    ctx.fillRect(0,0,420,312)
    ctx.save()
    ctx.translate(210,156)
    ctx.scale(1.5,1.5)
    ctx.lineWidth = 2.5
    for (const camp of w.tribes) {
      if (!camp.size) continue
      ctx.fillStyle = camp.color
      ctx.strokeStyle = '#0c252d'
      ctx.beginPath()
      ctx.moveTo(camp.x,camp.z-7)
      ctx.lineTo(camp.x+7,camp.z+5)
      ctx.lineTo(camp.x-7,camp.z+5)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }
    ctx.translate(v.centerX,v.centerZ)
    ctx.rotate(-v.angle)
    const light = ctx.createLinearGradient(0,0,0,-38)
    light.addColorStop(0,'#fff2bfed')
    light.addColorStop(1,'#fff2bf00')
    ctx.fillStyle = light
    ctx.beginPath()
    ctx.moveTo(0,0)
    ctx.lineTo(-26,-38)
    ctx.lineTo(26,-38)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(0,0,10,0,2*Math.PI)
    ctx.strokeStyle = '#fff9df'
    ctx.shadowColor = '#00151d'
    ctx.shadowBlur = 4
    ctx.stroke()
    ctx.restore()
  }
}
