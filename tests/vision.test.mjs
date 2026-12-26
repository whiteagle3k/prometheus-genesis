import test from 'node:test'
import assert from 'node:assert/strict'
import { species } from '../src/species.js'
import { HUMAN_VISION, ANIMAL_VISION, visionProfile } from '../src/vision.js'

test('Every species has a distinct biological vision profile with valid FOV bounds', () => {
  assert.equal(ANIMAL_VISION.length, species.length)
  for (let k = 0; k < species.length; k++) {
    const p = visionProfile({ type: 'animal', kind: k })
    assert.ok(p.minFov < p.fov && p.fov < p.maxFov, species[k].name)
    assert.equal(p.dichromat, 1, `${species[k].name} should be dichromatic`)
    assert.ok(p.nightBoost > 0, `${species[k].name} should have low-light boost`)
  }
  const human = visionProfile({ id: 0, name: 'Aran' })
  assert.equal(human, HUMAN_VISION)
  assert.equal(human.dichromat, 0)
})

test('Prey with lateral eyes have wider FOV than forward-facing predators and humans', () => {
  const human = visionProfile({ id: 0 })
  const deer = visionProfile({ type: 'animal', kind: 0 })
  const hare = visionProfile({ type: 'animal', kind: 2 })
  const wolf = visionProfile({ type: 'animal', kind: 7 })
  const fox = visionProfile({ type: 'animal', kind: 6 })
  assert.ok(hare.fov > deer.fov && deer.fov > wolf.fov && wolf.fov > human.fov)
  assert.ok(hare.panorama > deer.panorama && deer.panorama > wolf.panorama)
  assert.ok(wolf.nightBoost > human.nightBoost && fox.nightBoost > deer.nightBoost)
})
