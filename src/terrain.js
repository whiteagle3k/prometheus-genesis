import * as T from 'three'
import { clamp, height, rand, dist, sources, bounds } from './island.js'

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
  let prev
  for (let z = -bounds.z; z <= bounds.z; z++) {
    const row = []
    for (let x = -bounds.x; x <= bounds.x; x++) {
      const u = x + (earth ? 0 : r() * 0.13),
        v = z + (earth ? 0 : r() * 0.13)
      const pt = [u, height(u, v), v],
        i = row.length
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
  for (let i = 0; i < 10700; i++) {
    const x = (2 * r() - 1) * bounds.x,
      z = (2 * r() - 1) * bounds.z,
      y = height(x, z)
    if (
      y < 0.12 ||
      camps.some((c) => dist(c, { x, z }) < 8) ||
      sources.some((c) => dist(c, { x, z }) < 2.2)
    )
      continue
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
    const k = 0.08 + r() * 0.17
    trunk(
      x,
      y - 0.17,
      z,
      k,
      0,
      k * 2.15,
      [0x8bad36, 0xcac049, 0x548744, 0x6f9834][i % 4],
      4,
      0,
      k * 0.46,
    )
  }
  const forest = bake('Forest')
  const huts = camps.map((c) => {
    const hue = 0x9d5033,
      base = height(c.x, c.z)
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 5 + 1.18,
        x = c.x + sin(a) * 5.05,
        z = c.z + cos(a) * 4.7,
        y = height(x, z)
      const size = 0.84 + r() * 0.24
      trunk(x, y - 0.19, z, 1.66 * size, 0.17, 2.4 * size, i % 2 ? 0xc2874d : 0xe6b975, 9, a)
      trunk(x, y + size * 1.37, z, 0.71 * size, 0.56 * size, 0.23 * size, hue, 9, a)
      for (let j = 0; j < 4; j++) {
        const u = sin(a + (j * PI) / 2) * 1.58 * size,
          v = cos(a + (j * PI) / 2) * 1.58 * size
        trunk(x + u, y - 0.18, z + v, 0.065, 0.038, 3.04 * size, 0x60351f, 5, 0, -u * 1.2, -v * 1.2)
      }
      rock(
        x - sin(a) * 1.21 * size,
        y + 0.26,
        z - cos(a) * 1.21 * size,
        0.49 * size,
        0.89 * size,
        0.49 * size,
        0x422c21,
      )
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
    for (const off of [-2.7, 2.7]) {
      trunk(c.x + off, base - 0.25, c.z - 0.8, 0.12, 0.08, 3.75, 0x633520, 6)
      trunk(c.x + off, base + 3.25, c.z - 0.8, 0.13, 0, 0.52, 0xe7d59d, 5)
      for (let i = 0; i < 4; i++)
        trunk(c.x + off, base + 1.77 + i * 0.32, c.z - 0.8, 0.15, 0.15, 0.26, i % 2 ? hue : 0xeee1bb, 6)
    }
    const hut = bake('Shelters')
    hut.material = forest.material
    hut.visible = false
    return hut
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
   col*=mix(vec3(.26,.38,.55),vec3(1.),day);
   gl_FragColor=vec4(col,1.);
  }`,
    }),
  )
  scene.add(ocean)
  return { ground, uniforms, forest, huts }
}
