import { riverGrip } from './spearfishing.js'
import { bundle, craft } from './props.js'
import { pose } from './motion.js'
import { gait } from './gait.js'
import * as T from 'three'
import { appearance } from './appearance.js'
const { cos, sin, PI } = Math

// Sculpt a smooth indexed surface from stacked oval sections. Each section can have
// its own center, rake and uneven edge, e.g. the hem of a hide.
function surface(rings, n = 16) {
  const positions = []
  const indices = []
  const point = ([y, width, depth, z = 0, slope = 0, rough = 0, pleat = 0], i) => {
    const a = (i * 2 * PI) / n
    return [
      width * sin(a),
      y + slope * sin(a) + rough * cos(a * 3),
      z + depth * cos(a) + pleat * (i === 1 || i === n - 1 ? 1 : 0),
    ]
  }
  for (let r = 0; r < rings.length; r++) {
    for (let i = 0; i < n; i++) {
      positions.push(...point(rings[r], i))
    }
    if (r > 0) {
      const prev = (r - 1) * n
      const curr = r * n
      for (let i = 0; i < n; i++) {
        const next = (i + 1) % n
        indices.push(prev + i, prev + next, curr + i, curr + i, prev + next, curr + next)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
export function figures(mesh, { round, point }) {
  const head = mesh(
    surface(
      [
        [-0.235, 0, 0, 0.06],
        [-0.197, 0.13, 0.15, 0.046],
        [-0.078, 0.202, 0.209, 0.017],
        [0.075, 0.218, 0.221],
        [0.166, 0.2, 0.208, -0.008],
        [0.235, 0.12, 0.14],
        [0.25, 0, 0],
      ],
      18,
    ),
    700,
  )
  const tunic = mesh(
    surface([
      [-0.02, 0, 0],
      [0, 0.284, 0.227, 0, -0.055, 0.026],
      [0.21, 0.222, 0.17],
      [0.36, 0.239, 0.181],
      [0.55, 0.314, 0.204],
      [0.621, 0.273, 0.173],
      [0.675, 0.113, 0.11],
      [0.68, 0, 0],
    ]),
    700,
  )
  // A continuous hide garment, fitted across the torso and flared below
  // the belt. The same sections remain joined when the figure leans.
  const fitted = mesh(
    surface(
      [
        [-0.17, 0, 0],
        [-0.145, 0.355, 0.265, 0, 0.048, 0.025],
        [0.081, 0.281, 0.209, 0, 0.018],
        [0.18, 0.216, 0.179],
        [0.264, 0.183, 0.148],
        [0.328, 0.197, 0.16],
        [0.375, 0.226, 0.193, 0.024, 0, 0, 0.051],
        [0.43, 0.249, 0.229, 0.052, 0, 0, 0.075],
        [0.49, 0.253, 0.21, 0.045, 0, 0, 0.042],
        [0.568, 0.261, 0.166, 0.01],
        [0.616, 0.24, 0.141],
        [0.662, 0.113, 0.1],
        [0.674, 0, 0],
      ],
      16,
    ),
    700,
  )
  const mantle = mesh(
    surface([
      [-0.032, 0, 0],
      [0, 0.373, 0.241, -0.012, 0.045, 0.026],
      [0.082, 0.36, 0.226, -0.01, 0.018],
      [0.165, 0.18, 0.151],
      [0.175, 0, 0],
    ]),
    700,
  )
  const limb = mesh(
    surface(
      [
        [-0.5, 0, 0],
        [-0.46, 0.36, 0.33],
        [-0.14, 0.47, 0.45],
        [0.23, 0.49, 0.5],
        [0.45, 0.42, 0.42],
        [0.5, 0, 0],
      ],
      12,
    ),
    11000,
  )
  const hide = mesh(
    surface(
      [
        [-0.5, 0, 0],
        [-0.49, 0.495, 0.493, 0, 0.028, 0.024],
        [0.35, 0.485, 0.5],
        [0.5, 0.4, 0.39],
        [0.5, 0, 0],
      ],
      12,
    ),
    7500,
  )
  const shaft = mesh(new T.CylinderGeometry(0.43, 0.5, 1, 10), 5000)
  const lock = mesh(
    surface(
      [
        [-0.5, 0, 0],
        [-0.16, 0.41, 0.42],
        [0.16, 0.5, 0.5],
        [0.42, 0.34, 0.33],
        [0.5, 0, 0],
      ],
      10,
    ),
    6700,
  )
  const leather = 0x5b3524,
    cord = 0x3c241c,
    bone = 0xf5dfb3
  return function draw(part, p, w, years, metrics, detail, step, gesture, resting) {
    const {
      skin,
      woman,
      hair,
      style,
      beard,
      fur,
      tunic: cloth,
      accent,
      wrap,
      mark,
      jaw,
      eyes,
    } = appearance(p, years)
    const { width: b, head: q, hips, shoulders, waist, arm } = metrics,
      band = w.tribes[p.tribe].color
    const motion = pose(p, w.time, gesture, step, resting)
    const { bend, left, right, spear, handsFree, task, run, pass } = motion
    const offering = !p.load && p.errand?.wood
    const armed = !offering && years >= 12 && p.skills.spear > 0.08 && !p.load && !resting && !handsFree
    const carry = offering || p.load || p.frame?.drop
    const thrusting = armed && (task === 'fish' || task === 'hunt')
    const cycle = gait(p, motion, step, thrusting, carry)
    const bob = -bend - cycle.drop + .005 * motion.breath
    const top = 1.28 + bob
    const forward = bend * .94 + run * .17 + motion.walk * .035 + motion.tired * .061
    const rich = detail === 2
    // Local joint coordinates. Keep the two ends of each segment anchored at its joints.
    function segment(m, x, y, z, Y, Z, width, col) {
      const angle = Math.atan2(Z - z, Y - y)
      part(
        m,
        x,
        (y + Y) / 2,
        (z + Z) / 2,
        width,
        Math.hypot(Y - y, Z - z) + 0.045,
        width,
        col,
        angle,
      )
    }
    // A planar two-link chain is sufficient at this distance. Keep the
    // support phase and heel roll of the nearby skinned rig through a zoom.
    for (const j of [-1, 1]) {
      const foot = j > 0 ? cycle.right : cycle.left
      const x = foot.x * hips
      const ay = .111 * cos(foot.pitch) + foot.y, az = foot.z
      const dy = .75 + bob - ay, dz = az + bend * .18
      const length = Math.max(.02, Math.hypot(dy,dz))
      const flex = Math.sqrt(Math.max(.001, .331**2 - .25 * length**2)) / length
      const ky = ay + .5 * dy + flex * dz, kz = az - .5 * dz + flex * dy
      segment(limb, x, ky, kz, .75 + bob, -.18 * bend, .213, skin)
      segment(limb, x, ay, az, ky + .025, kz, .161, skin)
      part(hide, x, ay + .055, az, .181, .18, .193, leather)
      part(limb, x, ay - .042 - .06*sin(foot.pitch), az + .06*cos(foot.pitch),
        .195, .34, .159, cord, PI / 2 + foot.pitch)
      if (rich) part(shaft, x, ay + .114, az, .191, .041, .201, accent)
    }
    const coatWidth = woman ? b : shoulders
    part(
      woman ? fitted : tunic,
      0,
      0.647 + bob,
      forward * 0.44,
      coatWidth,
      1,
      b,
      cloth,
      bend * 1.5 + run * 0.25,
    )
    part(hide, 0, 0.871 + bob, forward * 0.63, 0.51 * waist, woman ? 0.087 : 0.115, 0.4 * b, cord)
    part(shaft, 0, 0.874 + bob, forward * 0.63, 0.557 * waist, 0.048, 0.447 * b, band)
    if (rich) {
      part(
        hide,
        -0.206 * b,
        0.808 + bob,
        0.118 + forward * 0.6,
        0.191,
        0.198,
        0.155,
        leather,
        0,
        -0.21,
      )
      part(round, -0.201 * b, 0.855 + bob, 0.185 + forward * 0.6, 0.05, 0.052, 0.04, bone)
      if (woman) {
        // Front ties and a pin over the shoulder.
        part(round, -0.183 * b, top - 0.041, forward + 0.153 * b, 0.082, 0.085, 0.081, bone)
        for (const j of [-1, 1])
          part(
            shaft,
            0.055 * j,
            top - 0.515,
            forward * 0.52 + 0.224 * b,
            0.037,
            0.23,
            0.033,
            accent,
            -0.14,
            j * 0.217,
          )
      } else
        part(shaft, 0, top - 0.172, forward + 0.189 * b, 0.057, 0.534, 0.029, leather, 0, -0.85)
    }
    if (rich) {
      // Stitching and a knotted cord along the belt, anchored to the waist.
      for (let i = 0; i < 13; i++) {
        const a = i * 0.43 + 0.16
        part(
          shaft,
          0.281 * waist * sin(a),
          0.875 + bob,
          0.226 * b * cos(a) + forward * 0.63,
          0.014,
          0.049,
          0.016,
          leather,
          0.21,
          0.23,
        )
      }
      for (let j = 0; j < 2; j++)
        part(
          shaft,
          0.111 * waist + 0.052 * j,
          0.784 + bob,
          0.219 * b + forward * 0.47,
          0.029,
          0.184 - 0.05 * j,
          0.028,
          cord,
          -0.22,
          0.19 * j,
        )
      for (let i = 0; i < 5; i++) {
        const a = i * 1.47 + 0.4
        part(
          lock,
          0.28 * coatWidth * sin(a),
          top - 0.121,
          forward + 0.176 * b * cos(a),
          0.047,
          0.18 + 0.037 * cos(i * 3),
          0.06,
          wrap ? fur : cloth,
          0.16,
          0.12 * sin(a),
        )
      }
    }
    part(limb, 0, top + 0.035, forward, 0.231 * arm, 0.244, 0.22 * arm, skin)
    if (wrap !== 0)
      part(
        mantle,
        0,
        top - (woman ? 0.041 : wrap === 1 ? 0.061 : 0.107),
        forward,
        shoulders,
        woman ? 0.61 : wrap === 1 ? 0.8 : 1,
        b,
        fur,
      )
    if (rich) {
      for (let j = -3; j <= 3; j++) {
        const a = j * 0.34
        if (wrap >= 2)
          part(
            lock,
            0.306 * shoulders * sin(a),
            top - (woman ? 0.009 : 0.078) + 0.036 * sin(a),
            forward + 0.17 * b * cos(a),
            0.141,
            (woman ? 0.105 : 0.186) + (j % 2) * 0.034,
            0.137,
            fur,
            0.15,
            -0.25 * sin(a),
          )
        part(
          round,
          0.166 * b * sin(a),
          top - 0.017 + 0.074 * (1 - cos(a)),
          forward + 0.056 + 0.2 * b * cos(a),
          0.046,
          0.058,
          0.044,
          j % 2 ? bone : accent,
        )
      }
      part(
        point,
        0,
        top - 0.085,
        forward + (woman ? 0.267 : 0.243) * b,
        0.069,
        0.159,
        0.059,
        bone,
        PI,
      )
    }
    // An age-dependent head ratio gives young children a different silhouette.
    const cy = top + 0.251 * q + 0.03
    const nod = resting ? 0 : 0.065 * sin(gesture * 1.76 + p.id) + bend * 0.68
    const headCos = cos(nod),
      headSin = sin(nod)
    function face(m, x, y, z, width, height, depth, color, tilt = 0, roll = 0) {
      part(
        m,
        x * q * jaw,
        cy + (y * headCos - z * headSin) * q,
        forward + (z * headCos + y * headSin) * q,
        width * q * jaw,
        height * q,
        depth * q,
        color,
        tilt + nod,
        roll,
      )
    }
    face(head, 0, 0, 0, 1, 1, 1, skin)
    face(hide, 0, 0.166, -0.036, 0.49, 0.213, 0.503, hair, -0.25)
    face(round, 0, 0.252, -0.046, 0.467, 0.177, 0.48, hair)
    if (style === 1 || style === 2 || style === 5)
      face(lock, 0, -0.079, -0.176, 0.497, style === 2 ? 0.788 : 0.556, 0.266, hair, 0.19)
    if (style === 4 || style === 5) face(round, 0, 0.309, -0.13, 0.263, 0.258, 0.248, hair)
    if (style === 3) {
      face(shaft, 0, 0.063, -0.255, 0.119, 0.1, 0.132, band, 1.3)
      face(lock, 0, -0.082, -0.322, 0.18, 0.43, 0.182, hair, 0.31)
    }
    if (style === 0 || style === 4) face(shaft, 0, 0.13, -0.014, 0.585, 0.061, 0.55, band, -0.21)
    if (beard) face(lock, 0, -0.184, 0.093, 0.37, 0.226 + 0.064 * beard, 0.294, hair, -0.265)
    if (rich) {
      face(point, 0, -0.027, 0.234, 0.09, 0.13, 0.112, skin, 0.04)
      face(limb, 0, -0.112, 0.211, 0.024, 0.098, 0.025, 0x542a22, 0, PI / 2)
      for (const j of [-1, 1]) {
        face(round, j * 0.208, -0.024, -0.005, 0.091, 0.143, 0.082, skin)
        face(round, j * 0.223, -0.096, 0.027, 0.044, 0.069, 0.047, accent)
        const blink = !resting && (gesture + p.id * .47) % (3.4 + (p.id % 8) * .31) > .14
        face(round, j * eyes, 0.003, 0.198, 0.047, blink ? 0.067 : 0.013, 0.031, 0x1e1216)
        if (blink) face(round, j * eyes - 0.005, 0.017, 0.214, 0.014, 0.017, 0.013, 0xfffcf0)
        face(limb, j * eyes, 0.063, 0.194, woman ? 0.02 : 0.033, 0.106, 0.031, hair, 0, j * 1.38)
        if (mark === 1 || mark === 2)
          face(
            shaft,
            j * 0.112,
            -0.048,
            0.189,
            0.019,
            0.067,
            0.022,
            accent,
            0,
            j * (mark === 1 ? 1.31 : 0.56),
          )
        if (beard) face(lock, j * 0.064, -0.103, 0.218, 0.095, 0.137, 0.067, hair, 0.21, j * 1.22)
        if (style === 1 || style === 2 || style === 5)
          face(lock, j * 0.193, -0.043, 0.073, 0.098, 0.39, 0.148, hair, -0.18, 0.06 * j)
        if (style === 2 || style === 5) {
          for (let i = 0; i < 4; i++)
            face(
              lock,
              j * (0.223 + 0.009 * (i % 2)),
              -0.189 - i * 0.076,
              0.091 + i * 0.017,
              0.098,
              0.158,
              0.095,
              hair,
              -0.22,
            )
          face(shaft, j * 0.229, -0.387, 0.139, 0.104, 0.046, 0.1, band)
        }
      }
      if (style === 0 || style === 4) face(round, 0, 0.173, 0.255, 0.077, 0.088, 0.052, bone)
      else
        for (let j = -2; j <= 2; j++)
          face(
            lock,
            j * 0.082,
            0.182 + 0.016 * cos(j * 2.7),
            0.184 - 0.021 * j * j,
            0.166,
            0.231,
            0.143,
            hair,
            -0.21,
            0.23 + j * 0.122,
          )
    }
    const hands = rich && p.action === 'invent' && handsFree ? [] : null
    for (const j of [-1, 1]) {
      const x = thrusting && task==='fish' ? riverGrip(motion.strain,p.frame?.cast?.lift).x :
        j * (woman ? .341 : .318) * shoulders
      const holds = armed && j === 1 && !p.frame?.throwing?.released && !p.retrieve
      const lift = j === 1 ? right : left
      const swing = j * (.93 * step - .16 * pass) * (1 - .31 * motion.tired)
      const sy = top - .015 + j * cycle.roll * .25
      const sz = forward - j * cycle.twist * .29
      let hy, hz
      if (carry) {
        hy = top - .23 - .28 * motion.transfer + .013 * pass
        hz = forward + .47
      } else if (thrusting && p.frame?.throwing) {
        const shot=p.frame.throwing
        hy=j>0?shot.y:1.18+.16*shot.draw-.26*shot.extend
        hz=j>0?shot.z:.27+.21*shot.draw-.61*shot.extend
      } else if (thrusting) {
        const guide = j < 0 ? .238 - .119 * motion.strain : 0
        const grip=task==='fish' && riverGrip(motion.strain,p.frame?.cast?.lift)
        hy = (grip ? grip.y : top-.117) + guide * cos(spear)
        hz = (grip ? grip.z : forward+.19+.24*motion.strain) + guide * sin(spear)
      } else if (lift) {
        hy = top - .54 * cos(lift)
        hz = forward + .093 + .49 * sin(lift)
      } else {
        const idle = (1 - motion.walk) * sin(1.47 * gesture + p.id + j)
        hy = sy - (holds ? .30 : .553) + .086 * swing*swing + run * (holds ? .10 : .24 - .16 * swing)
        hz = sz + (holds ? .32 - .07 * swing : .056 - .255 * swing + run * (.12 - .13 * swing)) + .019 * idle
      }
      const dy = sy - hy, dz = hz - sz
      const reach = Math.max(.02, Math.hypot(dy,dz))
      const flex = Math.sqrt(Math.max(.001, .302**2 - reach**2 * .25)) / reach
      const elbow = sy - .5 * dy - flex * dz, ez = sz + .5 * dz - flex * dy
      if (hands) hands.push([x,hy,hz])
      segment(limb, x, sy, sz, elbow, ez, .176 * arm, skin)
      segment(limb, x, elbow, ez, hy, hz, 0.137 * arm, skin)
      part(round, x, hy, hz, 0.147, 0.175, 0.145, skin)
      if (rich) {
        part(
          limb,
          x,
          top - 0.076,
          forward + 0.037,
          0.208 * arm,
          0.214 * arm,
          0.205 * arm,
          wrap ? fur : cloth,
        )
        const yy = hy + 0.24 * (elbow - hy),
          zz = hz + 0.24 * (ez - hz)
        part(
          shaft,
          x,
          yy,
          zz,
          0.143,
          0.074,
          0.143,
          j === 1 ? leather : band,
          Math.atan2(ez - hz, elbow - hy),
        )
      }
      if (holds) {
        const tilt = spear || (['hunt', 'fish', 'attack'].includes(p.action) ? 0.91 : 0.14)
        const weapon = (m, h, w, l, d, col) =>
          part(m, x, hy + h * cos(tilt), hz + h * sin(tilt), w, l, d, col, tilt)
        weapon(shaft, 0.126, 0.048, 2.1, 0.048, leather)
        weapon(shaft, 1.107, 0.071, 0.142, 0.066, cord)
        weapon(point, 1.29, 0.135, 0.311, 0.09, 0xb8bdba)
        if (rich)
          for (let i = 0; i < 3; i++) weapon(shaft, 1.067 + 0.036 * i, 0.073, 0.016, 0.07, bone)
      }
      if (task === 'butcher' && j === 1)
        part(point, x, hy - 0.083, hz + 0.051, 0.113, 0.242, 0.062, 0xaaa79a, PI - 0.52)
      if (task === 'wood' && j === 1) {
        part(point, x, hy, hz + 0.08, 0.176, 0.269, 0.082, 0x918c84, -lift)
        part(shaft, 0, 0.139, 0.735, 0.206, 1.56, 0.216, leather, 0, 1.5)
        part(shaft, -0.276, 0.249, 0.735, 0.085, 0.497, 0.085, leather, 0, 0.8)
      }
    }
    if (!resting && hands)
      craft(part, { shaft, round, point }, p, gesture, hands[0], hands[1])
    if (!resting && carry) {
      bundle(
        part,
        { shaft, round, point },
        offering ? 'wood' : p.cargo || p.frame.drop.cargo,
        top - 0.24 - 0.28 * (p.frame?.lower || 0),
        forward + 0.49,
        Math.abs(offering || p.load || p.frame.drop.load),
        rich,
      )
    }
  }
}
