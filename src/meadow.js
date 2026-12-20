import * as T from 'three'
import { rand } from './island.js'

// A small, rolling window of hand-shaped grass, seed heads, flowers and scree.
// A tile owns its seed so panning, replay and switching subjects leave no trace.
export function meadow(scene, height, time) {
  const size = 6,
    tiles = new Map()
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const center = { value: new T.Vector2() }
  mat.onBeforeCompile = (s) => {
    s.uniforms.breeze = time
    s.uniforms.originXZ = center
    s.vertexShader =
      'uniform float breeze; uniform vec2 originXZ; attribute float flex;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec2 p=position.xz;
      float farEdge=smoothstep(9.,14.,distance(originXZ,p));
      float gust=sin(dot(p,vec2(1.7,.64))+breeze*1.72)+.37*sin(p.y*3.1+breeze*3.);
      transformed.xz+=flex*vec2(.24*gust,.08*gust);
      transformed.y-=farEdge*.52;`,
      )
  }
  const swatches = [0x658442, 0x899e40, 0x549357, 0x879e52, 0xc0ad57, 0x748f48].map(
    (c) => new T.Color(c),
  )
  const petals = [0xf7cb49, 0xfff8d7, 0xf29451, 0xa18de9].map((c) => new T.Color(c))
  const pebble = [0x9a8b75, 0x665549, 0x967f6d, 0xc4ad89].map((c) => new T.Color(c))
  const { sin, cos } = Math
  function patch(i, j) {
    const state = { seed: (Math.imul(i, 4787263) ^ Math.imul(j, 3489491) ^ 0x7affea1) >>> 0 }
    const r = () => rand(state)
    const points = [],
      colors = [],
      flex = []
    function vertex(x, y, z, c, k, f = 0) {
      points.push(x, y, z)
      colors.push(c.r * k, c.g * k, c.b * k)
      flex.push(f)
    }
    function crown(x, y, z, rad, h, c, lean = 0) {
      for (let k = 0; k < 5; k++) {
        const a = k * 1.256637,
          b = a + 1.256637
        vertex(x + rad * sin(a), y, z + rad * cos(a), c, 0.82, lean)
        vertex(x + rad * sin(b), y, z + rad * cos(b), c, 0.92, lean)
        vertex(x + 0.19 * rad, y + h, z - 0.13 * rad, c, 1.3, lean)
      }
    }
    // Rushes, dark seed spikes and gravel grow in pockets along the
    // waterline. Anchor blades individually on the sloping bank.
    function rushes(x, y, z, c) {
      const h = 0.24 + 0.29 * r()
      for (let j = 0; j < 11; j++) {
        const a = j * 2.39,
          dx = 0.12 * sin(a),
          dz = 0.12 * cos(a)
        const u = x + dx * 0.49,
          v = z + dz * 0.49
        const base = height(u, v) - 0.036
        const len = h * (0.55 + 0.67 * r())
        const wide = 0.13 + r() * 0.09
        const mid = (side) =>
          vertex(
            u + dx * 0.54 + side * dz * wide,
            base + len * 0.61,
            v + dz * 0.54 - side * dx * wide,
            c,
            0.98,
            len * 0.27,
          )
        const root = (side) => vertex(u + side * dz * wide, base, v - side * dx * wide, c, 0.36)
        root(-1)
        root(1)
        mid(-1)
        mid(-1)
        root(1)
        mid(1)
        mid(-1)
        mid(1)
        vertex(u + dx * 1.45, base + len, v + dz * 1.45, c, 1.56, len * 0.81)
      }
      if (r() < 0.48) {
        const top = y + h * 1.32
        for (let j = 0; j < 4; j++) {
          const a = j * Math.PI * 0.5,
            b = a + Math.PI * 0.5
          const point = (angle, t, w, col) =>
            vertex(x + w * sin(angle), t, z + w * cos(angle), col, 1, h * 0.31 * (t - y))
          for (const [low, high, w, col] of [
            [y - 0.05, top, 0.009, c],
            [top - 0.12, top + 0.018, 0.025, pebble[1]],
          ]) {
            point(a, low, w, col)
            point(b, low, w, col)
            point(a, high, w, col)
            point(a, high, w, col)
            point(b, low, w, col)
            point(b, high, w, col)
          }
        }
      }
    }
    for (let n = 0; n < 336; n++) {
      const x = (i + r()) * size,
        z = (j + r()) * size,
        y = height(x, z)
      if (y < -0.11 || y > 6.5) continue
      const field =
        sin(x * 1.46 + cos(3 * z)) + cos(z * 2.9 + x * 0.9) + 0.65 * sin(z * 0.7 - x * 0.87)
      const tint = Math.floor(r() * 6)
      if (y < 0.47 && field > 0.48 && r() < 0.59) {
        rushes(x, y, z, swatches[tint])
        continue
      }
      const rocky = y < 0.86 || y > 5 || Math.abs(height(x + 0.2, z) - y) > 0.12
      if (rocky || r() < 0.095) {
        if (!rocky || r() < 0.4) {
          const k = 0.017 + (y < 0.55 ? 0.18 : 0.085) * r() ** 3
          crown(x, y + 0.005, z, k, k * 0.62, pebble[n % 4])
        }
        continue
      }
      if (r() > 0.63 + 0.29 * field) continue
      const c = swatches[tint]
      const h = (0.084 + 0.22 * r()) * (1 + 0.18 * field)
      const flower = field > 1.3 && r() < 0.14
      for (let k = 0; k < 7; k++) {
        const a = k * 2.399 + n,
          dx = sin(a),
          dz = cos(a),
          width = 0.009 + 0.012 * r()
        const len = h * (0.39 + r() * 0.77),
          d = h * (0.17 + 0.59 * r())
        const u = x + d * 0.49 * dx,
          v = z + d * 0.49 * dz,
          base = height(u, v) - 0.012
        vertex(u + dz * width, base, v - dx * width, c, 0.36)
        vertex(u - dz * width, base, v + dx * width, c, 0.44)
        vertex(u + d * dx, base + len, v + d * dz, c, 1.85, len)
      }
      if (flower || r() < 0.034) {
        const len = h * 1.28
        const hue = flower ? petals[(Math.floor(x / 4) + Math.floor(z / 6)) & 3] : petals[0]
        vertex(x - 0.012, y - 0.03, z, c, 0.52)
        vertex(x + 0.012, y - 0.03, z, c, 0.6)
        vertex(x, y + len + 0.01, z, c, 1, len)
        crown(x, y + len, z, flower ? 0.051 : 0.018, flower ? 0.034 : 0.092, hue, len)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setAttribute('flex', new T.Float32BufferAttribute(flex, 1))
    g.computeVertexNormals()
    const mesh = new T.Mesh(g, mat)
    mesh.receiveShadow = true
    mesh.name = 'Understory'
    scene.add(mesh)
    return mesh
  }
  let oldX, oldZ
  return (x, z, range) => {
    center.value.set(x, z)
    const u = Math.floor(x / size),
      v = Math.floor(z / size)
    const near = range < 42
    if (near && oldX === u && oldZ === v) return
    if (!near && !tiles.size) return
    oldX = near ? u : null
    oldZ = near ? v : null
    for (const [key, t] of tiles) {
      if (near && Math.abs(t.i - u) <= 2 && Math.abs(t.j - v) <= 2) continue
      scene.remove(t.mesh)
      t.mesh.geometry.dispose()
      tiles.delete(key)
    }
    if (!near) return
    for (let i = u - 2; i <= u + 2; i++)
      for (let j = v - 2; j <= v + 2; j++) {
        const key = i + ':' + j
        if (!tiles.has(key)) tiles.set(key, { i, j, mesh: patch(i, j) })
      }
  }
}

// A single shared shrub for the close range. Folded leaves expose both
// faces to the sun. Resource fruit is drawn separately from the real stock.
export function shrubGeometry() {
  const state = { seed: 0x9ca570 }
  const r = () => rand(state)
  const pos = [],
    rgb = []
  const tint = new T.Color()
  const { sin, cos } = Math
  function face(a, b, c, k) {
    pos.push(...a, ...b, ...c, ...a, ...c, ...b)
    for (let i = 0; i < 6; i++) rgb.push(tint.r * k, tint.g * k, tint.b * k)
  }
  for (let i = 0; i < 23; i++) {
    const a = 2.399 * i,
      dx = sin(a),
      dz = cos(a)
    const radius = 0.56 * Math.sqrt((i + 0.5) / 23)
    const h = 0.83 - 0.44 * radius + 0.14 * (r() - 0.5)
    const base = [dx * 0.05, -0.095, dz * 0.05]
    const stem = (t) => [dx * radius * t, h * t, dz * radius * t]
    tint.set(0x5d4029)
    face(base, [base[0] + dz * 0.042, -0.067, base[2] - dx * 0.042], stem(1), 0.87)
    for (let j = 0; j < 12; j++) {
      const t = 0.28 + j * 0.065
      const u = stem(t),
        b = a + j * 2.39
      const l = 0.12 + 0.147 * r(),
        w = l * (0.18 + 0.16 * r()),
        rise = l * (r() - 0.36)
      const point = (k, s, v) => [
        u[0] + sin(b) * l * k + cos(b) * s * w,
        u[1] + rise * k + v,
        u[2] + cos(b) * l * k - sin(b) * s * w,
      ]
      const tip = point(1, 0, 0),
        mid = point(0.45, 0, l * 0.18),
        left = point(0.48, -1, l * 0.06),
        right = point(0.4, 1, l * 0.04)
      tint.set([0x557729, 0x3e713e, 0x89a542, 0x326038, 0x759d39][j % 5])
      const value = 0.38 + t * t * 0.85
      face(u, left, mid, value * 0.72)
      face(mid, left, tip, value * 1.14)
      face(u, mid, right, value)
      face(mid, tip, right, value * 1.33)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.computeVertexNormals()
  return g
}
