import * as T from 'three'

// Elliptical sections run along the spine or up the limbs. Sections carry
// pigment and a joint weight so neighbouring rings move together.
export function animalSurface(kind, rack, woolly=false) {
  const pos = [],
    rgb = [],
    joints = [],
    indices = []
  const elephant = kind === 9,
    boar = kind === 1
  const dog = kind === 6 || kind === 7
  const fox = kind === 6,
    hare = kind === 2,
    bear = kind === 8,
    bison = kind === 3
  const deer = kind === 0,
    moose = kind === 5,
    goat = kind === 4
  const stocky = bear || bison || elephant || boar
  const ungulate = deer || moose || goat
  const hide = [
    0xac6032, 0x684433, 0x937961, 0x68432e, 0x9b7850, 0x68412a, 0xc35723, 0x837c70, 0x603e29,
    woolly ? 0x70442d : 0x847970,
  ][kind]
  const dark = boar
    ? 0x392727
    : elephant
      ? woolly ? 0x37221c : 0x584f4a
      : fox
        ? 0x4b261f
        : dog
          ? 0x363434
          : hare
            ? 0x5e493a
            : bear
              ? 0x402515
              : 0x522f23
  const pale = stocky ? 0x936749 : moose ? 0xa48058 : 0xf4deba
  const ink = 0x201c1a
  const shin = elephant
    ? 0x756861
    : dog
      ? fox
        ? 0x372827
        : 0xb39c7c
      : hare
        ? 0xae9578
        : stocky
          ? 0x42281b
          : 0x805038
  const bone = 0xb99465
  const H = boar ? 0.79 : elephant ? 1.06 : ungulate ? 1.01 : dog ? 0.765 : hare ? 0.55 : 0.88
  const W = elephant ? 1.71 : stocky ? 1.39 : dog ? 0.78 : hare ? 0.91 : 1
  const L = elephant ? 1.36 : hare ? 0.73 : stocky ? 1.15 : 1
  const p = new T.Color(),
    q = new T.Color()
  // Each row gives the centre, two radii, base pigment and optional ventral pigment.
  function loft(axis, rows, joint = 0, n = 16) {
    const first = pos.length / 3
    for (const [j, [x, y, z, rx, ry, c, belly, mix = 1]] of rows.entries()) {
      for (let i = 0; i < n; i++) {
        const a = (i * Math.PI * 2) / n
        const u = Math.cos(a),
          v = Math.sin(a)
        pos.push(x + rx * u, y + (axis === 'z' ? ry * v : 0), z - (axis === 'y' ? ry * v : 0))
        p.set(c)
        if (belly != null) p.lerp(q.set(belly), T.MathUtils.smoothstep(-v, -0.25, 0.84))
        if (dog && axis === 'z' && joint === 0 && !fox)
          p.lerp(
            q.set(0x302e2a),
            0.84 * T.MathUtils.smoothstep(v + 0.13 * Math.cos(j * 2.52), 0.06, 0.97),
          )
        if (boar && axis === 'z' && joint === 0) {
          p.lerp(q.set(dark), T.MathUtils.smoothstep(v, 0.28, 0.97))
          if (!rack && i % 3 === 0 && j < 6) p.lerp(q.set(0xd1a476), 0.75)
        }
        p.multiplyScalar(0.96 + 0.055 * Math.sin(i * 31 + j * 49) + 0.1 * v)
        rgb.push(p.r, p.g, p.b)
        joints.push(joint, mix)
        if (j) {
          const k = first + j * n + i,
            h = first + j * n + ((i + 1) % n)
          indices.push(k - n, h - n, k, k, h - n, h)
        }
      }
    }
  }
  function oval(x, y, z, w, h, d, c, joint = 0, n = 14) {
    const rows = []
    for (let i = 0; i <= 6; i++) {
      const a = (i * Math.PI) / 6,
        k = Math.sin(a)
      rows.push([x, y, z - d * Math.cos(a), w * k, h * k, c])
    }
    loft('z', rows, joint, n)
  }
  // Loft the abdomen into a high wither and a deeper chest.
  const body = [
    [-0.84, 0.01, 0.004, 0.005, dark],
    [-0.76, 0.008, 0.18, 0.23, hide],
    [-0.57, 0.026, 0.29, 0.342, hide],
    [-0.34, 0.026, 0.27, 0.293, hide],
    [-0.15, 0.016, 0.271, 0.313, hide],
    [0.14, 0.004, 0.319, 0.386, hide],
    [0.39, 0.035, 0.317, 0.406, dog ? dark : hide],
    [0.54, 0.052, 0.25, 0.334, hide],
    [0.67, 0.08, 0.134, 0.206, hide],
    [0.71, 0.095, 0, 0, hide],
  ]
  loft(
    'z',
    body.map(([z, y, w, h, c]) => [
      0,
      H + y + (woolly ? .21*Math.exp(-14*(z-.31)**2) : bison ? 0.16 * Math.max(0, z + 0.55) : 0),
      z * L,
      w * W,
      h * (elephant ? 1.55 : stocky ? 1.24 : dog ? 0.88 : 1),
      bison && z > 0 ? dark : c,
      dog || ungulate || hare ? pale : hide,
    ]),
    0,
    24,
  )
  const pelt = [[0, indices.length]]
  for (const s of [-1, 1]) {
    for (const f of [-1, 1]) {
      const front = f === 1
      const x = s * W * 0.182,
        z = (front ? 0.406 : -0.518) * L
      const joint = s * (front ? 1 : 2)
      if (elephant) {
        loft(
          'y',
          [
            [x, 0, z, 0.154, 0.174, dark],
            [x, 0.104, z, 0.176, 0.178, shin],
            [x, 0.25, z, 0.15, 0.152, shin],
            [x, 0.42, z - 0.017, 0.146, 0.148, shin],
            [x, 0.49, z - 0.018, 0.155, 0.163, hide],
            [x, 0.56, z - 0.016, 0.15, 0.155, shin],
            [x, 0.8, z, 0.191, 0.21, hide],
            [x, 1.103, z, 0.201, 0.236, hide],
            [x, 1.405, z, 0.01, 0.01, hide],
          ],
          joint,
          14,
        )
        for (let i = -1; i <= 1; i++)
          oval(
            x + 0.082 * i,
            0.049,
            z + 0.149 - 0.02 * Math.abs(i),
            0.04,
            0.04,
            0.027,
            0xb19c85,
            joint,
          )
        continue
      }
      const width = stocky ? 1.58 : dog ? 0.89 : hare ? 0.97 : 1
      const knee = z + (front ? -0.024 : 0.102),
        hock = z + (front ? 0.012 : -0.112)
      const hoof = dog || bear || hare
      const footZ = z + (front ? 0 : -0.055)
      const band = (y, u, r, d, c) => [x, y * H, u, r * width, d * width, c]
      loft(
        'y',
        [
          band(0.034, footZ, 0.038, 0.045, shin),
          band(0.134, footZ - 0.024, 0.042, 0.054, shin),
          band(0.236, hock, 0.044, 0.052, shin),
          band(0.32, hock, 0.057, 0.063, shin),
          band(0.46, knee, 0.054, 0.071, shin),
          band(0.54, knee, 0.072, 0.089, hide),
          band(
            0.72,
            z + (front ? -0.058 : 0.035),
            front ? 0.096 : 0.115,
            front ? 0.12 : 0.174,
            hide,
          ),
          band(0.91, z, 0.125, front ? 0.168 : 0.207, hide),
          band(1.05, z, 0.104, 0.157, hide),
          band(1.21, z - 0.024, 0.002, 0.003, hide),
        ],
        joint,
        14,
      )
      if (hoof) {
        oval(x, 0.062, footZ + 0.028, 0.075 * width, 0.061, 0.109 * width, shin, joint)
        for (let j = -1; j <= 1; j++)
          oval(
            x + j * 0.043 * width,
            0.043,
            footZ + 0.1 * width,
            0.029 * width,
            0.039,
            0.052,
            shin,
            joint,
            6,
          )
      } else {
        loft(
          'y',
          [
            [x, 0.006, footZ + 0.027, 0.063, 0.098, ink],
            [x, 0.052, footZ + 0.027, 0.064, 0.091, ink],
            [x, 0.123, footZ - 0.009, 0.041, 0.045, dark],
          ],
          joint,
          9,
        )
      }
    }
  }
  if (boar) {
    loft(
      'z',
      [
        [0, 0.892, 0.196, 0.38, 0.45, hide],
        [0, 0.91, 0.468, 0.435, 0.509, dark, hide],
        [0, 0.9, 0.712, 0.374, 0.401, dark, hide],
        [0, 0.814, 0.967, 0.265, 0.249, hide],
        [0, 0.692, 1.193, 0.148, 0.156, hide],
        [0, 0.653, 1.352, 0.126, 0.112, 0x8e5744],
      ],
      3,
      16,
    )
    oval(0, 0.657, 1.35, 0.143, 0.111, 0.048, 0x553532, 3)
    for (const s of [-1, 1]) {
      oval(s * 0.057, 0.665, 1.389, 0.026, 0.034, 0.014, ink, 3)
      oval(s * 0.251, 0.924, 0.954, 0.049, 0.043, 0.054, ink, 3)
      oval(s * 0.276, 0.943, 0.987, 0.015, 0.013, 0.012, 0xeeba75, 3)
      loft(
        'y',
        [
          [s * 0.188, 1.096, 0.723, 0.136, 0.107, hide],
          [s * 0.243, 1.281, 0.73, 0.11, 0.08, dark],
          [s * 0.331, 1.431, 0.822, 0.012, 0.008, hide],
        ],
        3,
        9,
      )
      if (rack)
        loft(
          'y',
          [
            [s * 0.147, 0.566, 1.136, 0.045, 0.045, bone],
            [s * 0.195, 0.649, 1.166, 0.036, 0.038, 0xe5ca99],
            [s * 0.222, 0.758, 1.159, 0.006, 0.006, 0xffe6b6],
          ],
          3,
          8,
        )
    }
    for (let i = 0; i < 20; i++) {
      const z = -0.64 + i * 0.066,
        y = 1.247 + 0.169 * Math.sin(i * 0.154 - 0.99)
      loft(
        'y',
        [
          [0, y - 0.126, z, 0.076, 0.084, dark],
          [0.017 * Math.sin(i), y + 0.047 * Math.sin(i * 1.76), z - 0.066, 0.002, 0.001, dark],
        ],
        0,
        6,
      )
    }
    loft(
      'y',
      [
        [0, 0.469, -1.039, 0.056, 0.046, dark],
        [0, 0.58, -1.055, 0.019, 0.02, hide],
        [0, 0.917, -0.85, 0.039, 0.037, hide],
      ],
      4,
      7,
    )
  } else if (elephant) {
    const c = woolly ? 0x855338 : 0x93867a,
      ivory = 0xf2ddba
    oval(0, 1.255, 1.016, 0.466, 0.55, 0.473, c, 3, 18)
    oval(0, 1.117, 1.249, 0.339, 0.366, 0.301, hide, 3, 14)
    const trunk = []
    for (let i = 0; i < 27; i++) {
      const s = i / 26,
        r = 0.062 + 0.112 * s ** 2 + 0.005 * Math.cos(i * 3.14)
      trunk.push([
        0.078 * Math.sin(s * 5),
        0.145 + s * 1.22,
        1.433 + 0.31 * (1 - s) ** 4 + 0.026 * Math.sin(s * 10),
        r,
        r * 1.16,
        i % 2 ? hide : c,
      ])
    }
    loft('y', trunk, 3, 14)
    for (const s of [-1, 1]) {
      loft(
        'y',
        [
          [s * 0.388, 0.738, 0.888, 0.04, 0.061, dark],
          [s * 0.52, 0.941, 0.891, 0.13, 0.224, hide],
          [s * 0.627, 1.226, 0.832, 0.138, 0.312, c],
          [s * 0.582, 1.486, 0.824, 0.126, 0.305, hide],
          [s * 0.413, 1.635, 0.856, 0.11, 0.214, c],
          [s * 0.371, 1.681, 0.881, 0.037, 0.024, c],
        ].map(([x,y,z,u,v,t])=>woolly?[x*.78,1.3+(y-1.3)*.51,z,u*.72,v*.7,t]:[x,y,z,u,v,t]),
        3,
        14,
      )
      oval(s * 0.321, 1.289, 1.345, 0.035, 0.038, 0.033, ink, 3)
      oval(s * 0.336, 1.302, 1.366, 0.011, 0.011, 0.011, ivory, 3)
      if (rack)
        loft(
          'z',
          [
            [s * 0.18, 1, 1.157, 0.101, 0.085, ivory],
            [s * 0.241, 0.827, 1.48, 0.073, 0.064, ivory],
            [s * 0.297, 0.698, 1.932, 0.058, 0.054, ivory],
            ...(woolly ? [
              [s*.38,.72,2.18,.06,.053,ivory],
              [s*.34,.84,2.4,.046,.054,ivory],
              [s*.22,1.06,2.54,.034,.051,ivory],
              [s*.06,1.38,2.62,.003,.003,ivory],
            ] : [
              [s * 0.329, 0.656, 2.214, 0.042, 0.041, ivory],
              [s * 0.364, 0.72, 2.549, 0.003, 0.003, ivory],
            ]),
          ],
          3,
          10,
        )
    }
    loft(
      'y',
      [
        [0, 0.289, -1.136, 0.045, 0.04, dark],
        [0, 0.367, -1.146, 0.041, 0.045, dark],
        [0, 0.438, -1.152, 0.017, 0.024, hide],
        [0, 1.053, -1.058, 0.046, 0.048, hide],
      ],
      4,
      8,
    )
  } else {
    // Upper neck and skull share the head pivot. At the shoulders the weight falls to zero.
    const Y = H + (ungulate ? 0.676 : hare ? 0.4 : bison ? 0.142 : 0.302)
    const Z = ungulate ? 0.762 : hare ? 0.59 : stocky ? 0.942 : 0.811
    const head = 3
    const R = stocky ? 1.32 : hare ? 0.87 : 1
    const collar = indices.length
    const mane = bison || moose || (dog && !fox) || (deer && rack)
    loft(
      'y',
      [
        [0, H - 0.22, 0.394 * L, 0.188 * W, 0.214, hide, null, 0],
        [0, H + 0.042, 0.415 * L, 0.279 * W, 0.308, mane ? dark : hide, dog ? pale : hide, 0],
        [0, H + 0.252, 0.473 * L, 0.254 * W, 0.318, mane ? dark : hide, dog ? pale : hide, 0.32],
        [0, Y - 0.048, Z - 0.137, 0.167 * R, 0.208, hide, dog ? pale : hide, 0.85],
        [0, Y + 0.105, Z - 0.086, 0.12 * R, 0.109, hide],
        [0, Y + 0.126, Z - 0.086, 0, 0, hide],
      ].sort((a, b) => a[1] - b[1]),
      head,
      16,
    )
    pelt.push([collar,indices.length])
    const muzzle = hare ? 0.22 : dog ? 0.495 : moose ? 0.65 : 0.47
    const dip = ungulate ? 0.18 : hare ? 0.055 : 0.097
    const face = dog || hare ? hide : stocky ? dark : hide
    loft(
      'z',
      [
        [0, Y, Z - 0.265 * R, 0, 0, face],
        [0, Y + 0.01, Z - 0.161 * R, 0.163 * R, 0.172 * R, face, pale],
        [0, Y, Z, 0.212 * R, 0.205 * R, face, dog ? pale : hide],
        [0, Y - 0.012, Z + muzzle * 0.29, 0.19 * R, 0.187 * R, face, dog ? pale : hide],
        [0, Y - dip * 0.47, Z + muzzle * 0.52, 0.127 * R, 0.128 * R, face, pale],
        [0, Y - dip * 0.92, Z + muzzle * 0.85, 0.106 * R, 0.095 * R, ungulate ? dark : hide, pale],
        [0, Y - dip, Z + muzzle, 0.08 * R, 0.067 * R, dark, pale],
        [0, Y - dip, Z + muzzle + 0.018, 0, 0, dark],
      ],
      head,
      18,
    )
    oval(0, Y - dip + 0.023, Z + muzzle, 0.092 * R, 0.054 * R, 0.051, ink, head)
    oval(0, Y - dip - 0.039, Z + 0.814 * muzzle, 0.106 * R, 0.018, 0.17 * muzzle, ink, head)
    for (const s of [-1, 1]) {
      const x = 0.164 * s * R
      const ez = Z + 0.321 * muzzle
      oval(x, Y + 0.028, ez, 0.047, 0.044, 0.066, dark, head)
      oval(x * 1.065, Y + 0.027, ez + 0.012, 0.042, 0.033, 0.046, 0x171415, head)
      oval(x * 1.18, Y + 0.032, ez + 0.035, 0.018, 0.021, 0.022, dog ? 0xd78728 : 0x714323, head)
      oval(x * 1.21, Y + 0.034, ez + 0.04, 0.014, 0.017, 0.016, 0x110e0c, head)
      oval(x * 1.25, Y + 0.046, ez + 0.044, 0.008, 0.008, 0.009, 0xffefd9, head, 6)
      if (dog) {
        oval(x * 0.97, Y + 0.089, ez, 0.053, 0.025, 0.048, pale, head)
        for (let i = 0; i < 5; i++) {
          const y = Y + 0.01 - i * 0.041
          loft(
            'z',
            [
              [s * (0.237 + 0.014 * i), y - 0.084, Z - 0.197 - 0.019 * i, 0, 0, dark],
              [s * 0.165, y, Z - 0.04, 0.08, 0.066, i < 2 ? hide : 0xb7aa93],
              [s * 0.139, y + 0.03, Z + 0.11, 0, 0, pale],
            ],
            head,
            7,
          )
        }
      }
      if (bear) oval(x, Y + 0.207, Z - 0.103, 0.096, 0.105, 0.067, dark, head)
      else {
        const dh = hare ? 0.62 : fox ? 0.334 : dog ? 0.279 : 0.222,
          dx = ungulate ? 0.245 : hare ? 0.108 : 0.059
        const ear = (t, w, d, c) => [
          x + dx * t * s,
          Y + 0.106 + t * dh,
          Z - 0.089 - t * 0.087,
          w,
          d,
          c,
        ]
        loft(
          'y',
          [
            ear(0, 0.067, 0.057, hide),
            ear(0.35, 0.099, 0.063, hide),
            ear(0.75, 0.052, 0.041, hide),
            ear(1, 0.003, 0.003, dark),
          ],
          head,
          9,
        )
        const inner = (t, w) => {
          const a = ear(t, w, 0.023, dog ? 0xbd8870 : 0xc9a37f)
          a[2] += 0.047
          return a
        }
        loft('y', [inner(0.11, 0), inner(0.38, 0.063), inner(0.8, 0.003)], head, 7)
      }
      if (rack && (deer || moose)) {
        const antler = (list) =>
          loft(
            'y',
            list.map(([u, h, z, r]) => [
              s * u,
              Y + h,
              Z + z,
              r,
              r * 0.9,
              h > 0.66 ? 0xdfc79c : bone,
            ]),
            head,
            7,
          )
        antler([
          [0.096, 0.116, 0, 0.063],
          [0.16, 0.33, -0.055, 0.046],
          [0.32, 0.56, -0.19, 0.041],
          [0.49, 0.72, -0.265, 0.032],
          [0.565, 0.943, -0.18, 0.004],
        ])
        antler([
          [0.158, 0.315, -0.05, 0.033],
          [0.208, 0.416, 0.091, 0.022],
          [0.218, 0.562, 0.193, 0.003],
        ])
        antler([
          [0.304, 0.55, -0.176, 0.031],
          [0.357, 0.68, -0.009, 0.021],
          [0.34, 0.821, 0.092, 0.004],
        ])
        antler([
          [0.475, 0.707, -0.254, 0.029],
          [0.453, 0.84, -0.302, 0.02],
          [0.407, 1.012, -0.266, 0.003],
        ])
        if (moose)
          antler([
            [0.28, 0.505, -0.172, 0.028],
            [0.49, 0.696, -0.206, 0.146],
            [0.58, 0.816, -0.212, 0.129],
            [0.65, 0.91, -0.212, 0.018],
          ])
      }
      if (goat || bison) {
        const size = bison ? 0.48 : rack ? 1 : 0.49
        loft(
          'y',
          [
            [x, Y + 0.11, Z, 0.077, 0.084, dark],
            [x + s * 0.1, Y + 0.32 * size, Z - 0.08, 0.066, 0.071, bone],
            [x + s * 0.2, Y + 0.49 * size, Z - 0.34 * size, 0.047, 0.058, bone],
            [x + s * 0.25, Y + 0.56 * size, Z - 0.62 * size, 0.003, 0.003, bone],
          ],
          head,
          9,
        )
      }
    }
    if (dog) {
      loft(
        'z',
        [
          [0, H - 0.436, -1.368, 0, 0, dark],
          [0, H - 0.415, -1.273, 0.078, 0.082, fox ? pale : dark],
          [0, H - 0.354, -1.132, 0.128, 0.145, hide],
          [0, H - 0.174, -0.951, 0.136, 0.174, hide],
          [0, H + 0.07, -0.693, 0.079, 0.12, dark],
        ],
        4,
        12,
      )
    } else oval(0, H + 0.031, -0.762 * L, 0.116, 0.176, 0.129, stocky ? dark : pale, 4)
  }
  // Tapered locks grow from the actual shoulder and flank triangles.
  // Interpolate both pigment and neck weighting at their roots so they
  // follow the animated surface even when the head is lowered.
  if (!elephant || woolly) {
    let seed = 197 + kind
    const random = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296)
    const at = i => new T.Vector3().fromArray(pos,3*i)
    for (const [start,end] of pelt) {
      const collar = start>0
      const length = woolly ? .20 : collar && (dog || bison || moose) ? .126 : bear || boar || dog ? .077 : .041
      for(let j=start;j<end;j+=3) {
        const [i,k,l] = indices.slice(j,j+3)
        const a=at(i), b=at(k).sub(a), c=at(l).sub(a)
        const normal=new T.Vector3().crossVectors(b,c)
        const count=Math.floor(normal.length()*(collar?970:390)+random())
        if (!count) continue
        normal.normalize()
        for(let q=0;q<count;q++) {
          const u=Math.sqrt(random()), v=random()*u
          const root=a.clone().addScaledVector(b,u-v).addScaledVector(c,v)
          const interpolate = (data,n,offset) => (1-u)*data[i*n+offset]+(u-v)*data[k*n+offset]+v*data[l*n+offset]
          const scale=length*(.45+.84*random())
          const direction=new T.Vector3(.26*random()-.13,woolly ? -1 : collar ? -.83 : -.32,woolly ? -.14 : collar ? -.42 : -.89)
          direction.addScaledVector(normal,.47-direction.dot(normal)).normalize()
          const width=new T.Vector3().crossVectors(direction,normal).normalize().multiplyScalar(.008+random()*.01)
          const first=pos.length/3, shade=.59+.71*random()
          for (const side of [-1,1,0]) {
            const pt=root.clone().addScaledVector(width,side).addScaledVector(normal,-.004)
            if(!side) pt.addScaledVector(direction,scale)
            pos.push(pt.x,pt.y,pt.z)
            for(let channel=0;channel<3;channel++)rgb.push(interpolate(rgb,3,channel)*shade*(side ? .83 : 1.15))
            joints.push(joints[2*i],interpolate(joints,2,1))
          }
          indices.push(first,first+1,first+2)
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  g.userData.stance = { hip: H, W, L }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setAttribute('joint', new T.Float32BufferAttribute(joints, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

// A batch per silhouette. Skinning happens in both the colour and depth
// passes, so a moving hoof and its shadow meet at the same place.
const skin = `
attribute vec2 joint;
attribute vec4 motion;
attribute vec4 footing;
attribute vec4 reach;
attribute vec4 lift;
attribute vec2 slope;
attribute vec3 attention;
varying vec3 coat;
void animateField(inout vec3 v) {
  coat=position;
  float limb=abs(joint.x);
  float phase=motion.y;
  float speed=motion.x;
  float gallop=motion.w;
  float h=motion.z;
  float lean=clamp(slope.x*v.x+slope.y*v.z,-.57,.57);
  v.y+=lean;
  float moving=smoothstep(.0,.32,speed);
  float breath=(1.-moving)*.011*sin(attention.z*.82);
  float rise=.019*mix(sin(attention.z),sin(phase),moving)+.032*speed+gallop*(.085+.092*cos(phase*2.)+.125*position.z*sin(phase));
  if(limb>0. && limb<2.5){
    int i=(limb==1.?0:2)+(joint.x>0.?0:1);
    float k=1.-smoothstep(.0,h,position.y);
    float bend=sin(k*3.14159)*(.48*abs(reach[i])+lift[i]*1.15);
    v.z+=reach[i]*k+bend*(limb==1.?.38:-.45);
    v.y+=(footing[i]-lean+lift[i])*k+(1.-k)*rise;
  }else{
    v.y+=rise+breath*smoothstep(h*.35,h*1.3,position.y);
    v.x+=breath*.55*sign(position.x)*smoothstep(.05,.32,abs(position.x));
    if(joint.x==0. && gallop>.05){
      float flex=gallop*.075*sin(phase)*position.z*position.z;
      v.y+=flex;
      v.z+=.078*gallop*cos(phase-.4)*position.z;
      v.x*=1.-.048*gallop*cos(phase-.4);
    }
    if(joint.x==3.){
      float a=joint.y*(attention.x+.078*speed*sin(phase)+.14*gallop);
      float b=joint.y*attention.y;
      v.yz-=vec2(h,.45);
      v.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*v.yz;
      v.xz=mat2(cos(b),-sin(b),sin(b),cos(b))*v.xz;
      v.yz+=vec2(h,.45);
    }
    if(joint.x==4.){
      float tail=max(0.,-v.z-.752);
      v.x+=(.216-.148*gallop)*tail*mix(sin(attention.z*1.86),sin(phase*1.86),moving);
      v.y+=tail*gallop*(.27+.11*sin(phase-.63));
      v.z-=tail*tail*gallop*.17;
    }
  }
}`
export function fauna(scene, grain, height) {
  const batches = new Map(),
    obj = new T.Object3D(),
    tint = new T.Color()
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.0 })
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })
  function animate(s) {
    s.vertexShader =
      skin +
      '\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nanimateField(transformed);',
      )
  }
  depth.onBeforeCompile = animate
  mat.onBeforeCompile = (s) => {
    animate(s)
    s.uniforms.grain = grain
    s.fragmentShader =
      'varying vec3 coat; uniform sampler2D grain;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec2 uv=coat.zy+coat.x*vec2(.6,.58);
      float guard=texture2D(grain,uv*.043).r;
      uv.y-=.28*coat.z+.018*sin(19.*coat.z+guard*2.7);
      float hair=texture2D(grain,uv*vec2(.10,.74)).r;
      float fiber=texture2D(grain,uv*vec2(.23,1.61)).r;
      diffuseColor.rgb*=.33+.36*guard+.57*hair+.41*fiber;
      diffuseColor.rgb*=.73+.27*smoothstep(.03,.46,coat.y);
      diffuseColor.rgb+=vec3(.024,.017,.012)*smoothstep(.59,.84,hair)*guard;
    `,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `#include <normal_fragment_begin>
      normal=normalize(normal+vec3(hair-.5,fiber-.5,guard-.5)*.24);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float furRim = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.7);
      outgoingLight += vec3(.16, .12, .07) * furRim * max(0., normal.y + .35);
      #include <opaque_fragment>
    `,
        )
  }
  function batch(kind, rack, woolly) {
    const geometry = animalSurface(kind, rack, woolly)
    const capacity = 128
    const motion = new T.InstancedBufferAttribute(new Float32Array(4 * capacity), 4)
    geometry.setAttribute('motion', motion)
    geometry.setAttribute(
      'attention',
      new T.InstancedBufferAttribute(new Float32Array(3 * capacity), 3),
    )
    for (const key of ['reach', 'lift'])
      geometry.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(4 * capacity), 4))
    geometry.setAttribute(
      'slope',
      new T.InstancedBufferAttribute(new Float32Array(2 * capacity), 2),
    )
    geometry.setAttribute(
      'footing',
      new T.InstancedBufferAttribute(new Float32Array(4 * capacity), 4),
    )
    const mesh = new T.InstancedMesh(geometry, mat, capacity)
    mesh.customDepthMaterial = depth
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    mesh.count = 0
    scene.add(mesh)
    return mesh
  }
  return {
    begin() {
      for (const m of batches.values()) m.count = 0
    },
    draw(a, x, y, z, size, phase, speed, time, growth, run = 0, facing = a.angle, alert = false, strike, clearance = 0, fall=0, activity) {
      const k = a.kind
      const rack =
        k === 1
          ? growth >= 0.56
          : k === 9
            ? growth > 0.24
            : (k === 0 || k === 4 || k === 5) && !a.sex && growth >= 0.7
      const key = k + (rack ? 10 : 0) + (a.woolly?20:0)
      if (!batches.has(key)) batches.set(key, batch(k, rack, a.woolly))
      const m = batches.get(key)
      if (m.count >= m.instanceMatrix.count) return false
      const i = m.count++
      obj.position.set(x, y, z)
      obj.rotation.set(0,facing,fall*Math.PI/2,"YXZ")
      if(fall)obj.position.y+=size*.44*fall
      if (strike) obj.translateZ(strike.advance * size)
      obj.scale.setScalar(size)
      obj.updateMatrix()
      m.setMatrixAt(i, obj.matrix)
      const tone = Math.sin(a.uid * 371.3)
      m.setColorAt(i, tint.setRGB(0.96 + 0.17 * tone, 0.94 + 0.15 * tone, 0.95 + 0.11 * tone))
      // Fit the stance to the slope and constrain the reach of each leg.
      const { hip, W, L } = m.geometry.userData.stance
      const c = Math.cos(facing),
        s = Math.sin(facing)
      // Walking alternates diagonals. In a bound the two front legs lead
      // the hind pair. Hares land almost in unison, massive animals keep
      // a shorter, grounded stride. Sample terrain at each extended paw.
      const gallop = run * (k === 9 ? 0.12 : k === 3 || k === 8 ? 0.58 : 1)
      const reach = m.geometry.attributes.reach.array
      const lift = m.geometry.attributes.lift.array
      const offset = (side, f) => {
        const index = i * 4 + (f === 1 ? 0 : 2) + (side === 1 ? 0 : 1)
        const trot = side * f > 0 ? 0 : Math.PI
        const bound = (f === 1 ? 0 : Math.PI - 0.42) + side * (k === 2 ? 0.045 : 0.385)
        const angle =
          phase + trot + gallop * Math.atan2(Math.sin(bound - trot), Math.cos(bound - trot))
        // Asymmetric grounded stance sweep vs brisk lifted swing to prevent paw sliding.
        const cycle = ((angle / (Math.PI * 2)) % 1 + 1) % 1
        const stance = 0.56 - 0.16 * gallop
        let sweep, arc
        if (cycle < stance) {
          sweep = 1 - 2 * (cycle / stance)
          arc = 0
        } else {
          const sw = (cycle - stance) / (1 - stance)
          const eased = sw * sw * (3 - 2 * sw)
          sweep = -1 + 2 * eased
          arc = Math.pow(Math.sin(sw * Math.PI), 1.35)
        }
        reach[index] = speed * sweep * (0.31 + gallop * 0.225) * L
        lift[index] = speed * arc * (0.172 + 0.145 * gallop) * Math.min(1, hip / 0.8)
        const tuck = Math.min(.23,clearance/size)*gallop
        lift[index] += tuck
        reach[index] -= tuck*f*.82
        if (strike && f===1) {
          reach[index]+=0.22*strike.reach
          lift[index]+=strike.lift
        } else if (strike) reach[index]-=strike.advance
        const u = 0.182 * W * side,
          v = (f === 1 ? 0.406 : -0.518) * L + reach[index]
        const rise = (height(obj.position.x + size * (c * u + s * v), obj.position.z + size * (c * v - s * u)) - y + clearance) / size
        return T.MathUtils.clamp(rise, -0.74 * hip, 0.72 * hip)
      }
      const [fr, fl, br, bl] = [offset(1, 1), offset(-1, 1), offset(1, -1), offset(-1, -1)]
      const angle = (s) => T.MathUtils.clamp(s, -0.39, 0.39)
      m.geometry.attributes.slope.setXY(
        i,
        angle((fr - fl + br - bl) / (0.728 * W)),
        angle((fr + fl - br - bl) / (1.848 * L)) - (strike?.tilt ?? 0),
      )
      m.geometry.attributes.footing.setXYZW(i, fr, fl, br, bl)
      // Look up during alarm. At rest an animal samples the ground or
      // scans to one side on its own rhythm, independent of stride phase.
      const scan = time * (0.94 + 0.08 * (a.uid % 6)) + a.uid * 2.31
      const grazing=activity==='browse'||activity==='drink'
      const scanning=activity==='watch'
      const idle=activity==='rest'
      const dip = alert || k===9 || scanning ? 0 : idle ? .35 :
        (1-speed)*(grazing ? .76+.19*Math.sin(scan*1.6) :
          T.MathUtils.smoothstep(Math.sin(scan), -.32, .65))
      const focus = strike?.focus ?? 0
      const nod = (alert || scanning ? 0.11 : 0) + (idle?.015:.054) * Math.sin(scan * 1.8) -
        dip * (k === 0 || k === 5 ? 0.78 : 0.38)
      m.geometry.attributes.attention.setXYZ(
        i,
        nod * (1-focus) + (strike?.look ?? 0),
        Math.sin(scan * 0.79) * (alert ? 0.069 : scanning?.51:idle?.08:grazing?.12:.32-.21*speed) * (1-focus),
        time * 2.15 + a.uid,
      )
      m.geometry.attributes.motion.setXYZW(i, speed, phase, hip, gallop)
      return true
    },
    finish() {
      for (const m of batches.values()) {
        m.visible = m.count > 0
        if (m.visible)
          for (const attr of [
            m.instanceMatrix,
            m.instanceColor,
            m.geometry.attributes.motion,
            m.geometry.attributes.footing,
            m.geometry.attributes.attention,
            m.geometry.attributes.reach,
            m.geometry.attributes.lift,
            m.geometry.attributes.slope,
          ])
            attr.needsUpdate = true
      }
    },
    dispose() {
      depth.dispose()
      mat.dispose()
    },
  }
}
