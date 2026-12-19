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
    for (let n = 0; n < 245; n++) {
      const x = (i + r()) * size,
        z = (j + r()) * size,
        y = height(x, z)
      if (y < 0.075 || y > 6.5) continue
      const field = sin(x * 1.46 + cos(3 * z)) + cos(z * 2.9 + x * 0.9) + 0.65 * sin(z * 0.7 - x * 0.87)
      const tint = Math.floor(r() * 6)
      const rocky = y < 0.86 || y > 5 || Math.abs(height(x + 0.2, z) - y) > 0.12
      if (rocky || r() < 0.095) {
        if (!rocky || r() < 0.4) {
          const k = 0.017 + 0.085 * r() ** 3
          crown(x, y + 0.005, z, k, k * 0.62, pebble[n % 4])
        }
        continue
      }
      if (r() > 0.63 + 0.29 * field) continue
      const c = swatches[tint]
      const h = (0.08 + 0.18 * r()) * (1 + 0.18 * field)
      const flower = field > 1.3 && r() < 0.14
      for (let k = 0; k < 7; k++) {
        const a = k * 2.399 + n,
          dx = sin(a),
          dz = cos(a),
          width = 0.014 + 0.018 * r()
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

// Break up the broad facets of the terrain with pigment at three scales.
export function soil(material) {
  const random = { seed: 0x88711 }
  const pixels = Uint8Array.from({ length: 256 * 256 }, () => rand(random) * 256)
  const grain = new T.DataTexture(pixels, 256, 256, T.RedFormat)
  grain.magFilter = T.LinearFilter
  grain.minFilter = T.LinearMipmapLinearFilter
  grain.generateMipmaps = true
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.needsUpdate = true
  material.onBeforeCompile = (s) => {
    s.uniforms.grain = { value: grain }
    s.vertexShader =
      'varying vec3 land;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nland=position;')
    s.fragmentShader =
      'varying vec3 land;uniform sampler2D grain;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 uv=land.xz;
      float blot=texture2D(grain,uv*.007).r;
      float moss=texture2D(grain,uv*.041).r;
      float grit=texture2D(grain,uv*.195).r;
      float noise=.48*blot+.33*moss+.19*grit;
      diffuseColor.rgb*=mix(vec3(.38,.51,.51),vec3(1.37,1.18,1.03),noise);
      diffuseColor.rgb*=.91+.21*grit;
      diffuseColor.rgb+=vec3(.058,.034,.01)*smoothstep(.72,.89,moss+.16*grit);
    `,
      )
  }
  material.addEventListener('dispose', () => grain.dispose())
}
