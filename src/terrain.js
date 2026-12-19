import { shelters, shelterCount } from './staging.js'
import * as T from 'three'
import { clamp, height as elevation, rand, dist, bounds } from './island.js'

const { sin, cos, abs, PI } = Math
const TAU = 2 * PI
export function island(scene, camps, earth) {
  const state = { seed: 511 },
    r = () => rand(state),
    color = (c) => new T.Color(c)
  const pos = [],
    rgb = []
  function tri(a, b, c, tint) {
    pos.push(...a, ...b, ...c)
    const { r, g, b: blue } = tint
    for (let i = 0; i < 3; i++) rgb.push(r, g, blue)
  }
  const bake = (name) => {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    geometry.computeVertexNormals()
    const mesh = new T.Mesh(
      geometry,
      new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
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
    const x = a[0],
      z = a[2]
    const slope = Math.max(abs(a[1] - b[1]), abs(b[1] - c[1]), abs(c[1] - a[1]))
    const v = sin(x * 0.25) * cos(z * 0.2) + sin(x * 0.46 + z * 0.37) * 0.3 + sin(z * 0.59) * 0.4
    let tint = color(0x75aa5e).lerp(color(0xc0c664), clamp(0.27 + 0.5 * v + 0.16 * r()))
    if (y < 0.75 + r() * 0.24) tint = color(y < 0.18 ? 0xffe6aa : 0xe9c889)
    if (slope > 1.0 || y > 6 + v) tint = color(0x716966).lerp(color(0xa19783), r() * 0.69)
    if (y > 11.2 + v + 1.6 * r() - (0.32 * x) / 10 && slope < 2.6) tint = color(0xf3f6f7)
    const d = Math.min(...camps.map((k) => Math.hypot(x - k.x, z - k.z)))
    if (d < 5.45 + r()) tint.lerp(color(0xd69b59), 0.74)
    tri(a, b, c, tint.multiplyScalar(0.94 + r() * 0.12))
  }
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
  const trees = []
  for (let i = 0; i < 10700; i++) {
    const x = (2 * r() - 1) * bounds.x,
      z = (2 * r() - 1) * bounds.z,
      y = height(x, z)
    if (y < 0.12 || camps.some((c) => dist(c, { x, z }) < 8)) continue
    if (y < 1.17 || y > 6.8 || r() < 0.21) {
      const k = (y < 1.17 ? 0.55 : 1.04) * (0.13 + r() ** 3)
      rock(x, y - 0.07, z, k * 1.24, k * 0.95, k, [0x948878, 0x776b62, 0xa7a291, 0x716d65][i % 4])
      continue
    }
    const cover = sin(x * 0.29 + z * 0.06) * cos(z * 0.37) + 0.33 * cos(x * 0.64 + z * 0.66)
    if (cover < 0.1 && r() > 0.09) continue
    const h = (1.15 + 2.55 * r()) * (y > 5 ? 0.72 : 1)
    trunk(x, y - 0.45, z, h * 0.076, h * 0.042, h * 0.72, 0x6d4527, 5)
    if (y > 3.1 || z < -6 || r() < 0.42) {
      const a = r() * 4,
        b = color(0x135b49).lerp(color(0x4c883e), r() * 0.86)
      trees.push({ x, y, z, h, c: b, pine: true })
      for (let j = 0; j < 3; j++)
        trunk(
          x,
          y + h * (0.25 + j * 0.21),
          z,
          h * (0.35 - j * 0.055),
          0,
          h * 0.53,
          b.clone().multiplyScalar(0.78 + j * 0.35),
          6,
          a + j * 0.4,
        )
    } else {
      const c = color(0x267451).lerp(color(0x98b83b), r())
      if (r() < 0.1) c.set(0xd99637)
      trees.push({ x, y, z, h, c, pine: false })
      rock(x, y + h * 0.68, z, h * 0.41, h * 0.43, h * 0.39, c, treeShapes)
      rock(
        x + h * 0.24,
        y + h * 0.62,
        z + h * 0.22,
        h * 0.29,
        h * 0.31,
        h * 0.29,
        c.clone().multiplyScalar(1.05),
      )
    }
  }
  for (let i = 0; i < 12000; i++) {
    const x = (2 * r() - 1) * bounds.x,
      z = (2 * r() - 1) * bounds.z,
      y = height(x, z)
    if (y < 0.92 || y > 5 || camps.some((c) => dist(c, { x, z }) < 4)) continue
    const k = 0.095 + r() * 0.205
    const base = [0x8bad36, 0xcac049, 0x548744, 0x6f9834][i % 4]
    for (let j = 0; j < 5; j++) {
      const a = i * 2.399 + j * 1.24,
        dx = k * sin(a),
        dz = k * cos(a)
      const u = x + dx * 0.53,
        v = z + dz * 0.53,
        h = y + k * (1.09 + 0.55 * sin(a * 3.1))
      const A = [u + 0.26 * dz, y - 0.095, v - 0.26 * dx],
        B = [u - 0.26 * dz, y - 0.095, v + 0.26 * dx],
        C = [u + 0.73 * dx, h, v + 0.73 * dz]
      tri(A, B, C, color(base).multiplyScalar(0.7 + 0.07 * j))
      tri(C, B, A, color(base))
    }
  }
  const forest = bake('Forest')
  const plans = new Map()
  function layout(c) {
    const key = c.x + ',' + c.z
    if (!plans.has(key)) plans.set(key, shelters(c, height))
    return plans.get(key)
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
      const size = 1.09 + r() * 0.08
      const cover = color([0xc89359, 0x9c6139, 0xc79969, 0xb87943][(i + Math.abs(Math.round(c.x))) % 4])
      // A sloping hide windbreak faces the hearth. The poles and stone
      // weights share the roof's outline and follow the local relief.
      const rise = size * (1.95 + r() * 0.62)
      const top = [x + 0.24 * sin(a), y + rise, z + 0.24 * cos(a)]
      const hem = (j) => {
        const angle = a + PI + (j * TAU) / 12
        const u = x + sin(angle) * 1.62 * size,
          v = z + cos(angle) * 1.62 * size
        return [u, Math.min(y + 0.18, height(u, v)) - 0.08, v]
      }
      const seam = (j, t, extra = 0) => {
        const b = hem(j)
        return b.map((v, k) => v * (1 - t) + top[k] * t + (k === 1 ? 0 : (v - top[k]) * extra))
      }
      // Fur mats follow the sleeping lanes. Keep the entrance open.
      for (let j = -1; j <= 1; j++) {
        const u = x + j * 0.605 * cos(a),
          v = z - j * 0.605 * sin(a)
        for (let l = -4; l <= 4; l++) {
          const X = u + l * 0.206 * sin(a),
            Z = v + l * 0.206 * cos(a)
          rock(X, height(X, Z) + 0.047, Z, 0.325, 0.075, 0.32, j === 0 ? 0x936341 : 0x68422b)
        }
      }
      for (let j = 0; j < 12; j++) {
        const start = j === 0 || j === 11 ? 0.56 : 0
        const A = seam(j, start),
          B = seam(j + 1, start)
        tri(A, B, top, cover.clone().multiplyScalar(0.85 + 0.07 * ((j + i) % 4)))
        tri(top, B, A, color(0x513524))
        const P = seam(j, 0.61, 0.009),
          Q = seam(j + 1, 0.61, 0.009)
        const R = seam(j, 0.71, 0.009),
          S = seam(j + 1, 0.71, 0.009)
        tri(P, Q, R, color(hue))
        tri(R, Q, S, color(hue))
        if (i % 2 === 0)
          tri(seam(j, 0.59, 0.012), seam(j + 1, 0.59, 0.012), seam(j + 1, 0.51, 0.012), color(0xe5be81))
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
      const roof = bake('Hide shelter')
      roof.material.dispose()
      roof.material = forest.material
      group.add(roof)
    }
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
      trunk(c.x + u, base + 0.077, c.z + v, 0.123, 0.093, 0.327, 0x492c20, 6, i, -1.67 * u, -1.67 * v)
    }
    for (let i = 0; i < 90; i++) {
      const a = i * 2.39,
        d = 1 + r() * 5.28,
        u = c.x + sin(a) * d,
        v = c.z + cos(a) * d
      const size = 0.041 + r() * 0.081
      rock(u, height(u, v) + 0.008, v, size * 1.33, size * 0.48, size, i % 2 ? 0xb67e50 : 0xd9ae79)
    }
    for (const off of [-2.7, 2.7]) {
      trunk(c.x + off, base - 0.25, c.z - 0.8, 0.12, 0.08, 3.75, 0x633520, 6)
      trunk(c.x + off, base + 3.25, c.z - 0.8, 0.13, 0, 0.52, 0xe7d59d, 5)
      for (let i = 0; i < 4; i++)
        trunk(c.x + off, base + 1.77 + i * 0.32, c.z - 0.8, 0.15, 0.15, 0.26, i % 2 ? hue : 0xeee1bb, 6)
    }
    const hearth = bake('Hearth')
    hearth.material.dispose()
    hearth.material = forest.material
    group.add(hearth)
    group.visible = false
    group.populate = (size) => {
      const n = Math.min(plan.length, shelterCount(size))
      while (group.children.length <= n) addRoof(group.children.length - 1)
      for (let i = 1; i < group.children.length; i++) group.children[i].visible = i <= n
    }
    return group
  })
  const water = earth
    ? new T.PlaneGeometry(bounds.x * 2, bounds.z * 2)
    : new T.PlaneGeometry(12000, 12000, 1, 1)
  if (earth) scene.background = new T.Color(0x102430)
  water.rotateX(-PI / 2)
  const size = 512,
    span = 2 * bounds.x + 16,
    field = new Uint8Array(size * size)
  for (let z = 0; z < size; z++)
    for (let x = 0; x < size; x++)
      field[z * size + x] =
        255 * clamp(1 + height(((x + 0.5) / size - 0.5) * span, ((z + 0.5) / size - 0.5) * span) / 7.5)
  const map = new T.DataTexture(field, size, size, T.RedFormat)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  const uniforms = { time: { value: 0 }, day: { value: 1 }, coast: { value: map } }
  const ocean = new T.Mesh(
    water,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec2 p;
  void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;uniform float time,day;uniform sampler2D coast;
  float hash(vec2 v){return fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453);}
  float noise(vec2 v){
   vec2 i=floor(v);vec2 f=fract(v);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  void main(){
   float d=texture2D(coast,p/${span}.+.5).r;
   float n=noise(p*vec2(.64,3.1)+time*.22);
   float t=d+.038*n+.015*sin(p.x*3.+time);
   vec3 col=mix(vec3(.016,.11,.21),vec3(.025,.39,.52),(1.-smoothstep(60.,190.,length(p*vec2(.88,1.12))))+.075*noise(p*.24));
   col=mix(col,vec3(.04,.64,.68),smoothstep(.0,.68,t));
   col=mix(col,vec3(.44,.84,.77),smoothstep(.64,1.,t));
   col+=vec3(.42,.27,.19)*(1.-smoothstep(.009,.027,abs(t-.96-.015*sin(time*1.7))));
   col+=vec3(.26,.26,.23)*(1.-smoothstep(.004,.016,abs(t-.865-.027*sin(time*1.47))));
   col+=.048*(n-.5)+.038*noise(p*vec2(.25,1.2)-time*.12);
   col+=smoothstep(.85,.98,n)*.13;
   float view=length(cameraPosition-vec3(p.x,0.,p.y));
   float nearWater=1.-smoothstep(15.,75.,view);
   vec2 drift=p*vec2(2.2,8.)+vec2(time*.31,time*.91);
   float rip=noise(drift+1.86*noise(p*1.3-time*.29))+.49*noise(drift*1.82-time*.63);
   vec3 blue=mix(vec3(.016,.16,.245),vec3(.11,.55,.49),smoothstep(.56,1.,d));
   blue=mix(blue,vec3(.52,.63,.40),smoothstep(.93,1.,d)*.58);
   float foam=smoothstep(.83,1.,d)*smoothstep(.81,1.05,rip);
   blue+=vec3(.9,.95,1.)*(.44*foam+.49*smoothstep(1.09,1.31,rip));
   blue+=vec3(.14,.28,.26)*(.44*sin(30.*d+time+3.*n)+.28*rip);
   col=mix(col,blue,nearWater);
   col*=mix(vec3(.26,.38,.55),vec3(1.),day);
   gl_FragColor=vec4(col,1.);
  }`,
    }),
  )
  scene.add(ocean)
  return { ground, uniforms, forest, huts, height, trees, layout }
}
