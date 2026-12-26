import { techniques } from './innovation.js'
// Both figures use the measured positions of their hands.
export function craft(part, { round, shaft, point }, p, gesture, [x0, y0, z0], [x1, y1, z1]) {
  const { cos, sin, PI } = Math
  const crafting = Object.keys(techniques).find((key) => p.reason.endsWith(techniques[key].name))
  if (['cord', 'sling', 'line'].includes(crafting)) {
    for (let i = 0; i < 19; i++) {
      const f = i / 18,
        twist = f * PI * 7 + gesture * 3
      for (const j of [-1, 1])
        part(
          round,
          x0 + (x1 - x0) * f,
          y0 + (y1 - y0) * f + 0.016 * cos(twist) * j - 0.09 * sin(PI * f),
          z0 + (z1 - z0) * f + 0.016 * sin(twist) * j,
          0.065,
          0.044,
          0.044,
          j === 1 ? 0xffdc93 : 0xb67c42,
        )
    }
  } else {
    part(shaft, x1, y1 + 0.03, z1 + 0.08, 0.065, 0.73, 0.067, 0x875032, 0.5)
    if (crafting === 'barb') part(point, x1, y1 + 0.364, z1 + 0.27, 0.14, 0.24, 0.1, 0xa7a596, 0.5)
    if (crafting === 'ash') part(round, x0, y0 + 0.056, z0 + 0.05, 0.16, 0.07, 0.155, 0xc26231)
  }
}
// Instanced props use the same local coordinates as a person's hands.
// Positive Z is forward. Each bundle is a visual sample of the carried load.
export function bundle(part, { shaft, round, point }, kind, y, z, n = 1, detail = true) {
  const { sin, cos, PI } = Math
  const leather = 0x875032,
    rope = 0xd6ac6c,
    bone = 0xf5dfb1
  if (kind === 'wood') {
    for (let j = 0; j < Math.min(n, 6); j++) {
      const a = j * 2.39,
        b = 0.118 * sin(a),
        d = 0.125 * cos(a)
      const len = 1.36 + 0.24 * cos(j * 2.58)
      part(shaft, 0, y + b, z + d, 0.128, len, 0.13, j % 2 ? 0x58321e : 0x845231, 0, PI / 2)
      if (detail)
        for (const s of [-1, 1])
          part(shaft, s * len * 0.502, y + b, z + d, 0.111, 0.023, 0.112, 0xedc589, 0, PI / 2)
    }
    if (n > 1)
      for (const j of [-1, 1]) {
        part(shaft, j * 0.33, y, z, 0.397, 0.049, 0.397, rope, 0, PI / 2)
        if (n === 6 && detail) {
          part(shaft, j * 0.26, y, z, 0.398, 0.045, 0.398, 0xe7bd7a, 0, PI / 2)
          part(round, j * 0.29, y + 0.12, z + 0.145, 0.11, 0.095, 0.105, rope)
        }
      }
    return
  }
  if (kind === 'meat') {
    part(round, 0, y, z, 0.69, 0.34, 0.36, 0x712e21)
    part(round, 0.075, y + 0.063, z + 0.021, 0.483, 0.277, 0.366, 0x993c2c)
    part(shaft, -0.33, y + 0.06, z, 0.109, 0.45, 0.117, bone, 0, 1.31)
    for (const i of [-1, 1]) part(round, -0.538, y + 0.119 + i * 0.038, z, 0.134, 0.125, 0.153, bone)
    if (detail) {
      for (const i of [-1, 1])
        part(shaft, 0.131 * i, y + 0.024, z + 0.021, 0.425, 0.033, 0.405, rope, 0, PI / 2)
      part(shaft, 0, y + 0.23, z + 0.028, 0.034, 0.32, 0.034, rope, 0, PI / 2)
      part(round, 0.141, y + 0.232, z + 0.023, 0.079, 0.065, 0.09, rope)
    }
    return
  }
  if (kind === 'fish') {
    for (let j = 0; j < Math.min(2, n); j++) {
      const v = y + 0.155 * j
      part(round, 0, v, z, 0.849, 0.238, 0.15, 0x679594)
      part(round, 0.11, v - 0.048, z, 0.594, 0.13, 0.169, 0xdbe0c4)
      part(point, -0.464, v, z, 0.29, 0.26, 0.061, 0xb56a40, 0, -PI / 2)
      for (const side of [-1, 1])
        part(round, 0.274, v + 0.04, z + side * 0.062, 0.046, 0.048, 0.03, 0x19131b)
    }
    return
  }
  if (kind === 'water') {
    part(round, 0, y, z, 0.53, 0.58, 0.43, 0x925935)
    part(shaft, 0.033, y + 0.245, z, 0.143, 0.208, 0.146, leather, 0, -0.21)
    part(shaft, 0.056, y + 0.317, z, 0.174, 0.058, 0.176, rope)
    part(shaft, 0.056, y + 0.352, z, 0.113, 0.021, 0.113, 0x77c8d3)
    part(shaft, 0, y, z, 0.544, 0.051, 0.445, rope)
    return
  }
  part(round, 0, y - 0.056, z, 0.69, 0.36, 0.484, leather)
  for (let i = 0; i < 3; i++)
    part(
      shaft,
      0,
      y + i * 0.052 - 0.053,
      z,
      0.651 + i * 0.027,
      0.036,
      0.45 + i * 0.014,
      i === 1 ? leather : rope,
    )
  for (let j = 0; j < (detail ? 12 : 4); j++) {
    const a = j * 2.4
    part(
      round,
      0.221 * sin(a),
      y + 0.118 + 0.05 * cos(a * 3),
      z + 0.138 * cos(a),
      .092+.024*sin(a),
      .107+.02*cos(a),
      .109,
      [0xa93320, 0xcf9037, 0x683040, 0x999332][j % 4],
    )
    if(detail && j%2===0)
      part(shaft,.221*sin(a),y+.176+.05*cos(a*3),z+.138*cos(a),.007,.031,.007,0x56391b,.4*sin(j))
  }
}
export function supplyRack(part, shapes, c) {
  const { shaft, round } = shapes
  for (const s of [-1, 1]) {
    part(shaft, s * 1.48, 0.65, 0, 0.115, 1.64, 0.119, 0x603721, 0, -s * 0.13)
    part(shaft, s * 1.52, 1.302, 0, 0.141, 0.174, 0.156, 0xcdab73)
  }
  part(shaft, 0, 1.34, 0, 0.112, 3.55, 0.121, 0x6a3b23, 0, Math.PI / 2)
  for (let i = 0; i < 7; i++)
    part(
      shaft,
      0,
      0.185,
      0.104 * (i - 3),
      0.12,
      3.3,
      0.128,
      i % 2 ? 0x66442a : 0x8c5a36,
      0,
      Math.PI / 2,
    )
  if (c.water > 0) bundle((m, x, ...args) => part(m, x + 1.05, ...args), shapes, 'water', 0.506, 0.04)
  if (c.wood > 0)
    bundle((m, x, ...args) => part(m, x - 0.93, ...args), shapes, 'wood', 0.439, 0.08, c.wood)
  if (c.food > 0) {
    bundle(part, shapes, 'fruit', 0.485, 0.073, c.food)
    // Camp stores combine food kinds. Show tied hide parcels on the rail.
    for (let j = 0; j < Math.min(6, Math.ceil(c.food / 14)); j++) {
      const x = -1.195 + 0.464 * j
      part(shaft, x, 1.178, 0, 0.034, 0.39, 0.034, 0xe4c584)
      part(round, x, 0.961, 0, 0.321, 0.391, 0.281, j % 2 ? 0x90472b : 0xae7248)
      part(shaft, x, 1.083, 0, 0.24, 0.046, 0.248, 0xefc68c)
    }
  }
}
