// The island grid measures regional travel. Local meshes and their contact
// distances use metres in an intentionally compressed, playable landscape.
// Keep this ratio fixed across zoom levels, forecasts and camera modes.
export const metre = 0.36
// Leave more space between buildings than in the original compact layout.
export const campSpacing = 0.56
export const shelterRadius = 1.65 * metre

// Horizontal ground distance on the focal plane of the perspective camera.
// Only display this regional approximation in the island overview.
export function mapRuler(kmPerUnit, distance, fov, viewportHeight) {
  if (!(kmPerUnit > 0 && distance > 0 && viewportHeight > 0)) return null
  const perPixel = kmPerUnit * 2 * distance * Math.tan(fov * Math.PI / 360) / viewportHeight
  const target = 116 * perPixel
  const unit = 10 ** Math.floor(Math.log10(target))
  const km = Number(([5, 2, 1].find(n => n * unit <= target) * unit).toPrecision(2))
  return { km, pixels: Math.round(km / perPixel) }
}
