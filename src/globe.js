import { globeHeight, wrap } from './earth.js'
import { clamp } from './island.js'
const rad = Math.PI / 180
function projector(region, zoom) {
  const r = 296 * zoom,
    s = Math.sin(region.lat * rad),
    c = Math.cos(region.lat * rad)
  return (X, Y) => {
    const x = (X - 420) / r,
      y = (312 - Y) / r
    const d = 1 - x * x - y * y
    if (d < 0) return null
    const z = Math.sqrt(d)
    return {
      lat: Math.asin(clamp(y * c + z * s, -1, 1)) / rad,
      lon: wrap(region.lon + Math.atan2(x, z * c - y * s) / rad),
      x,
      y,
      z,
    }
  }
}
export function globe(canvas, region, zoom, coarse = false) {
  const ctx = canvas.getContext('2d')
  const project = projector(region, zoom)
  const step = coarse ? 4 : 2,
    w = 840 / step
  const buffer = document.createElement('canvas')
  buffer.width = w
  buffer.height = 624 / step
  const b = buffer.getContext('2d'),
    image = b.createImageData(w, buffer.height)
  let prev = 0
  for (let j = 0; j < buffer.height; j++)
    for (let i = 0; i < w; i++) {
      const p = project(i * step, j * step)
      if (!p) continue
      const { lat, lon, x, y, z } = p,
        h = globeHeight(lat, lon)
      const ice = clamp((Math.abs(lat) - 66) / 16)
      const dry = clamp(1 - Math.abs(Math.abs(lat) - 26) / 15)
      const high = clamp((h - 500) / 2700)
      const edge = (1 - z) ** 3
      const light = clamp(
        0.74 + 0.33 * z + 0.22 * (y - x) + clamp((prev - h) / 1450, -0.23, 0.28),
        0.32,
        1.28,
      )
      let color =
        h < 0
          ? [13, 76, 108]
          : [72 + 90 * dry + 75 * high, 137 + 14 * dry - 14 * high, 99 - 18 * dry + 14 * high]
      const snow = h < 0 ? ice * 0.6 : Math.max(ice, clamp((h - 2550) / 1500))
      const interval = zoom < 3 ? 15 : zoom < 10 ? 5 : 1
      const grid =
        Math.min(
          Math.abs(lat - interval * Math.round(lat / interval)),
          Math.abs(lon - interval * Math.round(lon / interval)),
        ) <
        0.24 / zoom
          ? 15
          : 0
      const k = 4 * (i + j * w)
      for (let n = 0; n < 3; n++)
        image.data[k + n] = (color[n] * (1 - snow) + 225 * snow) * light + edge * (55 + 35 * n) + grid
      image.data[k + 3] = 255
      prev = h
    }
  b.putImageData(image, 0, 0)
  ctx.clearRect(0, 0, 840, 624)
  ctx.drawImage(buffer, 0, 0, 840, 624)
  ctx.save()
  ctx.translate(420, 312)
  ctx.strokeStyle = '#ffdc86'
  ctx.lineWidth = 3
  ctx.shadowColor = '#18272b'
  ctx.shadowBlur = 6
  const width = (region.km * 296 * zoom) / 6371
  if (width > 12) ctx.strokeRect(-width / 2, (-width * 104) / 280, width, (width * 208) / 280)
  ctx.beginPath()
  ctx.arc(0, 0, 12, 0, 2 * Math.PI)
  ctx.stroke()
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2)
    ctx.fillStyle = '#ffdf95'
    ctx.fillRect(-1.5, 17, 3, 14)
  }
  ctx.restore()
}
export function rotate(canvas, region, zoom, change, scale) {
  let origin
  const pan = (x, y) => ({
    ...region,
    lat: +clamp(region.lat + (y * 0.22) / zoom, -84, 84).toFixed(4),
    lon: +wrap(region.lon - (x * 0.22) / zoom / Math.max(0.14, Math.cos(region.lat * rad))).toFixed(4),
  })
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    origin = { x: e.clientX, y: e.clientY, id: e.pointerId }
  }
  const motion = (e) =>
    pan(
      ((e.clientX - origin.x) * 840) / canvas.clientWidth,
      ((e.clientY - origin.y) * 624) / canvas.clientHeight,
    )
  canvas.onpointermove = (e) => {
    if (origin?.id === e.pointerId) globe(canvas, motion(e), zoom, true)
  }
  canvas.onpointercancel = () => {
    origin = null
    globe(canvas, region, zoom)
  }
  canvas.onpointerup = (e) => {
    if (origin?.id !== e.pointerId) return
    let r = motion(e)
    if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) < 4) {
      const rect = canvas.getBoundingClientRect()
      const p = projector(region, zoom)(
        ((e.clientX - rect.left) * 840) / rect.width,
        ((e.clientY - rect.top) * 624) / rect.height,
      )
      if (!p) return canvas.onpointercancel()
      r = { ...region, lat: +clamp(p.lat, -84, 84).toFixed(4), lon: +p.lon.toFixed(4) }
    }
    origin = null
    change(r)
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    scale(e.deltaY < 0 ? 2 : 0.5)
  }
}
