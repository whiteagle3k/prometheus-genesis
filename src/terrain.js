import { metre as defaultMetre } from './sceneScale.js'
import { landscape, pigment, sea, sky } from './landscape.js'
import { shelters, shelterCount } from './staging.js'
import * as T from 'three'
import { clamp, height as elevation, rand, dist, bounds } from './island.js'

const { sin, cos, PI } = Math
const TAU = 2 * PI
export function island(scene, camps, earth, metre = defaultMetre) {
  const state = { seed: 511 },
    r = () => rand(state),
    color = (c) => new T.Color(c)
  let pos = [],
    rgb = []
  function tri(a, b, c, tint, second = tint, third = tint) {
    pos.push(...a, ...b, ...c)
    rgb.push(tint.r, tint.g, tint.b, second.r, second.g, second.b, third.r, third.g, third.b)
  }
  const bake = (name, shared) => {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    geometry.computeVertexNormals()
    const mesh = new T.Mesh(
      geometry,
      shared ?? new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    )
    mesh.castShadow = mesh.receiveShadow = true
    mesh.name = name
    scene.add(mesh)
    pos.length = rgb.length = 0
    return mesh
  }
  function terrain(a, b, c) {
    const y = (a[1] + b[1] + c[1]) / 3
    if (y < -1.8) return
    // The landscape pass fills the colour attribute with interpolated biome data.
    tri(a, b, c, white)
  }
  const white = color(0xffffff)
  // Match every foot and stone to the two rendered triangles of its cell.
  const stride = 2 * bounds.x + 1,
    rows = 2 * bounds.z + 1
  const meshHeights = new Float32Array(stride * rows)
  function height(x, z) {
    const u = clamp(x + bounds.x, 0, stride - 1),
      v = clamp(z + bounds.z, 0, rows - 1)
    const col = Math.min(stride - 2, Math.floor(u)),
      row = Math.min(rows - 2, Math.floor(v))
    const dx = u - col,
      dz = v - row,
      idx = row * stride + col
    const a = meshHeights[idx],
      b = meshHeights[idx + stride + 1]
    return (
      a * (1 - Math.max(dx, dz)) +
      b * Math.min(dx, dz) +
      Math.abs(dx - dz) * meshHeights[idx + (dx > dz ? 1 : stride)]
    )
  }
  let prev
  for (let z = -bounds.z; z <= bounds.z; z++) {
    const row = []
    for (let x = -bounds.x; x <= bounds.x; x++) {
      const i = row.length
      const h = elevation(x, z)
      meshHeights[(z + bounds.z) * stride + i] = h
      const pt = [x, h, z]
      if (prev && i) {
        terrain(prev[i - 1], row[i - 1], pt)
        terrain(pt, prev[i], prev[i - 1])
      }
      row.push(pt)
    }
    prev = row
  }
  if (earth) {
    const edge = (x, z, u, v) => {
      const a = [x, Math.max(0, height(x, z)), z],
        b = [u, Math.max(0, height(u, v)), v]
      const c = [x, -3, z],
        d = [u, -3, v]
      const tint = color(0x5e4d3d)
      tri(a, b, c, tint)
      tri(c, b, d, tint)
    }
    for (let i = -bounds.x; i < bounds.x; i++) {
      edge(i, -bounds.z, i + 1, -bounds.z)
      edge(i + 1, bounds.z, i, bounds.z)
    }
    for (let i = -bounds.z; i < bounds.z; i++) {
      edge(-bounds.x, i + 1, -bounds.x, i)
      edge(bounds.x, i, bounds.x, i + 1)
    }
  }
  const ground = bake('Land')
  const treeShapes = new T.DodecahedronGeometry(1),
    stones = new T.IcosahedronGeometry(1)
  function rock(x, y, z, w, h, d, c, shape = stones) {
    const attr = shape.attributes.position,
      tint = color(c)
    for (let i = 0; i < attr.count; i += 3) {
      const point = (j) => [attr.getX(j) * w + x, attr.getY(j) * h + y, attr.getZ(j) * d + z]
      tri(point(i), point(i + 1), point(i + 2), tint)
    }
  }
  function trunk(x, y, z, base, top, h, c, n = 7, a = 0, dx = 0, dz = 0) {
    const p = (i, t) => [
      x + sin(a + (i * TAU) / n) * (t ? top : base) + dx * t,
      y + h * t,
      z + cos(a + (i * TAU) / n) * (t ? top : base) + dz * t,
    ]
    const tint = color(c)
    for (let i = 0; i < n; i++) {
      const A = p(i, 0),
        B = p(i + 1, 0),
        C = p(i, 1),
        D = p(i + 1, 1)
      tri(A, B, C, tint)
      if (top) {
        tri(C, B, D, tint)
        tri(C, D, [x + dx, y + h, z + dz], tint)
      }
    }
  }
  // Swept tiers with separate drooping tips. The same boughs cast the
  // silhouette into the shadow map at both travel and portrait scale.
  function spruce(x, y, z, h, c, phase) {
    const bud = new T.Color()
    for (let i = 0; i < 5; i++) {
      const radius = h * (0.348 - 0.05 * i)
      const level = y + h * (0.25 + 0.174 * i)
      const peak = [x + 0.033 * h * sin(phase), level + h * (0.49 - 0.03 * i), z]
      const tip = (j) => {
        const angle = phase + (j * TAU) / 18 + i * 2.39
        const reach = radius * (j % 2 ? 0.54 : 0.91 + 0.18 * sin(7 * angle))
        return [
          x + sin(angle) * reach,
          level + (0.08 * (j % 2) + 0.045 * sin(angle * 5)) * h,
          z + cos(angle) * reach,
        ]
      }
      const core = [x, level + 0.095 * h, z]
      for (let j = 0; j < 18; j++) {
        const a = tip(j),
          b = tip(j + 1)
        const tint = c.clone().multiplyScalar(0.6 + 0.21 * i + 0.18 * cos(j * 2.11 + phase))
        // Pale new growth catches light at the ends of the hanging branches.
        bud.setRGB(tint.r * 1.64, tint.g * 1.36, tint.b * 1.03)
        tri(a, b, peak, j % 2 ? tint : bud, j % 2 ? bud : tint, tint)
        tri(b, a, core, tint.multiplyScalar(0.47))
      }
    }
  }
  // Group static cover spatially so a close camera or a shadow pass
  // can reject entire stands without visiting individual trees.
  const chunks = new Map()
  function stand(x, z) {
    const key = Math.floor(x / 36) + ',' + Math.floor(z / 36)
    if (!chunks.has(key)) chunks.set(key, { pos: [], rgb: [] })
    const part = chunks.get(key)
    pos = part.pos
    rgb = part.rgb
  }
  const trees = [], rocks = []
  for (let i = 0; i < 10700; i++) {
    const x = (2 * r() - 1) * bounds.x,
      z = (2 * r() - 1) * bounds.z,
      y = height(x, z)
    if (y < 0.12 || camps.some((c) => dist(c, { x, z }) < 15 * metre)) continue
    stand(x, z)
    if (y < 1.17 || y > 6.8 || r() < 0.21) {
      const k = (y < 1.17 ? 0.55 : 1.04) * (0.13 + r() ** 3)
      rocks.push({x,z,k})
      rock(x, y - 0.07 * metre, z, k * 1.24 * metre, k * 0.95 * metre, k * metre, [0x948878, 0x776b62, 0xa7a291, 0x716d65][i % 4])
      continue
    }
    const cover = sin(x * 0.29 + z * 0.06) * cos(z * 0.37) + 0.33 * cos(x * 0.64 + z * 0.66)
    if (cover < 0.1 && r() > 0.09) continue
    tree(x, y, z)
  }
  function tree(x, y, z) {
    const h = metre * (1.52 + 3.12 * r()) * (y > 5 ? 0.72 : 1)
    trunk(x, y - 0.45 * metre, z, h * 0.076, h * 0.042, h * 0.72, 0x6d4527, 5)
    if (y > 3.1 || z < -6 || r() < 0.42) {
      const a = r() * 4,
        b = color(0x195344).lerp(color(0x52814d), r() * 0.86)
      trees.push({ x, y, z, h, c: b, pine: true })
      spruce(x, y, z, h, b, a)
    } else {
      const c = color(0x256249).lerp(color(0xa6b646), r())
      if (r() < 0.1) c.set(0xd99637)
      trees.push({ x, y, z, h, c, pine: false })
      for (let j = 0; j < 6; j++) {
        const a = x + z + j * 2.4
        const radius = j === 5 ? 0 : h * 0.25
        const u = x + sin(a) * radius,
          v = z + cos(a) * radius
        const level = y + h * (j === 5 ? 0.96 : 0.63 + 0.13 * sin(3 * a))
        const size = h * (0.26 + 0.062 * sin(a * 7))
        const tint = c.clone().multiplyScalar(0.42 + ((level - y) / h) * 0.79 + 0.23 * sin(a * 5))
        rock(u, level, v, size * 1.17, size, size, tint, j === 5 ? treeShapes : stones)
      }
    }
  }
  // The regional stand sampler is too coarse to resolve a clearing.
  // Scatter small stands outside the walking lanes at every potential
  // site, including inactive ones. These trunks use the normal colliders.
  for (const site of camps) {
    for (let j = 0; j < 5; j++) {
      const bearing = 2.4 * j + .7 * r()
      const radius = 19 + 33 * r()
      for (let n = 0; n < 4; n++) {
        const x = site.x + (radius * sin(bearing) + 10 * r() - 5) * metre
        const z = site.z + (radius * cos(bearing) + 10 * r() - 5) * metre
        const y = height(x, z)
        if (y < .38 || y > 6.8 || Math.abs(x) >= bounds.x || Math.abs(z) >= bounds.z) continue
        if (camps.some(c => dist(c, {x,z}) < 15 * metre)) continue
        if (trees.some(t => Math.abs(t.x-x) < 2 * metre && Math.abs(t.z-z) < 2 * metre)) continue
        stand(x, z)
        tree(x, y, z)
      }
    }
  }
  for (let i = 0; i < 12000; i++) {
    const x = (2 * r() - 1) * bounds.x,
      z = (2 * r() - 1) * bounds.z,
      y = height(x, z)
    if (y < 0.92 || y > 5 || camps.some((c) => dist(c, { x, z }) < 9 * metre)) continue
    stand(x, z)
    const k = metre * (0.095 + r() * 0.205)
    const base = [0x8bad36, 0xcac049, 0x548744, 0x6f9834][i % 4]
    for (let j = 0; j < 5; j++) {
      const a = i * 2.399 + j * 1.24,
        dx = k * sin(a),
        dz = k * cos(a)
      const u = x + dx * 0.53,
        v = z + dz * 0.53,
        h = y + k * (1.09 + 0.55 * sin(a * 3.1))
      const A = [u + 0.26 * dz, y - 0.095 * metre, v - 0.26 * dx],
        B = [u - 0.26 * dz, y - 0.095 * metre, v + 0.26 * dx],
        C = [u + 0.73 * dx, h, v + 0.73 * dz]
      tri(A, B, C, color(base).multiplyScalar(0.7 + 0.07 * j))
      tri(C, B, A, color(base))
    }
  }
  const forest = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })
  for (const part of chunks.values()) {
    pos = part.pos
    rgb = part.rgb
    if (pos.length) bake('Forest', forest)
  }
  chunks.clear()
  pos = []
  rgb = []
  const grain = pigment()
  const plans = new Map()
  function layout(c) {
    const key = c.x + ',' + c.z
    if (!plans.has(key)) plans.set(key, shelters(c, height, metre))
    return plans.get(key)
  }
  // Author in local metres. Sample relief at the final footprint so the
  // stakes, skins and stone weights still sit on the ground on a slope.
  function localSite(x, y, z) {
    return {
      floor(u, v) {
        return y + (height(x + (u - x) * metre, z + (v - z) * metre) - y) / metre
      },
      finish(mesh) {
        mesh.geometry.translate(-x, -y, -z).scale(metre, metre, metre).translate(x, y, z)
        return mesh
      },
    }
  }
  const huts = camps.map((c) => {
    const hue = [0x9d5033, 0x743c2e, 0x4e5752, 0x905637][Math.abs(Math.round(c.x + c.z)) % 4],
      base = height(c.x, c.z)
    const group = new T.Group()
    scene.add(group)
    const plan = layout(c)
    const addRoof = (i) => {
      const { x, z, a } = plan[i],
        y = height(x, z)
      const tent = localSite(x, y, z)
      const size = 1.09 + r() * 0.08
      const cover = color(
        [0xc89359, 0x9c6139, 0xc79969, 0xb87943][(i + Math.abs(Math.round(c.x))) % 4],
      )
      // A sloping hide windbreak faces the hearth. The poles and stone
      // weights share the roof's outline and follow the local relief.
      const rise = size * (1.95 + r() * 0.62)
      const top = [x + 0.24 * sin(a), y + rise, z + 0.24 * cos(a)]
      const hem = (j) => {
        const angle = a + PI + (j * TAU) / 12
        const u = x + sin(angle) * 1.62 * size,
          v = z + cos(angle) * 1.62 * size
        return [u, Math.min(y + 0.18, tent.floor(u, v)) - 0.08, v]
      }
      const seam = (j, t, extra = 0) => {
        const b = hem(j)
        const sag =
          0.046 * sin(t * PI) * sin(j * 3.1 + i) + 0.022 * sin(j * 3.3 + t * 15) * sin(t * PI)
        return b.map(
          (v, k) => v * (1 - t) + top[k] * t + (k === 1 ? 0 : (v - top[k]) * (extra + sag)),
        )
      }
      // Hide panels lap over each other. Small variations in tension catch
      // light along the seam, under the rain cap and at the door.
      function panel(j, t, u, edge, tint, back = false) {
        const A = seam(j, t, edge),
          B = seam(j + 1, t, edge)
        const C = seam(j, u, edge),
          D = seam(j + 1, u, edge)
        tri(A, B, C, tint)
        tri(C, B, D, tint)
        if (back) {
          const inside = color(0x513524)
          tri(C, B, A, inside)
          tri(D, B, C, inside)
        }
      }
      function stitch(A, B, r, tint) {
        trunk(A[0], A[1], A[2], r, r * 0.94, B[1] - A[1], tint, 4, 0, B[0] - A[0], B[2] - A[2])
      }
      // Fur mats follow the sleeping lanes. Keep the entrance open.
      for (let j = -1; j <= 1; j++) {
        const u = x + j * 0.605 * cos(a),
          v = z - j * 0.605 * sin(a)
        for (let l = -4; l <= 4; l++) {
          const X = u + l * 0.206 * sin(a),
            Z = v + l * 0.206 * cos(a)
          rock(X, tent.floor(X, Z) + 0.047, Z, 0.325, 0.075, 0.32, j === 0 ? 0x936341 : 0x68422b)
        }
      }
      for (let j = 0; j < 12; j++) {
        const start = j === 0 || j === 11 ? 0.56 : 0
        const leather = cover.clone().multiplyScalar(0.68 + 0.1 * ((j + i) % 4))
        for (let l = 0; l < 9; l++) {
          const lo = Math.max(l / 9, start)
          if (lo >= (l + 1) / 9) continue
          panel(
            j,
            lo,
            (l + 1) / 9,
            0,
            leather.clone().multiplyScalar(0.72 + 0.33 * lo + 0.12 * sin(j * 4 + l * 0.66)),
            true,
          )
          stitch(seam(j, lo, 0.004), seam(j, (l + 1) / 9, 0.004), 0.013, 0x56321e)
        }
        const trim = color(hue)
        panel(j, 0.584, 0.672, 0.018, trim)
        panel(j, 0.681, 0.705, 0.019, color(0xe4c18d))
        panel(j, 0.72, 0.93, 0.022, cover.clone().multiplyScalar(0.79))
        if (start === 0) {
          panel(j, 0.012, 0.09, 0.024, color(0x62402c))
          panel(j, 0.09, 0.108, 0.024, trim)
          for (let l = 1; l < 6; l++) {
            const t = l * 0.086
            stitch(seam(j - 0.056, t, 0.023), seam(j + 0.064, t + 0.023, 0.023), 0.011, 0xd4b385)
          }
          if ((i + j) % 2 === 0) {
            const A = seam(j + 0.5, 0.335, 0.043),
              B = seam(j + 0.76, 0.43, 0.042)
            const C = seam(j + 0.5, 0.522, 0.04),
              D = seam(j + 0.24, 0.43, 0.043)
            tri(A, B, C, trim)
            tri(C, D, A, trim)
          }
        }
        for (let l = 0; l < 4; l++) {
          const p = j + l * 0.25
          tri(
            seam(p + 0.125, 0.51 + 0.038 * sin(3 * p), 0.023),
            seam(p + 0.25, 0.588, 0.024),
            seam(p, 0.588, 0.024),
            color(0xe5be81),
          )
        }
        const [u, h, v] = hem(j)
        if (j === 0) continue
        rock(u, h + 0.11, v, 0.17 + r() * 0.09, 0.16, 0.22, 0x7d6956)
        if ([1, 4, 7, 9, 11].includes(j)) {
          trunk(
            u,
            h,
            v,
            0.061,
            0.038,
            (top[1] - h) * 1.24,
            0x53341f,
            6,
            0,
            (top[0] - u) * 1.24,
            (top[2] - v) * 1.24,
          )
        }
      }
      trunk(top[0], top[1] - 0.084, top[2], 0.145, 0.139, 0.17, 0x6c4122)
      for (let j = 0; j < 3; j++)
        trunk(top[0], top[1] - 0.065 + j * 0.053, top[2], 0.157, 0.157, 0.025, 0xe5bd88)
      const roof = tent.finish(bake('Hide shelter', forest))
      group.add(roof)
    }
    const pit = localSite(c.x, base, c.z)
    for (let i = 0; i < 11; i++)
      rock(
        c.x + 0.93 * sin(i * 0.57),
        base + 0.02,
        c.z + 0.93 * cos(i * 0.57),
        0.3,
        0.24,
        0.31,
        0x685849,
      )
    // Charred ends, small stones, and a pair of crossed fire logs.
    for (let i = 0; i < 5; i++) {
      const u = sin(i * 1.96) * 0.61,
        v = cos(i * 1.96) * 0.61
      trunk(
        c.x + u,
        base + 0.077,
        c.z + v,
        0.123,
        0.093,
        0.327,
        0x492c20,
        6,
        i,
        -1.67 * u,
        -1.67 * v,
      )
    }
    for (let i = 0; i < 90; i++) {
      const a = i * 2.39,
        d = 1 + r() * 5.28,
        u = c.x + sin(a) * d,
        v = c.z + cos(a) * d
      const size = 0.041 + r() * 0.081
      rock(u, pit.floor(u, v) + 0.008, v, size * 1.33, size * 0.48, size, i % 2 ? 0xb67e50 : 0xd9ae79)
    }
    for (const off of [-2.7, 2.7]) {
      trunk(c.x + off, base - 0.25, c.z - 0.8, 0.12, 0.08, 3.75, 0x633520, 6)
      trunk(c.x + off, base + 3.25, c.z - 0.8, 0.13, 0, 0.52, 0xe7d59d, 5)
      for (let i = 0; i < 4; i++)
        trunk(
          c.x + off,
          base + 1.77 + i * 0.32,
          c.z - 0.8,
          0.15,
          0.15,
          0.26,
          i % 2 ? hue : 0xeee1bb,
          6,
        )
    }
    const hearth = pit.finish(bake('Hearth', forest))
    group.add(hearth)
    group.visible = false
    group.populate = (size) => {
      const n = Math.min(plan.length, shelterCount(size))
      while (group.children.length <= n) addRoof(group.children.length - 1)
      for (let i = 1; i < group.children.length; i++) group.children[i].visible = i <= n
    }
    return group
  })
  // One disposable mesh per occupied hunting pitch. It uses the same
  // terrain, lighting and camera cutaway as the permanent shelters, but
  // consumes none of the island's random stream or hearth geometry.
  function leanTo({ x, z }, paint) {
    const base = height(x, z)
    const pitch = localSite(x, base, z)
    const ridge = base + 1.65
    const trim = color(0x9b4424).lerp(color(paint), 0.32)
    const cord = color(0xe6bf81), dark = color(0x51311e)
    const pole = (u, v, y, dx, dz, w, c) =>
      trunk(x + u, y, z + v, w, w * 0.71, ridge + 0.24 - y, c, 6, 0, dx, dz)
    for (const sign of [-1, 1]) {
      const u = x + sign * 0.48
      for (let j = -5; j <= 5; j++) {
        const v = z + j * 0.19
        rock(u, pitch.floor(u, v) + 0.03, v, 0.43 - 0.004 * j * j, 0.079, 0.27,
          j === -4 ? 0xb9905e : sign > 0 ? 0x68422b : 0x855937)
      }
      const side = sign * 1.22
      // The angled stay and the front upright cross at the rawhide binding.
      pole(side, 1.13, pitch.floor(x + side, z + 1.13) - 0.1, -sign * 0.11, -0.31, 0.07, 0x644025)
      pole(side, -1.42, pitch.floor(x + side, z - 1.42) - 0.1, -sign * 0.12, 2.64, 0.063, 0x503320)
      for (let k = 0; k < 3; k++)
        trunk(x + sign * 1.13, ridge - 0.06 + k * 0.045, z + 0.88, 0.113, 0.113, 0.031, 0xd9a76b)
      // Two spare flint-tipped spears rest against one fork.
      const foot = 1.46 + sign * 0.14
      const ground = pitch.floor(x + foot, z + 1.26)
      const rise = ridge + 0.61 + sign * 0.13 - ground
      trunk(x + foot, ground - 0.03, z + 1.26, 0.034, 0.028, rise, 0x815331, 6, 0, -0.19, -0.43)
      rock(x + foot - 0.19, ground + rise + 0.045, z + 0.83, 0.062, 0.17, 0.037, 0xb3aea2)
    }
    // Hide strips sag between lashings. Wind-facing hem, seams and mats
    // all follow the ground at their own positions.
    const cloth = (j, t) => {
      const u = x + j * (1.38 - 0.12 * t) / 8
      const back = pitch.floor(u, z - 1.51) + 0.12
      // Low back rail leaves room for feet under the pitched roof.
      const lift = t + 0.39 * (1 - t) * Math.min(1, t / 0.18)
      return [
        u,
        back + (ridge + 0.08 - back) * lift - 0.051 * sin(t * PI) +
          0.022 * cos(j * PI / 2) - 0.047 * (1 - (j / 8) ** 2) * t,
        z - 1.51 + 2.57 * t + 0.026 * sin(3 * j),
      ]
    }
    const rows = [0, 0.18, 0.5, 0.81, 0.872, 0.89, 1]
    for (let j = -8; j < 8; j++) {
      const leather = color(j < 0 ? 0xc98e52 : 0xdca05d)
      for (let k = 1; k < rows.length; k++) {
        const a = cloth(j, rows[k - 1]), b = cloth(j + 1, rows[k - 1])
        const c = cloth(j, rows[k]), d = cloth(j + 1, rows[k])
        const face = k === 4 ? trim : k === 5 ? cord :
          leather.clone().multiplyScalar(0.73 + 0.044 * k + 0.055 * cos(j * 3.2))
        tri(a, c, b, face)
        tri(b, c, d, face)
        tri(b, c, a, dark)
        tri(d, c, b, dark)
        if (j === 0 || j === -8 || j === 7)
          trunk(...a, 0.015, 0.015, c[1] - a[1], 0x5e371f, 4, 0, c[0] - a[0], c[2] - a[2])
        if (k === 1 && j % 3 === 0) rock(...a, 0.17, 0.15, 0.19, 0x76604a)
      }
    }
    return pitch.finish(bake('Hunting lean-to', forest))
  }
  landscape(ground, trees, camps, height, grain, huts, rocks, metre)
  const water = earth
    ? new T.PlaneGeometry(bounds.x * 2, bounds.z * 2)
    : new T.PlaneGeometry(12000, 12000, 1, 1)
  if (earth) scene.background = new T.Color(0x102430)
  water.rotateX(-PI / 2)
  const size = 1024,
    span = 2 * bounds.x + 32,
    field = new Uint8Array(size * size)
  for (let z = 0; z < size; z++)
    for (let x = 0; x < size; x++) {
      const u = ((x + 0.5) / size - 0.5) * span
      const v = ((z + 0.5) / size - 0.5) * span
      const fade = clamp(1 - Math.max(Math.abs(u) - bounds.x, Math.abs(v) - bounds.z) / 13)
      field[z * size + x] = 255 * clamp(1 + height(u, v) / 6.4) * fade
    }
  const map = new T.DataTexture(field, size, size, T.RedFormat)
  // The water shader also samples a coarse mip to measure shore exposure.
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  const uniforms = {
    time: { value: 0 },
    day: { value: 1 },
    rain: { value: 0 },
    coast: { value: map },
    grain: { value: grain },
  }
  const ocean = new T.Mesh(water, sea(uniforms, span))
  scene.add(ocean)
  if (!earth) sky(scene, uniforms)
  return { ground, uniforms, forest, huts, height, trees, rocks, layout, leanTo }
}
