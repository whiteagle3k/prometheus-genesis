import * as T from 'three'

// A dorsal stripe, pale flanks and forked caudal fin. Each fish is one
// instance, swimming tangent to its orbit within a productive pool.
export function troutGeometry() {
  const pos = [],
    rgb = []
  const tint = new T.Color()
  function triangle(a, b, c, colour) {
    pos.push(...a, ...b, ...c)
    tint.set(colour)
    for (let i = 0; i < 3; i++) rgb.push(tint.r, tint.g, tint.b)
  }
  const rings = [
    [-0.3, 0.019, 0.03],
    [-0.16, 0.057, 0.085],
    [0.06, 0.092, 0.13],
    [0.23, 0.081, 0.106],
    [0.3, 0.074, 0.092],
    [0.43, 0.026, 0.037],
    [0.454, 0, 0],
  ]
  const at = ([z, w, h], j) => [w * Math.sin((j * Math.PI) / 6), h * Math.cos((j * Math.PI) / 6), z]
  for (let i = 1; i < rings.length; i++)
    for (let j = 0; j < 12; j++) {
      const a = at(rings[i - 1], j),
        b = at(rings[i], j)
      const c = at(rings[i - 1], j + 1),
        d = at(rings[i], j + 1)
      const k = Math.min(j, 11 - j)
      const col = [0x213f42, 0x456353, 0x9ca789, 0xd49973, 0xdecd9e, 0xeee7c2][k]
      triangle(a, b, c, col)
      triangle(b, d, c, col)
    }
  for (const s of [-1, 1]) {
    triangle([0, 0, -0.254], [s * 0.121, 0.014, -0.522], [0, 0.008, -0.438], 0x315456)
    triangle([s * 0.07, 0.04, 0.18], [s * 0.165, 0.014, 0.028], [s * 0.055, 0.034, 0.052], 0x966645)
    triangle(
      [s * 0.066, 0.069, 0.285],
      [s * 0.079, 0.052, 0.247],
      [s * 0.079, 0.052, 0.304],
      0x0e201f,
    )
  }
  triangle([0, 0.081, -0.15], [0, 0.191, -0.135], [0, 0.113, 0.048], 0x484939)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.computeVertexNormals()
  return g
}
