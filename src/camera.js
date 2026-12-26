import { metre as defaultMetre } from './sceneScale.js'

// The same bearing can be reached after any number of full turns. Keep
// the representation closest to the camera, including across due south.
export function nearestAngle(from, to) {
  const delta = to - from
  return from + Math.atan2(Math.sin(delta), Math.cos(delta))
}

// Place the focus on a straight path over the island. Travel on the
// half-plane (position, viewing distance) gives a circular arc: pull back
// before crossing a ridge, then descend with the destination in frame.
// Pure zoom follows a geometric progression, so doubling and halving the
// image size feel equally fast. No saved world or camera state is mutated.
export function cameraFlight(start, end, aspect) {
  const span = Math.hypot(end.x - start.x, end.z - start.z)
  const travel = span * Math.min(1.9, Math.max(1.25, 1.05 / aspect))
  const d0 = start.distance
  const d1 = end.distance
  const arc = Math.acosh(1 + ((d0 - d1) ** 2 + travel ** 2) / (2 * d0 * d1))
  const yaw = nearestAngle(start.angle, end.angle) - start.angle
  const duration = Math.min(1.04, 0.32 + arc * 0.116 + Math.abs(yaw) * 0.09)
  const gain = Math.sinh(arc)
  const lift = Math.min(1, travel / (d0 + d1))
  return {
    duration,
    sample(seconds, x = end.x, z = end.z, distance = end.distance) {
      const t = Math.max(0, Math.min(1, seconds / duration))
      if (t === 0) return { ...start }
      if (t === 1) return { x, z, distance, pitch: end.pitch, angle: start.angle + yaw }
      const u = t * t * (3 - 2 * t)
      const left = Math.sinh(arc * (1 - u)) / d0
      const right = Math.sinh(arc * u) / d1
      const p = arc < 1e-6 ? u : right / (left + right)
      const pitch = start.pitch + (end.pitch - start.pitch) * u
      return {
        x: start.x + (x - start.x) * p,
        z: start.z + (z - start.z) * p,
        distance: (arc < 1e-6 ? d0 : gain / (left + right)) * (distance / d1) ** u,
        angle: start.angle + yaw * u,
        pitch: pitch + Math.max(0, 0.79 - pitch) * lift * 4 * u * (1 - u),
      }
    },
  }
}

// Limit automatic reframing when a hunter turns round or picks a new goal.
export function easeTurn(current, target, dt, maxRate) {
  const step = (target - current) * (1 - Math.exp(-dt * 6))
  return current + Math.min(maxRate * dt, Math.max(-maxRate * dt, step))
}

// Tilt the orbit over a nearby bank without changing its radius. Solving
// for eye height instead would send the camera far away when a ridge
// crosses close to the target. At map scale let hills pass underneath.
export function terrainPitch(height, x, y, z, angle, pitch, distance, metre = defaultMetre) {
  if (distance >= 35) return 0
  const reach = Math.cos(pitch) * distance
  const dx = Math.sin(angle) * reach
  const dz = Math.cos(angle) * reach
  const steps = Math.max(12, Math.ceil(reach * 4))
  let slope = 0
  for (let j = 1; j <= steps; j++) {
    const f = j / steps
    const surface = Math.max(0, height(x + dx * f, z + dz * f))
    slope = Math.max(slope, (surface + Math.max(0.25 * metre, reach * 0.01) - y) / (reach * f))
  }
  const weight = Math.min(1, (35 - distance) / 19)
  return Math.max(0, Math.atan(slope) - pitch) * weight * weight * (3 - 2 * weight)
}
