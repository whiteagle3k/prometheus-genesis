import { DynamicDrawUsage } from 'three'
import { clamp } from './island.js'

const { sin, abs, exp } = Math
const bell = (x, width) => exp(-((x / width) ** 2))
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))

// Sample the performance at any time, including a frozen or replayed frame.
// Eyes lead the head on a change of attention. The animation never rolls world RNG.
export function expression(p, seconds, g) {
  const { task, rest, tired, fear, strain, chew, focus, friendly } = g
  const t = seconds + p.id * 1.217
  const period = 3.18 + (p.id % 7) * 0.235
  const phase = ((t % period) + period) % period
  const blink = (a) => ease(a / 0.068) * (1 - ease((a - 0.083) / 0.12))
  const beat = t * 0.39 + 0.19 * fear
  function glance(x) {
    const i = Math.floor(x)
    const target = (k) => sin(k * 13.371 + p.id * 4.12)
    return target(i) + (target(i + 1) - target(i)) * ease((x - i - 0.86) / 0.14)
  }
  const alert = fear * (1 - rest)
  // Crossfade steady rhythms. Multiplying the entire elapsed clock by
  // a changing work effort made the head shake faster as a session aged.
  const effort = clamp(0.66 * strain + 0.34 * tired)
  const breath = (1 - effort) * sin(t * 1.92) + effort * sin(t * 3.57)
  const smile = friendly * (0.72 + 0.26 * sin(t * 2.2)) * (1 - tired) * (1 - alert)
  const narrow = 0.19 * focus + 0.23 * strain + 0.33 * tired + 0.13 * smile - 0.34 * alert
  const look = (1 - rest) * (1 - 0.78 * focus) * (1 + alert * 0.55)
  const closed = Math.max(rest, blink(phase), p.id % 4 === 1 ? blink(phase - 0.26) : 0)
  return {
    lid: closed + (1 - closed) * Math.min(0.65, narrow),
    brow: (0.86 * alert - 0.57 * focus - 0.46 * strain + 0.1 * breath + 0.29 * smile) * (1 - rest),
    concern: alert + 0.46 * tired,
    smile: smile - 0.32 * alert - 0.18 * tired,
    jaw:
      (1 - rest) *
      clamp(0.54 * alert + 0.5 * chew + (0.68 + 0.31 * breath) * (0.53 * tired + 0.52 * strain)),
    gaze: glance(beat) * look,
    down: (task === 'hunt' ? 0 : 0.7 * focus) + 0.28 * tired - 0.19 * alert + 0.15 * sin(t * 2.2),
    turn: 0.17 * glance(beat - 0.08) * look + 0.23 * rest,
    roll: 0.049 * sin(t * 1.72) * look + 0.059 * smile + 0.1 * rest,
    nod: 0.021 * breath + 0.095 * tired - 0.092 * alert + 0.043 * chew,
    breath,
  }
}

// Sparse bind-space deformations. The lid and lip landmarks share indices
// across the three hm08 templates. Compute weights once, after sculpting.
export function facialRig(position, ranges, ex, bridge, lipY, lidY) {
  const base = position.array
  const features = []
  const spans = []
  for (const [part, start, end] of ranges) {
    let first = end,
      last = start
    for (let i = start; i < end; i += 3) {
      const x = base[i],
        y = base[i + 1],
        z = base[i + 2]
      if (
        part === 'skin' &&
        (z < 0.083 || y < lipY - 0.071 || y > bridge + 0.063 || abs(x) > 0.096)
      )
        continue
      const ax = abs(x),
        dx = ax - ex,
        dy = y - lidY,
        lip = y - lipY
      const depth = ease((z - 0.083) / 0.044)
      const skin = part === 'skin'
      const mouth = skin ? depth * bell(lip, 0.023) * bell(ax, 0.036) : 0
      const corner = mouth * ease(ax / 0.023)
      const cheek = skin ? depth * bell(y - bridge + 0.029, 0.021) * bell(ax - 0.045, 0.023) : 0
      const brow =
        part === 'brow' ? 1 : skin ? depth * bell(dx, 0.031) * bell(y - bridge - 0.022, 0.011) : 0
      const eyelid =
        part === 'lash'
          ? 1
          : skin
            ? depth * (1 - ease((abs(dx) - 0.011) / 0.01)) * (1 - ease((abs(dy) - 0.0065) / 0.009))
            : 0
      const jaw =
        part === 'beard'
          ? 0.7
          : skin
            ? depth * ease((0.001 - lip) / 0.003) * (1 - ease((ax - 0.018) / 0.048))
            : 0
      const eye = part === 'iris' ? 1 : 0
      const globe = eye || part === 'white'
      if (!(eyelid || mouth || cheek || brow || jaw || globe)) continue
      first = Math.min(i, first)
      last = i + 3
      features.push({
        i,
        x,
        y,
        z,
        eye,
        globe,
        lid: eyelid * (-dy * 1.095 - 0.0013),
        lash: part === 'lash' ? 1 : 0,
        brow: brow * (0.0065 - dx * 0.12),
        inner: brow * (0.002 - dx * 0.19),
        lift: 0.012 * corner + 0.0045 * cheek,
        spread: Math.sign(x) * 0.007 * corner,
        jaw: jaw * 0.0085,
        cheek,
      })
    }
    if (last > first) spans.push([first, last - first])
  }
  position.setUsage(DynamicDrawUsage)
  return (f) => {
    const tuck = 0.007 * ease((f.lid - 0.45) / 0.53)
    for (const v of features) {
      const { i, x, y, z } = v
      base[i] = x + v.spread * f.smile + v.eye * f.gaze * 0.0039
      base[i + 1] =
        y +
        v.lid * f.lid +
        v.brow * f.brow +
        v.inner * f.concern +
        v.lift * f.smile -
        v.jaw * f.jaw -
        v.eye * f.down * 0.003
      base[i + 2] =
        z +
        v.lash * 0.002 * f.lid +
        (v.globe ? -tuck : 0.0018 * v.cheek * f.smile - 0.26 * v.jaw * f.jaw)
    }
    position.clearUpdateRanges()
    for (const [offset, length] of spans) position.addUpdateRange(offset, length)
    position.needsUpdate = true
  }
}
