import { bounds } from './island.js'

// Match the travel model's 220 m fallback for older worlds. A view owns
// its conversion, so race, replay and Watch can use different maps at once.
export const metre = 1 / 220
export function sceneMetre(world) {
  const km = world?.setup?.geo === 'earth'
    ? world.setup.region?.km / (2 * bounds.x)
    : world?.region?.km
  return Number.isFinite(km) && km > 0 ? 1 / (1000 * km) : metre
}

// Centre-to-centre distances in camps are more generous than body widths.
export const spacing = unit => unit * 1.55

// Horizontal ground distance on the focal plane of the perspective camera.
// Distances away from the screen centre depend on the viewing angle.
export function mapRuler(kmPerUnit, distance, fov, viewportHeight) {
  if (!(kmPerUnit > 0 && distance > 0 && viewportHeight > 0)) return null
  const perPixel = kmPerUnit * 2 * distance * Math.tan(fov * Math.PI / 360) / viewportHeight
  const target = 116 * perPixel
  const unit = 10 ** Math.floor(Math.log10(target))
  const km = Number(([5, 2, 1].find(n => n * unit <= target) * unit).toPrecision(2))
  return { km, pixels: Math.round(km / perPixel) }
}
