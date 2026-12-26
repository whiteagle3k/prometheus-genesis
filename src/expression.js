import { DynamicDrawUsage } from 'three'
import { clamp } from './island.js'

const { sin, abs, exp } = Math
const bell = (x, width) => exp(-((x / width) ** 2))
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))

// Independent, irregular holds. A change of attention starts with a short
// saccade, then the head catches up while the eyes settle back in the socket.
// Only fixed traits affect the clocks, so a change of task never resets them.
function attention(t, id, curiosity) {
  const period = 3.28 - 1.27 * curiosity
  const i = Math.floor(t / period)
  // Even the shortest hold leaves 1.30s for the gaze to settle before the next beat.
  const a = t - i * period - (0.225 + 0.125 * sin(7.84 * i + id)) * period
  const from = sin(i * 14.37 + id * 4.12)
  const to = sin((i + 1) * 14.37 + id * 4.12)
  const eyes = ease(a / 0.099)
  const head = ease((a - 0.086) / 0.53)
  const target = from + (to - from) * eyes
  return {
    gaze: 0.44 * target + 0.32 * (to - from) * (eyes - head),
    turn: from + (to - from) * head,
    lift: 0.11 * sin(i * 3.94 + id) * ease(a / 0.16) * (1 - ease((a - 0.58) / 0.62)),
    glance: ease((a - 0.055) / 0.36) * (1 - ease((a - 0.76) / 0.52)),
  }
}

function eyelids(t, id) {
  const period = 3.13 + (id % 7) * 0.213
  const i = Math.floor(t / period)
  const phase = t - period * i - (0.39 + 0.235 * sin(4.41 * i + id)) * period
  const blink = a => ease(a / 0.062) * (1 - ease((a - 0.087) / 0.128))
  return blink(phase) + ((7 * i + id) % 13 === 1 ? blink(phase - 0.29) : 0)
}

// All values can be reconstructed from one observed pose and time. No
// animation history or random draws are needed when scrubbing a replay.
export function expression(p, seconds, g) {
  const { task, rest, tired, fear, strain, chew, focus, friendly } = g
  const t = seconds + p.id * 1.217
  const curiosity = p.genes?.curious ?? 0.5
  const sociability = p.genes?.social ?? 0.5
  const caution = p.genes?.caution ?? 0.5
  const awake = 1 - rest
  const alert = clamp(fear) * awake
  const hunting = p.action === 'hunt'
  const fleeing = p.action === 'flee'
  const scanning = attention(t, p.id, curiosity)
  const survey = p.frame?.survey
  const lower = p.frame?.lower ?? 0
  const sip = g.meal ? g.swing ** 2 : 0
  const drinking = p.action === 'drink'
  const studying = task === 'fish' || task === 'forage' || task === 'wood' || task === 'butcher'
  // Keep the eyes on a spear strike or on the load being set down.
  const intent = hunting ? 0.92 : Math.max(focus * 0.72, lower, sip * 0.68)
  const look = awake * (1 - intent) * (1 - 0.56 * (g.run ?? 0)) * (fleeing ? 0.54 : 1)
  const side = p.id % 2 ? 1 : -1
  const check = fleeing ? side * scanning.glance * awake : 0
  const tilt = friendly * scanning.glance * (0.54 + 0.46 * sociability) * awake
  // Crossfade steady rhythms. Multiplying the entire elapsed clock by
  // a changing work effort made the head shake faster as a session aged.
  const effort = clamp(0.66 * strain + 0.34 * tired)
  const breath = (1 - effort) * sin(t * 1.92) + effort * sin(t * 3.57)
  const smile = (friendly * (0.32 + 0.35 * sociability) + 0.31 * tilt) *
    (1 - tired) * (1 - alert) * awake
  const narrow = 0.19 * focus + 0.23 * strain + 0.33 * tired + 0.13 * smile - 0.29 * alert
  const closed = Math.max(rest, eyelids(t, p.id))
  const down = hunting ? 0.03 + 0.18 * strain :
    Math.max(0.59 * focus, lower * 0.77, g.meal ? 0.56 - 0.64 * sip : 0)
  return {
    lid: closed + (1 - closed) * clamp(narrow, -0.22, 0.65),
    brow: (0.76 * alert - 0.5 * focus - 0.4 * strain + 0.07 * breath + 0.28 * smile) * awake,
    asymmetry: side * (0.15 * tilt + 0.13 * curiosity * scanning.glance * look),
    concern: (alert + 0.46 * tired) * awake,
    smile: smile - (0.32 * alert + 0.18 * tired) * awake,
    jaw: awake * clamp(0.48 * alert + 0.54 * chew + 0.18 * sip +
      (0.68 + 0.31 * breath) * (0.53 * tired + 0.52 * strain)),
    gaze: clamp(scanning.gaze * look + 0.55 * check + 0.052 * sin(t * 2.8) * awake, -1, 1),
    down: awake * clamp(down + .48*(survey?.ground??0) + 0.21 * tired - 0.19 * alert - scanning.lift * look, -0.5, 1),
    turn: scanning.turn * look * ((survey?.still ? .48 : .11) + 0.16 * curiosity + alert * 0.06) +
      (0.4 + 0.16 * caution) * check + 0.23 * rest,
    roll: 0.031 * scanning.turn * look + side * 0.067 * tilt + 0.1 * rest,
    nod: 0.015 * breath + 0.081 * tired - 0.071 * alert + 0.032 * chew +
      awake * ((studying ? 0.047 : 0) + 0.043 * tilt + 0.081 * lower -
        (drinking ? 0.068 : 0.024) * sip - 0.19 * scanning.lift * look),
    breath,
  }
}

// Sparse bind-space deformations. The lid and lip landmarks share indices
// across the three hm08 templates. Compute weights once, after sculpting.
export function facialRig(position, ranges, ex, bridge, lipY, lidY, ez) {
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
        side: Math.sign(x),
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
    // Rotate each iris, pupil and catchlight about its own globe, including
    // the depth change visible from a three-quarter view.
    const yaw = 0.256 * f.gaze, pitch = 0.19 * f.down
    const sx = sin(pitch), cx = Math.cos(pitch), sy = sin(yaw), cy = Math.cos(yaw)
    for (const v of features) {
      const { i, x, y, z } = v
      if (v.eye) {
        const dx = x - v.side * ex, dy = y - bridge, dz = z - ez
        const depth = sx * dy + cx * dz
        base[i] = v.side * ex + cy * dx + sy * depth
        base[i + 1] = bridge + cx * dy - sx * dz
        base[i + 2] = ez + cy * depth - sy * dx - tuck
        continue
      }
      base[i] = x + v.spread * f.smile
      base[i + 1] =
        y +
        v.lid * f.lid +
        v.brow * (f.brow + v.side * f.asymmetry) +
        v.inner * f.concern +
        v.lift * f.smile * (1 + v.side * f.asymmetry) -
        v.jaw * f.jaw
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
