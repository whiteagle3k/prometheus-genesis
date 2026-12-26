import { riverGrip } from './spearfishing.js'
import * as T from 'three'
import data from './hm08.js'
import { appearance } from './appearance.js'
import { shares } from './ancestry.js'
import { bundle, craft } from './props.js'
import { expression, facialRig } from './expression.js'
import { pose } from './motion.js'
import { gait } from './gait.js'
import { clamp } from './island.js'

const { sin, cos, PI, abs, exp } = Math
const TAU = 2 * PI
const read = (str, Type = Uint8Array) =>
  new Type(Uint8Array.from(atob(str), (c) => c.charCodeAt(0)).buffer)
const baseIndices = read(data.triangles, Uint16Array)
const joints = read(data.bones),
  weights = read(data.weights)
const templates = new Map()
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const pigment = (c) => new T.Color(c)
const parents = [-1, 0, 1, 2, 0, 4, 5, 1, 7, 8, 9, 0, 11, 12, 1, 14, 15, 16]
const gauss = (x, s) => exp(-(x * x) / (s * s))

// Shape cues, not metric estimates. See docs/art.md for the evidence and
// uncertainty behind the visual blend. Never alters a simulated body or trait.
export function proportions(p, years) {
  const [, n, d] = shares(p)
  const mature = clamp(years / 18)
  const build = appearance(p, years)
  return {
    n: n * mature,
    d: d * mature,
    lowerRibs: 1 + 0.105 * n * mature,
    jaw: build.jaw * (1 + 0.075 * n + 0.066 * d),
    head: 1.04 + 0.08 * (1 - mature),
    brow: 0.0035 + (0.012 * n + 0.008 * d) * mature,
    midface: 0.019 * n * mature,
    chin: (0.013 * n + 0.008 * d) * mature,
    vault: (0.031 * n + 0.016 * d) * mature,
  }
}

function sculpt(p, years, portrait) {
  const look = appearance(p, years)
  const { skin, tunic, accent, fur, wrap, hair, style, beard, woman } = look
  const type = years < 18 ? 'child' : woman ? 'female' : 'male'
  if (!templates.has(type)) templates.set(type, read(data[type].p, Int16Array))
  const original = templates.get(type)
  const P = proportions(p, years)
  const child = type === 'child'
  const jointsAt = data[type].j.map((a) => vec(...a))
  const eye = jointsAt[18],
    bridge = eye.y

  const skinTone = pigment(skin).lerp(pigment(0xbb7552), 0.23)
  const coat = pigment(tunic),
    trim = pigment(accent),
    hairTone = pigment(hair)
  const seam = pigment(0x57321e),
    boot = pigment(0x54311f)
  const iris = pigment(p.id % 3 === 0 ? 0x664322 : 0x40291c)
  const positions = [],
    colors = [],
    bones = [],
    influence = [],
    indices = [...baseIndices]
  const rgb = new T.Color()
  const noise = (i) => {
    const a = sin((i + 1) * 731.914 + p.id * 523.18) * 4923
    return a - Math.floor(a)
  }
  function point(x, y, z, c, b, tone = 1, other = 0, amount = 0) {
    positions.push(x, y, z)
    colors.push(c.r * tone, c.g * tone, c.b * tone)
    bones.push(b, other, 0, 0)
    influence.push(1 - amount, amount, 0, 0)
  }
  function join(start, sides) {
    for (let j = 0; j < sides; j++) {
      const a = start + j,
        b = start + ((j + 1) % sides)
      indices.push(a, b, a + sides, b, b + sides, a + sides)
    }
  }
  // Add one continuous strand or a stitched edge, tapering between stations.
  function cord(nodes, hue, b, segments = 6) {
    let last
    for (let i = 0; i < nodes.length; i++) {
      const [x, y, z, r] = nodes[i]
      const before = nodes[Math.max(0, i - 1)],
        after = nodes[Math.min(nodes.length - 1, i + 1)]
      const t = vec(after[0] - before[0], after[1] - before[1], after[2] - before[2]).normalize()
      const n = last || (abs(t.x) < 0.85 ? vec(1, 0, 0) : vec(0, 0, 1))
      const v = t.clone().cross(n).normalize(),
        u = v.clone().cross(t)
      last = u
      const base = positions.length / 3
      for (let j = 0; j < segments; j++) {
        const a = (j * TAU) / segments,
          k = cos(a) * r,
          l = sin(a) * r
        point(
          x + k * u.x + l * v.x,
          y + k * u.y + l * v.y,
          z + k * u.z + l * v.z,
          hue,
          b,
          0.8 + 0.24 * noise(j + 17 * i),
        )
      }
      if (i) join(base - segments, segments)
    }
  }
  function oval(x, y, z, rx, ry, rz, c, b, sides = 10, rings = 6) {
    for (let h = 0; h <= rings; h++) {
      const a = (h * PI) / rings
      const start = positions.length / 3
      for (let j = 0; j < sides; j++) {
        const t = (j * TAU) / sides
        point(x + sin(a) * sin(t) * rx, y - cos(a) * ry, z + sin(a) * cos(t) * rz, c, b)
      }
      if (h) join(start - sides, sides)
    }
  }
  const variation = (i) => 2 * noise(i + 930) - 1
  const nasalScale = variation(0),
    cheekWidth = variation(1),
    lipWidth = variation(2)
  const chinLength = variation(3),
    arch = variation(4),
    noseLength = variation(5)
  const weathering = clamp((years - 29) / 36)
  const headFaces = []
  const faceTint = pigment(0x9b4832),
    lipTint = pigment(0x743b34)
  for (let i = 0; i < original.length / 3; i++) {
    let x = original[i * 3] / 10000,
      y = original[i * 3 + 1] / 10000,
      z = original[i * 3 + 2] / 10000
    const b = joints[i * 4],
      local = b >= 11 ? b - 7 : b
    const ax = abs(x),
      dy = y - bridge
    rgb.copy(skinTone)
    if (b === 3) {
      const front = clamp((z - 0.062) * 13)
      const nasal = gauss(x, 0.026) * gauss(dy + 0.034, 0.036)
      const jaw = gauss(dy + 0.083, 0.048)
      const cranium = clamp((dy - 0.011) / 0.1)
      const brow = gauss(dy - 0.021, 0.012) * gauss(ax - 0.035, 0.039)
      const cheek = gauss(dy + 0.029, 0.025) * gauss(ax - 0.061, 0.028)
      const mouth = gauss(dy + 0.073, 0.018) * gauss(ax, 0.034)
      x *=
        1 +
        (P.jaw - 1) * jaw +
        (0.18 * P.n + 0.14 * nasalScale) * nasal +
        0.086 * cheekWidth * cheek +
        0.16 * lipWidth * mouth +
        0.048 * P.d * cheek
      y += front * (0.0052 * noseLength * nasal - 0.008 * chinLength * jaw)
      z +=
        front * (0.0052 * nasalScale * nasal + 0.0035 * cheekWidth * cheek + 0.0021 * arch * brow)
      z +=
        front *
        (P.midface * gauss(dy + 0.044, 0.045) * (0.81 + 0.19 * gauss(x, 0.029)) +
          P.brow * brow -
          P.chin * jaw)
      z -=
        P.vault * (0.52 + 0.48 * cranium) * clamp((dy + 0.013) / 0.095) +
        P.vault * clamp((0.02 - z) * 11) * 0.5
      y -= P.vault * 0.42 * cranium
      const eyes = gauss(ax - eye.x, 0.027) * gauss(dy, 0.014)
      const lips = gauss(x, 0.023) * gauss(dy + 0.073, 0.008) * front
      const blush = gauss(ax - 0.046, 0.023) * gauss(dy + 0.029, 0.023) * front
      rgb.lerp(faceTint, 0.46 * blush).lerp(lipTint, 0.94 * lips)
      const lipLine =
        gauss(y - (original[523 * 3 + 1] + original[474 * 3 + 1]) / 20000, 0.0026) *
        gauss(ax, 0.022)
      rgb.multiplyScalar(1 - 0.79 * front * lipLine)
      const nostril = gauss(ax - 0.011, 0.0056) * gauss(dy + 0.045, 0.006) * front
      const temple = gauss(dy + 0.012, 0.004) * gauss(ax - 0.046, 0.018)
      const crease = gauss(dy + 0.068 - (ax - 0.028) * 1.6, 0.005) * gauss(ax - 0.026, 0.013)
      rgb.multiplyScalar(
        1 -
          0.52 * eyes * front -
          0.23 * gauss(dy + 0.107, 0.022) -
          0.54 * nostril -
          weathering * front * (0.38 * temple + 0.24 * crease),
      )
      if (
        front > 0.48 &&
        ax > 0.035 &&
        ax < 0.075 &&
        abs(dy + 0.028 + ax * 0.09) < 0.004 &&
        look.mark === 1
      )
        rgb.lerp(pigment(0x96331a), 0.77)
    } else if (local === 6 || (local === 5 && y < 0.245)) {
      rgb.copy(boot)
      x += (x - Math.sign(x) * 0.185) * 0.05
      z *= 1.025
    } else if (local === 4 || b <= 1 || (local === 7 && y > 1.335)) {
      rgb.copy(local === 4 ? seam : coat)
    }
    if (b === 3 || b === 2) {
      const factor = (P.head - 1) * clamp((y - 1.49) / 0.1)
      x *= 1 + factor
      z += (z - 0.05) * factor
    }
    if (local === 8 || local === 5 || local === 7) {
      const arm = local !== 5
      const origin = jointsAt[b],
        end = jointsAt[b + 1]
      const q = clamp((y - origin.y) / (end.y - origin.y))
      const bulk = (0.035 + 0.13 * P.n) * (arm ? 1.15 : 1)
      x += (x - (origin.x + (end.x - origin.x) * q)) * bulk
      z += (z - (origin.z + (end.z - origin.z) * q)) * bulk
    }
    positions.push(x, y, z)
    colors.push(rgb.r, rgb.g, rgb.b)
    for (let k = i * 4; k < i * 4 + 4; k++) {
      bones.push(joints[k])
      influence.push(weights[k] / 255)
    }
  }
  const ranges = [['skin', 0, positions.length]]
  const lipY = (positions[474 * 3 + 1] + positions[523 * 3 + 1]) * 0.5
  const lidY = (positions[6785 * 3 + 1] + positions[6828 * 3 + 1]) * 0.5
  // Project features onto each individual's actual triangulated brow.
  for (let i = 0; i < baseIndices.length; i += 3) {
    const a = baseIndices[i] * 3,
      b = baseIndices[i + 1] * 3,
      c = baseIndices[i + 2] * 3
    if (positions[a + 1] < bridge - 0.12 || positions[a + 2] < 0.055) continue
    const x = positions[a],
      y = positions[a + 1],
      z = positions[a + 2]
    const ux = positions[b] - x,
      uy = positions[b + 1] - y,
      vx = positions[c] - x,
      vy = positions[c + 1] - y
    const det = ux * vy - uy * vx
    if (abs(det) > 1e-10)
      headFaces.push({
        x,
        y,
        z,
        ux,
        uy,
        vx,
        vy,
        det,
        uz: positions[b + 2] - z,
        vz: positions[c + 2] - z,
      })
  }
  function surface(x, y) {
    let depth = 0
    for (const f of headFaces) {
      const u = ((x - f.x) * f.vy - (y - f.y) * f.vx) / f.det
      if (u < 0 || u > 1) continue
      const v = ((y - f.y) * f.ux - (x - f.x) * f.uy) / f.det
      if (v >= 0 && u + v <= 1) depth = Math.max(depth, f.z + f.uz * u + f.vz * v)
    }
    return depth
  }
  // Wrap skirt, fitted hide tunic and lower belt. Shared skin weights
  // let fabric flex at the waist, collar and hips without detached seams.
  const male = !woman && !child
  const lower = P.lowerRibs,
    broad = male ? 1.12 : 1
  const hem = 0.746 - 0.069 * (p.id % 3)
  const width = male ? 0.191 : 0.169
  const waist = width * lower
  const garment = (rings, sides = 72) => {
    for (let i = 0; i < rings.length; i++) {
      const [y, rx, rz, offset, tone, hue, rough = 0] = rings[i]
      const start = positions.length / 3
      for (let j = 0; j < sides; j++) {
        const a = (j * TAU) / sides
        const wave = rough * (0.35 * sin(7 * a) + 0.5 * sin(3 * a + style) + 0.2 * noise(j))
        const pleat = 11*a + .6*sin(a*3+style) + 1.8*(y-1)
        const crease = cos(pleat) + .42*cos(2*pleat+.76) + .27*sin(a*29+6*y)
        const w = 1 + (y < 1 ? 0.067 : 0.032) * crease + 0.036 * wave
        const x = sin(a) * rx * w
        const rise = y < 0.85 ? 0.045 * sin(a) + wave : wave
        const leg =
          clamp((0.99 - y) * 5.8) * (0.62 + 0.38 * abs(sin(a))) * (0.64 + 0.36 * clamp(1 + cos(a)))
        const spine = clamp((y - 0.99) / 0.21)
        point(
          x,
          y + rise,
          cos(a) * rz * w + offset,
          hue,
          0,
          tone * (0.83 + 0.16 * crease + 0.21 * noise(j + i * 10)),
          y < 0.98 ? (x > 0 ? 4 : 11) : 1,
          y < 0.98 ? leg : spine,
        )
      }
      if (i) join(start - sides, sides)
    }
  }
  garment([
    [hem, 0.277, 0.224, 0.036, 0.69, seam, 0.083],
    [hem + 0.026, 0.277, 0.224, 0.036, 0.97, trim, 0.083],
    [hem + 0.046, 0.274, 0.221, 0.036, 0.97, coat, 0.083],
    [hem*.45+.478, .264, .214, .035, .96, coat, .04],
    [0.876, 0.25, 0.2, 0.035, 0.94, coat, 0.018],
    [0.988, 0.206, 0.164, 0.035, 0.84, coat],
    [1.084, waist, 0.148, 0.037, 0.77, coat],
    [1.148, waist * 0.97, 0.144, 0.037, 0.87, coat],
    [1.23, 0.177 * broad, 0.138, 0.046, 0.99, coat],
    [1.32, 0.183 * broad, woman ? 0.151 : 0.138, 0.044, 0.98, coat],
    [1.396, 0.192 * broad, 0.131, 0.03, 0.87, coat],
    [1.46, 0.208 * broad, 0.124, 0.026, 0.87, coat, 0.017],
    [1.508, 0.141, 0.1, 0.018, 0.96, coat],
    [1.53, 0.071, 0.074, 0.025, 0.79, seam],
  ])
  garment([
    [1.067, waist + 0.017, 0.167, 0.037, 0.93, seam, 0.024],
    [1.121, waist + 0.01, 0.162, 0.037, 1.15, seam, 0.024],
  ])
  garment([
    [1.091, waist + 0.02, 0.17, 0.037, 0.91, trim, 0.024],
    [1.103, waist + 0.018, 0.169, 0.037, 0.94, trim, 0.024],
  ])
  // Bind the leather wraps to the same lower-leg and forearm joints
  // as the skin. Their direction follows the individual bind pose.
  if (!child) {
    for (const bone of [5, 12, 8, 15]) {
      const arm = bone === 8 || bone === 15
      if (arm && wrap === 0) continue
      const axis = jointsAt[bone + 1].clone().sub(jointsAt[bone])
      const u = axis
        .clone()
        .cross(vec(0, 0, 1))
        .normalize()
      const v = axis.clone().cross(u).normalize()
      const start = arm ? 0.53 : 0.61,
        span = arm ? 0.34 : 0.32
      const radius = arm ? 0.05 : 0.07
      for (let j = 0; j < 9; j++) {
        const base = positions.length / 3,
          frac = j / 8
        const hue = j === 1 || j === 7 ? trim : j % 2 ? seam : boot
        for (let l = 0; l < 14; l++) {
          const a = (TAU * l) / 14
          const t = start + span * frac + 0.019 * sin(a + frac * 2)
          const r = radius * (1.12 - 0.33 * frac) * (j % 2 ? 1.09 : 1)
          const pt = jointsAt[bone]
            .clone()
            .addScaledVector(axis, t)
            .addScaledVector(u, r * cos(a))
            .addScaledVector(v, r * sin(a))
          point(pt.x, pt.y, pt.z, hue, bone, 0.78 + 0.27 * noise(l + j))
        }
        if (j) join(base - 14, 14)
      }
    }
  }
  const shoulder = pigment(fur)
  garment([
    [1.372, 0.227 * broad, 0.166, 0.024, 0.72, shoulder, 0.057],
    [1.463, 0.245 * broad, 0.151, 0.02, 0.88, shoulder, 0.019],
    [1.538, 0.092, 0.102, 0.018, 1.02, shoulder],
    [1.54, 0.053, 0.058, 0.02, 0.84, shoulder],
  ])
  const locks = portrait ? 760 : 402
  for (let j = 0; j < locks; j++) {
    const a = j * 2.399
    const x = sin(a) * 0.222 * broad,
      z = cos(a) * 0.157
    const offset = 0.012 * sin(a * 3 + style) + 0.014 * (noise(j) - 0.5)
    const length = (wrap === 0 ? 0.025 : 0.063) + 0.045 * noise(j)
    const hue = shoulder.clone().multiplyScalar(0.24 + 0.76 * noise(j + 2))
    const root = 0.39 + 0.51 * noise(j + 4),
      radius = portrait ? 0.0035 : 0.0065
    const turn = 0.029 * sin(a * 5 + style) + 0.01 * noise(j)
    const nodes = []
    for (let i = 0; i < 6; i++) {
      const t = i / 5,
        k = root + t * (1.12 - root)
      const dy = Math.max(0, k - 0.77)
      const y =
        1.594 - 0.096 * k - 0.95 * dy * dy + offset - 0.037 * t * t - 0.024 * Math.max(0, cos(a))
      nodes.push([
        x * k + cos(a) * t * turn,
        y - 0.95 * length * t * t,
        0.022 + z * k - sin(a) * t * turn,
        radius * (1 - t * t),
      ])
    }
    cord(nodes, hue, 1, 4)
  }
  for (let j = -10; j <= 10; j++) {
    const a = j * 0.121
    oval(
      0.165 * sin(a),
      1.324 + 0.076 * abs(a),
      0.053 + 0.166 * cos(a),
      0.01,
      0.012,
      0.009,
      j % 2 ? trim : pigment(0xdac29b),
      1,
      6,
      4,
    )
  }
  cord(
    [
      [0, 1.331, 0.223, 0.013],
      [0.003, 1.296, 0.219, 0.02],
      [-0.008, 1.249, 0.217, 0],
    ],
    pigment(0xe4cf9e),
    1,
  )
  oval(-0.127, 1.021, 0.17, 0.061, 0.084, 0.043, seam, 0)
  oval(-0.129, 1.062, 0.194, 0.065, 0.03, 0.035, coat, 0)
  oval(-0.127, 1.05, 0.222, 0.011, 0.011, 0.01, trim, 0)

  // A shoulder sling runs from the hip pouch across the chest. Each
  // station follows both spine and pelvis as the torso twists.
  if (!child) {
    const leather = pigment([0x714523,0x96643c,0x593320][p.id%3])
    for (let j=0;j<=32;j++) {
      const t=j/32, x=-.13+.297*t, y=1.062+.396*t
      const f=clamp((y-.99)/.21)
      const z=.037+(.173+.037*clamp((t-.53)*3))*Math.sqrt(1-(x/.25)**2)
      const start=positions.length/3
      for(let i=0;i<10;i++){
        const a=i*TAU/10
        point(x+.023*cos(a), y-.016*cos(a), z+.009*sin(a)-.014*cos(a)*x/.16,
          i===0 || i===5 ? seam : leather,0,.84+.23*noise(j+i),1,f)
      }
      if(j)join(start-10,10)
      if(j%2 && t>.35) oval(x,y,z+.01,.004,.006,.003,trim,1,5,3)
    }
    for (let i=0;i<3;i++){
      const x=.082+i*.012
      cord([[x,1.12,.198,.006],[x-.021,1.073,.216,.007],
        [x+.009,.991,.206,.006],[x+.026,.93-.04*noise(i),.23,.002]],i===1?trim:leather,0,5)
    }
  }

  // The eye position follows the same deformation as the sockets.
  const ex = eye.x * P.head,
    ez = 0.05 + (eye.z - 0.05) * P.head + 0.004 * P.n
  for (const s of [-1, 1]) {
    const x = s * ex
    let start = positions.length
    oval(x, bridge, ez, 0.0156, 0.0145, 0.0149, pigment(0xdac6a1), 3, 18, 12)
    ranges.push(['white', start, positions.length])
    start = positions.length
    oval(x, bridge, ez + 0.014, 0.0067, 0.0069, 0.0026, iris, 3, 14, 9)
    oval(x, bridge, ez + 0.016, 0.0034, 0.0036, 0.001, pigment(0x140e0b), 3)
    oval(
      x - 0.0021,
      bridge + 0.0026,
      ez + 0.017,
      0.0012,
      0.0012,
      0.00065,
      pigment(0xffefd7),
      3,
      6,
      4,
    )
    ranges.push(['iris', start, positions.length])
    start = positions.length
    if (portrait) {
      const nodes = []
      for (let i = 0; i <= 16; i++) {
        const t = i / 16,
          px = x + s * (t - 0.5) * 0.032,
          py = lidY + 0.0004 + 0.0047 * sin(t * PI)
        const d = surface(px, py)
        nodes.push([
          px,
          py,
          Math.max(
            d,
            ez + Math.sqrt(Math.max(0, 0.015 ** 2 - (px - x) ** 2 - (py - bridge) ** 2)),
          ) + 0.00066,
          0.00085 * sin(t * PI) ** 0.52,
        ])
      }
      cord(nodes, hairTone, 3)
    }
    ranges.push(['lash', start, positions.length])
    start = positions.length
    const curve = (t) => bridge + 0.014 + 0.007 * sin(t * PI) + 0.004 * arch * t - 0.005 * t * t
    const nodes = []
    for (let i = 0; i <= 16; i++) {
      const t = i / 16,
        px = x + s * (t * 0.048 - 0.022),
        py = curve(t)
      nodes.push([
        px,
        py,
        surface(px, py) + 0.00031,
        (0.0005 + 0.0034 * sin(t * PI) ** 0.63) * (1.1 - 0.47 * t),
      ])
    }
    cord(nodes, hairTone, 3)
    for (let i = 0; i < 42; i++) {
      const t = i / 42,
        px = x + s * (0.048 * t - 0.022),
        py = curve(t) - 0.004 * noise(i)
      const dx = s * (0.002 + 0.004 * t),
        dy = 0.004 + 0.003 * noise(i + 2) - 0.009 * t * t
      cord(
        [
          [px, py, surface(px, py) + 0.001, 0.00075],
          [px + dx, py + dy, surface(px + dx, py + dy) + 0.0008, 0],
        ],
        hairTone,
        3,
        4,
      )
    }
    ranges.push(['brow', start, positions.length])
  }
  // Locks grow over the elongated vault. The open part of the hairline
  // preserves the shape of the forehead in profile.
  const top = 1.8 - P.vault * 0.42
  const r = (child ? 0.106 : 0.096) * P.head
  const hz = 0.044 - P.vault * 0.77
  const crown = top - 0.081
  const long = style === 2 || style === 5
  const tied = style === 3 || style === 4
  const depth = (child ? 0.124 : 0.115) * P.head + P.vault * 0.23
  oval(0, crown + 0.015, hz, r * 0.96, 0.082, depth * 0.92, hairTone, 3, 28, 14)
  for (let i = 0; i < (portrait ? 355 : 115); i++) {
    const a = i * 2.399963,
      front = cos(a),
      q = noise(i)
    const hairColor = hairTone.clone().multiplyScalar(0.62 + 1.05 * noise(i + 9))
    const length = (long ? 0.32 : 0.155) + q * (long ? 0.14 : 0.064)
    const fringe = clamp((front - 0.24) * 2)
    const nodes = []
    for (let j = 0; j <= 10; j++) {
      const t = j / 10
      const arc = t * (1.93 - (0.965 + 0.095 * arch) * fringe)
      const w = a + 0.43 * (1 - t) + 0.048 * sin(8 * t + i)
      const ring = sin(arc) * (1 + 0.102 * q + 0.031 * sin(i + t * 13))
      nodes.push([
        sin(w) * r * ring,
        crown + cos(arc) * (0.089 + 0.014 * q) - t * t * 0.016 * (1 - fringe),
        hz + cos(w) * depth * ring,
        (0.007 + 0.005 * q) * (1 - 0.36 * t) * (portrait ? 0.64 : 1),
      ])
    }
    const [x, y, z] = nodes.at(-1)
    if (front < 0.54) {
      for (let j = 1; j <= 6; j++) {
        const t = j / 6
        const curl = (0.004 + 0.008 * q) * sin(t * 9 + i)
        const len = length * (1 - clamp((front - 0.05) * 1.6))
        nodes.push([
          tied ? x * (1 - 0.86 * t) + curl : x * (1 - 0.14 * t) + curl,
          y - t * (tied ? 0.056 : len),
          z - t * (tied ? z + 0.089 : 0.037) + curl,
          0.008 * (1 - t * t),
        ])
      }
    } else nodes.push([x + 0.004, y - 0.012 - q * 0.015, z + 0.003, 0])
    cord(nodes, hairColor, 3, 5)
    // A lighter strand catches the rim along the main lock.
    if (portrait) {
      for (let k = 0; k < 3; k++) {
        const w = 0.99 + noise(i + k) * 0.12
        cord(
          nodes.map(([x, y, z, r], j) => [
            x * w + sin(i + j + k) * 0.0015,
            y + 0.004 * k,
            (z - hz) * w + hz,
            r * 0.115,
          ]),
          hairColor.clone().multiplyScalar(0.67 + 0.97 * noise(i + 2 * k)),
          3,
          4,
        )
      }
    }
  }
  // Taper individual strands onto the forehead and temples.
  for (let i = 0; i < (portrait ? 104 : 32); i++) {
    const s = i % 2 ? 1 : -1
    const a = 0.04 + noise(i + 310) * 1.25
    const u = s * sin(a)
    const v = cos(a)
    const fringe = style === 0 || style === 2
    const sweep = (0.019 + noise(i + 121) * 0.012) * (tied ? 0.35 : 1)
    const len = (0.023 + 0.026 * noise(i + 234)) * (fringe ? 1 : 0.69) + 0.027 * u * u
    const strand = []
    for (let j = 0; j <= 7; j++) {
      const t = j / 7
      const x = u * r * (0.78 + 0.24 * t) + sweep * (t - 0.46) + 0.003 * sin(t * 5 + i)
      const y = crown + 0.044 - len * t + 0.007 * noise(i + 410)
      const z = hz + v * depth * (0.9 + 0.13 * sin(t * 2.7)) + 0.006 * noise(i + 18)
      strand.push([x, y, z, (0.0014 + 0.0023 * noise(i + 445)) * (1 - t * t)])
    }
    cord(strand, hairTone.clone().multiplyScalar(0.82 + 0.96 * noise(i + 811)), 3, 4)
  }
  const beardStart = positions.length
  if (beard) {
    for (let i = 0; i < 100; i++) {
      const a = (i / 99 - 0.5) * 3
      const f = cos(a)
      const y = bridge - 0.031 - 0.053 * f + 0.01 * noise(i)
      const x = 0.081 * sin(a) * P.jaw,
        z = 0.051 + 0.102 * f - P.chin
      const len = 0.027 + 0.022 * beard * f + 0.027 * noise(i + 12)
      cord(
        [
          [x * 0.95, y, z - 0.009, 0.005],
          [x, y - 0.017, z, 0.009],
          [x * 0.87, y - 0.031, z + 0.007, 0.011],
          [x * 0.72, y - len, z - 0.002, 0],
        ],
        hairTone.clone().multiplyScalar(0.65 + 0.83 * noise(i)),
        3,
        5,
      )
    }
  }
  ranges.push(['beard', beardStart, positions.length])
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(bones, 4))
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(influence, 4))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return {
    geometry,
    jointsAt,
    deform: facialRig(geometry.attributes.position, ranges, ex, bridge, lipY, lidY, ez),
  }
}

function hideMaterial(firstPerson = false) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.78,
    metalness: 0.0,
    side: T.DoubleSide,
  })
  material.customProgramCacheKey = () => firstPerson ? 'hide-eye' : 'hide-body'
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 rest;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nrest=position;',
      )
    shader.fragmentShader =
      'varying vec3 rest;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
     #include <color_fragment>
     ${firstPerson ? 'if (rest.y > 1.36 && abs(rest.x)<.275) discard;' : ''}
     vec3 grain = fract(floor(rest*575.)*.1031);
     grain += dot(grain,grain.yzx+33.33);
     float n = fract((grain.x+grain.y)*grain.z)-.5;
     float cloth=1.-smoothstep(1.47,1.56,rest.y);
     vec3 tone=fract(floor(rest*119.)*.1031);
     tone += dot(tone,tone.yzx+23.31);
     float freckles=fract((tone.x+tone.y)*tone.z);
     float cheek=1.-smoothstep(.0,.045,length(vec2(abs(rest.x)-.048,rest.y-1.654)));
     vec3 leather=fract(floor(rest*vec3(73.,38.,83.))*.1031);
     leather+=dot(leather,leather.zxy+27.98);
     float nap=fract((leather.x+leather.y)*leather.z);
     float grainFade=1.-smoothstep(.002,.012,length(fwidth(rest)));
     float fiber=(.46*n+.36*(freckles-.5)+.22*(nap-.5))*grainFade;
     diffuseColor.rgb*=1.+fiber*(.36+cloth)-.15*smoothstep(.87,.99,freckles)*cheek;
     diffuseColor.rgb*=1.-.23*exp(-abs(rest.y-1.304)*28.)*cloth;
   `,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `#include <normal_fragment_begin>
     normal=normalize(normal+vec3(n,nap-.5,freckles-.5)*(.045+.106*cloth)*grainFade);
   `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
     float rim = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.8);
     outgoingLight += vec3(.116,.069,.039)*rim*max(.0,normal.y+.24);
     outgoingLight += diffuseColor.rgb*vec3(.12,.061,.038)*(1.-cloth);
     #include <opaque_fragment>
   `,
        )
  }
  return material
}
export function actorModel(p, years, material = hideMaterial(), portrait = false) {
  const { geometry, jointsAt: j, deform } = sculpt(p, years, portrait)
  const mesh = new T.SkinnedMesh(geometry, material)
  const bones = parents.map(() => new T.Bone())
  const rotations = bones.map(() => new T.Quaternion())
  const axes = bones.map((_, i) => j[i + 1].clone().sub(j[i]).normalize())
  parents.forEach((parent, i) => {
    const bone = bones[i]
    bone.position.copy(j[i])
    if (parent >= 0) bone.position.sub(j[parent])
    ;(parent < 0 ? mesh : bones[parent]).add(bone)
  })
  mesh.bind(new T.Skeleton(bones))
  mesh.normalizeSkinWeights()
  mesh.frustumCulled = false
  mesh.castShadow = mesh.receiveShadow = true
  const dir = vec(),
    hand = vec(),
    otherHand = vec()
  function aim(i, x, y, z) {
    rotations[i].setFromUnitVectors(axes[i], dir.set(x, y, z).normalize())
    bones[i].quaternion.copy(rotations[parents[i]]).invert().multiply(rotations[i])
  }
  function express(p, seconds, g) {
    const f = expression(p, seconds, g)
    deform(f)
    bones[1].rotation.x = 0.012 * f.breath
    bones[2].rotation.set(f.nod * 0.36, f.turn * 0.35, 0)
    bones[3].rotation.set(f.nod * 0.64, f.turn * 0.65, f.roll)
    return f
  }
  // Resolve a two-link chain in model coordinates. A pole in front of the
  // knee or behind the elbow keeps the joint on the same side of the limb.
  const lengths = axes.map((_, i) => j[i].distanceTo(j[i + 1]))
  const grip = vec(),
    target = vec(),
    pole = vec(),
    hinge = vec(),
    joint = vec(),
    shoulder = vec()
  const offset = j.map((v, i) => (parents[i] >= 0 ? v.clone().sub(j[parents[i]]) : v.clone()))
  function solve(i, a, b, px, py, pz) {
    const delta = target.sub(joint)
    const length = clamp(delta.length(), Math.abs(a - b) + 0.001, a + b - 0.0007)
    delta.normalize()
    pole.set(px, py, pz).addScaledVector(delta, -pole.dot(delta)).normalize()
    const along = (length * length + a * a - b * b) / (2 * length)
    hinge
      .copy(delta)
      .multiplyScalar(along)
      .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)))
    delta.multiplyScalar(length).sub(hinge)
    aim(i, hinge.x, hinge.y, hinge.z)
    aim(i + 1, delta.x, delta.y, delta.z)
  }
  function animate(p, seconds, step, g, armed, ground, width = 1) {
    const face = express(p, seconds, g)
    const { bend, right, left, walk, pass, rest, tired, task, run } = g
    const strain = task === 'hunt' ? (p.frame?.thrust ?? g.strain) : g.strain
    const carry = p.load || p.errand?.wood || p.frame?.drop
    const spear = armed && (task === 'fish' || task === 'hunt')
    const working = ['wood', 'butcher', 'forage'].includes(task)
    const twist = spear ? 0.28 - 0.48 * strain : working ? 0.22 * (g.swing - 0.5) : 0
    const stride = gait(p, g, step, spear, carry, width, ground)
    const sway = stride.sway + 0.012 * sin(seconds * 1.13 + p.id) * (1 - walk) * (1 - rest)
    const lean = 0.23 * run + 0.066 * walk + 0.12 * tired + (carry ? 0.063 : 0)
    const bob = -bend - stride.drop + 0.003 * face.breath
    bones[0].position.set(sway, j[0].y + bob, j[0].z - 0.29 * bend + 0.08 * strain)
    bones[0].rotation.set(0, -stride.twist + 0.27 * twist, stride.roll)
    rotations[0].copy(bones[0].quaternion)
    // Both feet share a pelvis. Lower it enough to reach the lower bank
    // before solving either leg, keeping a little flex in each knee.
    for (const leg of [4, 11]) {
      const foot = leg === 4 ? stride.right : stride.left
      foot.y += j[leg + 2].y * cos(foot.pitch)
      joint.copy(offset[leg]).applyQuaternion(rotations[0]).add(bones[0].position)
      const reach = lengths[leg] + lengths[leg + 1] - .003
      const vertical = Math.sqrt(Math.max(0, reach ** 2 - (foot.x - joint.x) ** 2 - (foot.z - joint.z) ** 2))
      bones[0].position.y -= Math.max(0, joint.y - foot.y - vertical)
    }
    bones[1].rotation.set(
      bend * 1.74 + lean + face.breath * 0.016,
      2.12 * stride.twist + twist,
      -1.67 * stride.roll - 0.025 * strain,
    )
    rotations[1].copy(rotations[0]).multiply(bones[1].quaternion)
    bones[2].rotation.x += -bend * 0.43 - lean * 0.44
    bones[3].rotation.x += -bend * 0.47 + (task === 'hunt' ? -0.16 : 0.14 * g.focus) - lean * 0.32
    bones[3].rotation.y -= twist * 1.1 + .99 * stride.twist
    bones[3].rotation.z += .63 * stride.roll
    shoulder.copy(offset[1]).applyQuaternion(rotations[0]).add(bones[0].position)
    for (const s of [1, -1]) {
      const leg = s === 1 ? 4 : 11,
        arm = leg + 3
      const lift = s === 1 ? right : left
      const foot = s === 1 ? stride.right : stride.left
      joint.copy(offset[leg]).applyQuaternion(rotations[0]).add(bones[0].position)
      target.set(foot.x, foot.y, foot.z)
      solve(leg, lengths[leg], lengths[leg + 1], s * (0.12 + 0.48 * bend), 0, 1)
      bones[leg + 2].quaternion.copy(rotations[leg + 1]).invert()
      bones[leg + 2].rotateY(foot.yaw)
      bones[leg + 2].rotateX(foot.pitch)
      joint.copy(offset[arm]).applyQuaternion(rotations[1]).add(shoulder)
      const held = s === 1 && armed
      const breath = g.breath ?? face.breath ?? 0
      const support = g.support ?? (1 - g.swing)
      const transfer = g.transfer ?? p.frame?.lower ?? 0
      const weight = g.weight ?? (carry ? 0.6 : 0)
      const armState = arms[s === 1 ? 0 : 1]
      const reaching = lift && g.handsFree && !g.walk
      const mode = spear ? task : carry ? 'carry' : working ? task : g.meal ? p.action :
        rest > 0.52 ? 'rest' : reaching ? 'reach' : held ? 'armed' : 'free'
      const elapsed = seconds - armState.time
      // Only ease across a change of intent. Never lag a thrust, carry over
      // another timeline's posture or advance a gesture while paused.
      if (g.reset || armState.owner !== p || elapsed < 0 || elapsed > 0.24 ||
          g.hour < armState.hour || g.hour > armState.hour + 1) {
        armState.start = -Infinity
      } else if (mode !== armState.mode) {
        armState.start = seconds
        armState.from.copy(armState.end)
        Object.assign(armState.previous, armState.current)
      }
      armState.owner = p
      armState.hour = g.hour
      armState.time = seconds
      armState.mode = mode
      const blend = clamp((seconds - armState.start) / 0.23)
      const ease = blend * blend * (3 - 2 * blend)

      // The collarbone rises before a reach and follows a loaded arm down.
      const swing = s * (0.93 * step - 0.16 * pass) * (1 - 0.31 * tired)
      const shrug = armState.ease('shrug', ease, spear ? 0.021 * strain : carry ? -0.019 * weight :
        working ? 0.022 * (s === 1 ? g.swing : support) : 0.008 * swing)
      const push = armState.ease('push', ease, spear ? (s < 0 ? 0.052 : 0.028 * strain) :
        carry ? 0.033 + 0.025 * transfer : working ? 0.036 : -0.024 * swing)
      const base = bones[arm].position.copy(offset[arm])
      base.y += shrug + 0.003 * breath
      base.z += push
      joint.copy(base).applyQuaternion(rotations[1]).add(shoulder)
      let flex = 0.14 + 0.09 * walk, roll = -s * 0.08
      let close = 0.1 + 0.18 * run
      let out = 0.42, down = -0.76
      if (spear) {
        // The guiding palm slides along the exact shaft through the strike.
        const fish = task === 'fish'
        const shot=p.frame?.throwing
        if(shot){
          if(s===1)target.set(.26/width,shot.y,shot.z/width)
          else target.set(-.31,1.18+.16*shot.draw-.26*shot.extend,.27+.21*shot.draw-.61*shot.extend)
        }else if (s === 1) {
          if (fish) {
            const hand=riverGrip(strain,p.frame?.cast?.lift)
            target.set(hand.x/width,hand.y,hand.z/width)
          } else target.set(
            .115 + .016 * (1 - strain), joint.y - .117 + .008 * breath,
            shoulder.z + .156 + .281 * strain - .082 * run * step,
          )
        } else {
          const guide = 0.238 - 0.119 * strain
          target.copy(grip)
          target.y += guide * cos(g.spear)
          target.z += (guide * sin(g.spear)) / width
        }
        out = s === 1 ? 0.92 : 0.53
        down = s === 1 ? -0.48 - 0.21 * strain : -1.08
        flex = 0.24 - 0.12 * strain
        roll = -s * (0.26 + 0.17 * strain)
        close = 0.86 + 0.13 * strain
      } else if (p.fieldTrip?.role==='pull'){
        target.set(s*.23,.85,-.16)
        close=.95
        down=-1
      } else if (carry) {
        const cargo = p.cargo || p.frame?.drop?.cargo || 'wood'
        const span = cargo === 'wood' ? 0.254 : cargo === 'water' ? 0.185 : 0.207
        const lag = (0.009 * pass - 0.006 * step) * weight
        target.set(s * span / width,
          shoulder.y - 0.089 - 0.061 * weight - 0.185 * transfer + lag + 0.004 * breath,
          shoulder.z + (0.408 + 0.038 * transfer - 0.011 * weight) / width)
        out = 0.72 + 0.28 * weight
        down = -1.24
        flex = 0.34 + 0.07 * weight
        roll = s * 0.56
        close = 0.48 + 0.18 * weight
      } else if (working) {
        const gather = task === 'forage'
        const raise = s === 1 ? g.swing : support
        const arc = 4 * raise * (1 - raise)
        if (gather) {
          target.set(s * (0.205 - 0.092 * raise) - 0.084 * raise,
            Math.max(0.223, joint.y - 0.54) + 0.126 * raise, joint.z + 0.349 - 0.129 * raise)
        } else if (s === 1) {
          target.set(0.079 + 0.117 * raise, 0.357 + 0.476 * raise,
            0.639 - 0.198 * raise + 0.047 * arc)
        } else {
          target.set(-0.227 - 0.035 * raise, 0.284 + 0.059 * raise, 0.664 - 0.026 * raise)
        }
        out = 0.54 + 0.31 * raise
        flex = 0.12 + 0.21 * arc
        roll = -s * (0.36 - 0.17 * raise)
        close = gather ? 0.3 + 0.38 * raise : s === 1 ? 0.88 : 0.4
      } else if (g.meal && s === 1) {
        const sip = g.swing * g.swing * (3 - 2 * g.swing)
        const drink = p.action === 'drink'
        target.set(0.173 - 0.152 * sip, joint.y - 0.309 + (drink ? 0.32 : 0.397) * sip,
          joint.z + 0.386 - 0.157 * sip + 0.046 * sin(PI * sip))
        flex = 0.20 + 0.16 * sip
        roll = -0.25 + 0.76 * sip
        out = 0.43 + 0.42 * sip
        close = drink ? 0.81 : 0.51
      } else if (mode === 'rest') {
        target.set(s * 0.111, 1.083 + (s === 1 ? 0.096 : 0), 0.237)
      } else if (reaching) {
        target.set(s * (0.162 - 0.045 * support), joint.y - 0.54 + 0.33 * lift,
          joint.z + 0.32 + 0.085 * lift + 0.033 * support)
        flex = 0.31
        close = 0.5
      } else {
        const trailing = s * pass * 0.047
        const idle = (1 - walk) * sin(1.47 * seconds + p.id + s)
        target.set(
          s * (0.279 + 0.02 * pass + 0.013 * idle + 0.045 * run * swing),
          joint.y - (held ? 0.333 : 0.598) + 0.095 * swing * swing +
            run * (held ? 0.104 : 0.269 - 0.186 * swing) - trailing * 0.28,
          joint.z + (held ? 0.371 : 0.054) - (held ? 0.077 : 0.263) * swing +
            run * (held ? -0.093 - 0.1 * swing : 0.121 - 0.157 * swing) +
            0.018 * idle + trailing,
        )
        if (held) close = 0.89
        flex += 0.083 * pass * s
        roll -= s * (0.16 * swing + 0.071 * idle)
      }
      if (ease < 1) target.lerp(armState.from, 1 - ease)
      close = armState.ease('close', ease, close)
      out = armState.ease('out', ease, out)
      down = armState.ease('down', ease, down)
      roll = armState.ease('roll', ease, roll)
      flex = armState.ease('flex', ease, flex)

      // Solve elbow to palm with a bent wrist. Resolve the two sides of the
      // forearm/hand triangle around that chord so wrist flexion never moves
      // the contact point or stretches a bone.
      const fore = lengths[arm + 1], palm = lengths[arm + 2]
      const chord = Math.sqrt(fore*fore + palm*palm + 2*fore*palm*cos(flex))
      // Decelerate free reaches before elbow lock. Keep both grips exact.
      if (!carry && !spear) {
        const reach = lengths[arm] + chord
        const d = target.distanceTo(joint)
        const soft = 0.044
        if (d > reach - soft) {
          const limit = reach - soft * exp((reach - soft - d) / soft)
          target.lerp(joint, 1 - limit / d)
        }
      }
      solve(arm, lengths[arm], chord, s * out, down, -1)
      armState.end.copy(joint).add(hinge).add(target)
      if (spear && s === 1) grip.copy(armState.end)
      target.normalize()
      pole.set(-s,carry ? 0.63 : 0.11,0.12)
      pole.addScaledVector(target,-pole.dot(target)).normalize()
      const a = palm*sin(flex)/chord, b = fore*sin(flex)/chord
      const f = (fore + palm*cos(flex))/chord, h = (palm + fore*cos(flex))/chord
      aim(arm+1, f*target.x - a*pole.x, f*target.y - a*pole.y, f*target.z - a*pole.z)
      aim(arm+2, h*target.x + b*pole.x, h*target.y + b*pole.y, h*target.z + b*pole.z)
      bones[arm+2].rotateOnAxis(axes[arm+2],roll)
      bones[arm+3].rotation.set(-0.28 - 0.94 * close, 0, -s * 0.59 * close)
      bones[arm+3].scale.setScalar(1 - 0.18 * close)
    }

    mesh.updateMatrixWorld(true)
    if (p.action === 'invent' || spear || carry) {
      otherHand.setFromMatrixPosition(bones[17].matrixWorld)
      mesh.worldToLocal(otherHand)
    }
    hand.setFromMatrixPosition(bones[10].matrixWorld)
    return mesh.worldToLocal(hand)
  }
  const arms = [1, -1].map(() => ({
    from: vec(), end: vec(), start: -Infinity,
    current: {}, previous: {},
    ease(channel, t, value) {
      const was = this.previous[channel]
      const v = t < 1 ? was + t * (value - was) : value
      this.current[channel] = v
      return v
    },
  }))
  return {
    mesh,
    otherHand,
    express,
    animate,
    dispose() {
      mesh.removeFromParent()
      mesh.skeleton.dispose()
      geometry.dispose()
    },
  }
}

// Leaf-shaped knapped point with alternating flake scars and a central ridge.
export function flintPoint() {
  const pos=[], rings = [[-.5,.17],[-.39,.38],[-.24,.49],[-.09,.46],[.08,.38],[.22,.27],[.37,.14],[.5,.003]]
  const vertex=(row,side)=>{
    const [y,r]=rings[row], a=side*TAU/8
    return [sin(a)*r*(1+.07*sin(8*row+side)), y+.022*sin(side*3+row*2), cos(a)*r*(side%2?.25:.52)]
  }
  for(let i=1;i<rings.length;i++)for(let j=0;j<8;j++){
    const a=vertex(i-1,j), b=vertex(i-1,(j+1)%8), c=vertex(i,j), d=vertex(i,(j+1)%8)
    pos.push(...a,...b,...c,...b,...d,...c)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.computeVertexNormals()
  return geometry
}

export function portraits(scene, { shaft, round, point, flint = point }, height) {
  const material = hideMaterial(), eyes = hideMaterial(true),
    cache = new Map()
  let seen = 0
  function begin() {
    seen = 0
    for (const { mesh } of cache.values()) mesh.visible = false
  }
  function render(part, p, w, years, metrics, step, seconds, x, y, z, facing, resting) {
    if (seen >= 22) return false
    seen++
    const look = appearance(p, years)
    let model = cache.get(p.id)
    if (model?.look !== look || model.years !== years) {
      model?.dispose()
      model = actorModel(p, years, material)
      model.look = look
      model.years = years
      scene.add(model.mesh)
    }
    cache.delete(p.id)
    cache.set(p.id, model)
    if (cache.size > 32) {
      const key = cache.keys().next().value
      cache.get(key).dispose()
      cache.delete(key)
    }
    const { mesh } = model
    const k = metrics.scale,
      b = metrics.width
    mesh.visible = true
    mesh.material = p.firstPerson ? eyes : material
    mesh.position.set(x, y, z)
    const rest = p.frame?.sleep ?? (resting ? 1 : 0)
    const lie = (-rest * PI) / 2
    mesh.rotation.set(lie, facing, 0, 'YXZ')
    if (rest > 0) {
      mesh.position.x -= 0.85 * k * sin(facing) * sin(lie)
      mesh.position.z -= 0.85 * k * cos(facing) * sin(lie)
      mesh.position.y += 0.286 * k * rest
    }
    mesh.scale.set(k * b, k, k * b)
    const g = pose(p, w.time, seconds, step, resting)
    const armed = years >= 12 && p.skills.spear > 0.08 && !p.load && !resting && !g.handsFree
    const c = cos(facing) * k * b,
      s = sin(facing) * k * b
    const ground = (u, f) =>
      clamp((height(x + c * u + s * f, z + c * f - s * u) - y + (p.frame?.clearance || 0)) / k, -0.12, 0.18)
    const hand = model.animate(p, seconds, step, g, armed, ground, b)
    const u = hand.x * b,
      h = hand.y,
      f = hand.z * b
    if (!resting && !p.load && g.handsFree && p.action === 'invent') {
      const l = model.otherHand
      craft(part, { shaft, round, point }, p, seconds, [l.x * b, l.y, l.z * b], [u, h, f])
    }
    if (armed && !p.frame?.throwing?.released && !p.retrieve) {
      const tilt = g.spear || (['hunt', 'fish', 'attack'].includes(p.action) ? 0.91 : 0.14)
      const weapon = (m, l, r, size, color) =>
        part(m, u, h + l * cos(tilt), f + l * sin(tilt), r, size, r, color, tilt)
      weapon(shaft, 0.126, 0.031, 2.1, 0x865535)
      weapon(shaft, 1.107, 0.046, 0.142, 0x33211b)
      weapon(flint, 1.252, 0.084, 0.236, 0x7d817c)
      for (let i = 0; i < 8; i++) weapon(shaft, 1.05 + .015*i, .049+.002*sin(i), .012, i%3 ? 0xb39767 : 0x805b36)
    }
    if (g.task === 'butcher' || g.task === 'wood')
      part(point, u, h - 0.074, f + 0.046, 0.098, 0.208, 0.052, 0xaaa79a, PI - 0.52)
    if (g.task === 'wood') part(shaft, 0, 0.139, 0.735, 0.206, 1.56, 0.216, 0x52311c, 0, 1.5)
    if (!resting && (p.load || p.frame?.drop || p.errand?.wood)) {
      const cargo = p.cargo || p.frame?.drop?.cargo || 'wood'
      const count = Math.abs(p.load || p.frame?.drop?.load || p.errand?.wood)
      const single = cargo === 'wood' && count === 1
      const rise = cargo === 'fish' ? 0.10 : cargo === 'meat' ? 0.127 :
        cargo === 'wood' ? (single ? 0.053 : 0.145) : 0.191
      const side = (u + model.otherHand.x * b) * 0.5
      bundle(
        (m,x,...args) => part(m, x + side, ...args),
        { shaft, round, point }, cargo,
        (h + model.otherHand.y) * 0.5 + rise,
        (f + model.otherHand.z * b) * 0.5 + (single ? -0.125 : 0.015),
        count,
      )
    }
    if (g.task === 'forage' && !g.walk) {
      part(round, -0.41, 0.148, 0.36, 0.38, 0.26, 0.38, 0x71452a)
      part(shaft, -0.41, 0.242, 0.36, 0.368, 0.037, 0.368, 0xcc965c)
      for (let j = 0; j < 5; j++)
        part(
          round,
          -0.41 + 0.101 * sin(j * 2.4),
          0.258,
          0.36 + 0.108 * cos(j * 2.4),
          0.124,
          0.126,
          0.118,
          j % 2 ? 0xa82b1d : 0xc47a2c,
        )
      if (g.right > 0.59) part(round, u, h + 0.023, f, 0.103, 0.119, 0.101, 0xd64623)
    }
    if (!p.load && !resting && ['eat', 'drink', 'fetch'].includes(p.action) && !g.walk) {
      if (p.action === 'eat') part(round, u, h + 0.045, f, 0.139, 0.161, 0.148, 0xe29d49)
      else {
        part(round, u, h + 0.043, f, 0.217, 0.19, 0.199, 0x89502d)
        part(shaft, u, h + 0.13, f, 0.151, 0.02, 0.154, 0x80bcca)
      }
    }
    return true
  }
  return {
    begin,
    render,
    dispose() {
      for (const model of cache.values()) model.dispose()
      cache.clear()
      eyes.dispose()
      material.dispose()
    },
  }
}
