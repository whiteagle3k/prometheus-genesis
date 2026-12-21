import assert from 'node:assert/strict'
import test from 'node:test'
import { cameraFlight, easeTurn, nearestAngle, terrainPitch } from '../src/camera.js'

const actor = { x: -51, z: 11, distance: 7.45, angle: 0.3, pitch: 0.32 }
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} vs ${b}`)

test('a long crossing pulls back over the ridge and reaches both subjects without overshoot', () => {
  const other = { ...actor, x: 60, z: 5 }
  for (const aspect of [390 / 844, 1440 / 900]) {
    const flight = cameraFlight(actor, other, aspect)
    const { duration, sample } = flight
    assert.deepEqual(sample(0), actor)
    assert.deepEqual(sample(duration + 0.1), other)
    const mid = sample(duration / 2)
    close(mid.x, (actor.x + other.x) / 2)
    close(mid.z, (actor.z + other.z) / 2)
    assert.ok(mid.pitch > 0.7 && mid.distance > 60)
    let prev = actor
    for (let frame = 1; frame <= 90; frame++) {
      const current = sample((frame / 90) * duration)
      assert.ok(current.x >= prev.x && current.x <= other.x)
      assert.ok(current.z <= prev.z && current.z >= other.z)
      assert.ok(current.distance >= actor.distance)
      assert.equal(current.angle, actor.angle)
      prev = current
    }
  }
})

test('map zoom is geometric and reversible, with smooth starts and stops', () => {
  const map = { ...actor, distance: 340, pitch: 0.79 }
  const inward = cameraFlight(map, actor, 1)
  const outward = cameraFlight(actor, map, 1)
  close(inward.sample(inward.duration / 2).distance, Math.sqrt(actor.distance * map.distance))
  for (const u of [0.002, 0.2, 0.5, 0.74, 0.99]) {
    const a = inward.sample(inward.duration * u)
    const b = outward.sample(outward.duration * (1 - u))
    close(a.distance, b.distance)
    close(a.pitch, b.pitch)
  }
  assert.ok(inward.sample(inward.duration * 0.002).distance > map.distance * 0.999)
  assert.ok(inward.sample(inward.duration * 0.998).distance < actor.distance * 1.001)
})

test('reselection, changing destination and interrupted travel stay continuous', () => {
  const fixed = cameraFlight(actor, actor, 1)
  assert.deepEqual(fixed.sample(fixed.duration / 2), actor)
  const flight = cameraFlight(actor, { ...actor, x: 95 }, 1)
  const start = flight.sample(flight.duration * 0.37)
  const redirect = cameraFlight(start, actor, 1)
  assert.deepEqual(redirect.sample(0), start)
  assert.deepEqual(redirect.sample(redirect.duration, -42, 3, 10), { ...actor, x: -42, z: 3, distance: 10 })
})

test('yaw uses the short arc across south and automatic turns have a real-time speed limit', () => {
  const from = 5 * Math.PI - 0.08
  const to = -Math.PI + 0.08
  close(nearestAngle(from, to), from + 0.16)
  const flight = cameraFlight({ ...actor, angle: from }, { ...actor, angle: to }, 1)
  close(flight.sample(flight.duration / 2).angle, 5 * Math.PI)
  for (const fps of [15, 30, 60, 120]) {
    let angle = 0
    for (let i = 0; i < fps; i++) angle = easeTurn(angle, Math.PI, 1 / fps, 1.45)
    close(angle, 1.45)
    const back = easeTurn(angle, angle - 0.01, 1 / fps, 1.45)
    assert.ok(back < angle && back > angle - 0.01)
  }
})

test('line of sight clears a river bank between the camera and its subject', () => {
  const terrain = (x) => Math.max(-2, 5 - Math.abs(x - 6))
  const pitch = 0.29
  const elevation = pitch + terrainPitch(terrain, 0, 1, 0, Math.PI / 2, pitch, 12)
  assert.ok(elevation > pitch)
  for (let i = 1; i <= 120; i++) {
    const ray = 1 + Math.sin(elevation) * (i / 10)
    assert.ok(ray > terrain(Math.cos(elevation) * (i / 10)))
  }
  assert.equal(terrainPitch(() => -2, 0, 1, 0, 0, pitch, 12), 0)
  assert.equal(terrainPitch(() => 90, 0, 1, 0, 0, pitch, 52), 0)
})
