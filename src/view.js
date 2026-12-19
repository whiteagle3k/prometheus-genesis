import * as T from 'three'
import { forecast } from './observation.js'
import { zoneFor } from './scenarios.js'
import { island } from './terrain.js'
import { clamp, sources, height, rand, bounds, scale as terrainScale } from './island.js'
import { age, season } from './world.js'
const { cos, sin, PI } = Math
export function view(canvas, onSelect, onPan, sites, earth = false) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.15, 3600)
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const hemi = new T.HemisphereLight(0xfff9ee, 0x93a39f, 1.7)
  const sun = new T.DirectionalLight(0xffebce, 2.1)
  sun.position.set(-92, 138, 68)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, {
    left: -144,
    right: 144,
    top: 136,
    bottom: -136,
    near: 1,
    far: 340,
  })
  sun.shadow.normalBias = 0.09
  sun.shadow.bias = -0.0002
  scene.add(hemi, sun)
  const { ground, uniforms, forest, huts } = island(scene, sites, earth)
  let camps = []
  // Fade obstructing trees and shelters along the line of sight to a tracked person.
  const tracking = { value: new T.Vector3() },
    cut = { value: 0 }
  forest.material.onBeforeCompile = (shader) => {
    shader.uniforms.tracked = tracking
    shader.uniforms.cut = cut
    shader.vertexShader =
      'varying vec3 surface;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n surface=position;',
      )
    shader.fragmentShader =
      'varying vec3 surface;uniform vec3 tracked;uniform float cut;\n' +
      shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `
   #include <clipping_planes_fragment>
   if(cut>0.){
    vec3 dir=normalize(cameraPosition-tracked);
    float t=dot(surface-tracked,dir);
    float radius=length(surface-tracked-t*dir);
    if(t>-.25*cut && radius<1.68*cut)discard;
   }`,
      )
  }
  const material = new T.MeshLambertMaterial({ flatShading: true })
  const glow = new T.MeshBasicMaterial()
  const transform = new T.Object3D(),
    tint = new T.Color()
  const cube = new T.BoxGeometry(),
    ball = new T.IcosahedronGeometry(0.5),
    cone = new T.ConeGeometry(0.5, 1, 6)
  const mesh = (g, count, mat = material) => {
    const m = new T.InstancedMesh(g, mat, count)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.frustumCulled = false
    m.count = 0
    scene.add(m)
    return m
  }
  const body = mesh(cube, 10500),
    round = mesh(ball, 11000),
    light = mesh(ball, 350, glow),
    point = mesh(cone, 1800)
  const smoke = mesh(
    ball,
    12 * sites.length,
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.22, depthWrite: false }),
  )
  const shadow = mesh(
    new T.CircleGeometry(0.5, 10).rotateX(-PI / 2),
    1200,
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.27, depthWrite: false }),
  )
  const meshes = [body, round, light, point, smoke, shadow]
  function put(m, x, y, z, w, h, d, c, a = 0, b = 0, f = 0) {
    transform.position.set(x, y, z)
    transform.rotation.set(b, a, f, 'YXZ')
    transform.scale.set(w, h, d)
    transform.updateMatrix()
    m.setMatrixAt(m.count, transform.matrix)
    m.setColorAt(m.count++, tint.set(c))
  }
  const ring = new T.Mesh(
    new T.RingGeometry(0.72, 0.79, 48).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ color: 0xffdd89, depthTest: true, transparent: true, opacity: 0.95 }),
  )
  ring.renderOrder = 9
  scene.add(ring)
  const halos = []
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 96
  const ctx = sprite.getContext('2d'),
    g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  g.addColorStop(0, '#fff')
  g.addColorStop(0.24, '#ffffff95')
  g.addColorStop(1, '#ffffff00')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 96, 96)
  const texture = new T.CanvasTexture(sprite)
  for (let i = 0; i < sites.length + sources.length; i++) {
    const h = new T.Sprite(
      new T.SpriteMaterial({
        map: texture,
        blending: T.AdditiveBlending,
        depthWrite: false,
        color: i < sites.length ? 0xff7c28 : 0xbb81ff,
      }),
    )
    scene.add(h)
    halos.push(h)
  }
  const prev = new WeakMap(),
    screen = new T.Vector3(),
    clickable = []
  function before(w) {
    for (const p of [...w.people, ...w.animals]) if (!p.died) prev.set(p, [p.x, p.z])
  }
  // A clash resolves in one map cell. Leave space between the two figures in the close-up.
  const duels = new Map()
  // Resolve a shared target cell into separate work positions in the close-up.
  const stations = new Map()
  function workGroup(w, selected) {
    stations.clear()
    const lead = w.people[selected]
    if (!lead || lead.died || lead.work?.at !== w.time || !['wood', 'hunt'].includes(lead.action))
      return
    const others = w.people.filter(
      (p) =>
        p !== lead &&
        !p.died &&
        p.action === lead.action &&
        p.work?.at === w.time &&
        p.work.uid === lead.work.uid,
    )
    const group = [lead, ...others]
    const radius = lead.action === 'hunt' ? 1.97 : Math.max(1.05, group.length * 0.2)
    for (const [i, p] of group.entries()) {
      const a = PI / 2 + (2 * PI * i) / group.length
      stations.set(p, { a, dx: -radius * sin(a), dz: -radius * cos(a) })
    }
  }
  let tracks,
    frameWorld,
    frameHour,
    gesture = 0
  function position(p, t) {
    const b = prev.get(p),
      next = tracks?.get(p)
    let x = tracks ? p.x + ((next?.x ?? p.x) - p.x) * t : b ? b[0] + (p.x - b[0]) * t : p.x
    let z = tracks ? p.z + ((next?.z ?? p.z) - p.z) * t : b ? b[1] + (p.z - b[1]) * t : p.z
    // Camp interiors are abstract cells. Draw occupants around the fire and shelters.
    for (const c of camps) {
      if (Math.abs(x - c.x) > 8 || Math.abs(z - c.z) > 8) continue
      for (let j = -1; j < 4; j++) {
        const a = (j * 2 * PI) / 5 + 1.18
        const u = c.x + (j < 0 ? 0 : sin(a) * 5.05),
          v = c.z + (j < 0 ? 0 : cos(a) * 4.7)
        const d = Math.hypot(x - u, z - v),
          r = j < 0 ? 1.54 : 1.75
        if (d < r) {
          const angle = d < 0.02 ? (p.id || 0) * 2.399 : Math.atan2(x - u, z - v)
          x = u + sin(angle) * r
          z = v + cos(angle) * r
        }
      }
    }
    const station = stations.get(p)
    if (station) {
      const blend = tracks ? t : 0
      x += station.dx * (1 - blend)
      z += station.dz * (1 - blend)
    }
    x += (duels.get(p.id) || 0) * 0.93
    return [
      x,
      z,
      tracks ? Math.min(1, next?.d ?? 0) : b ? Math.min(1, Math.hypot(b[0] - p.x, b[1] - p.z)) : 0,
    ]
  }
  function project(x, y, z) {
    screen.set(x, y, z).project(camera)
    return [
      ((1 + screen.x) * innerWidth) / 2,
      ((1 - screen.y) * innerHeight) / 2,
      screen.z < 1 && screen.z > 0,
    ]
  }
  function model(x, y, z, a, k) {
    const s = sin(a) * k,
      c = cos(a) * k
    return (m, u, v, f, w, h, d, col, tilt = 0, roll = 0) =>
      put(m, x + u * c + f * s, y + v * k, z - u * s + f * c, w * k, h * k, d * k, col, a, tilt, roll)
  }
  function human(p, w, t, select) {
    const [x, z, v] = position(p, t),
      y = height(x, z) + 0.035
    const k = p.body
        ? Math.max(0.39, (1.09 * p.body.height) / 163)
        : 0.48 + 0.61 * clamp(age(w, p) / 16),
      step = (tracks ? sin(gesture * 6 + p.id) : sin(t * PI * 4)) * v
    const working = p.work?.at === w.time && p.work.action === p.action
    const wood = working && p.action === 'wood'
    const stalk = working && p.action === 'hunt'
    const swing = 0.5 + 0.5 * sin(gesture * 3 + p.id)
    const target = p.decision?.at === w.time ? p.decision.target : null
    const facing =
      stations.get(p)?.a ??
      (target && stalk ? Math.atan2(target.x - p.x, target.z - p.z) : wood ? PI / 2 : p.angle)
    const skin = [0xb96d40, 0xcd8758, 0x9b5938, 0xd18c60][p.id % 4],
      hair = [0x261815, 0x4b2b1d, 0x38211c][p.id % 3]
    const band = w.tribes[p.tribe].color,
      coat = tint.set(band).multiplyScalar(0.28).getHex()
    const base = model(x, y, z, duels.has(p.id) ? (-duels.get(p.id) * PI) / 2 : facing, k)
    const resting = p.action === 'sleep' && v < 0.05
    const part = resting
      ? (m, u, h, f, w, l, d, c, tilt = 0, roll = 0) => {
          if (m === shadow) base(m, u, h, f, w, l, 2, c)
          else base(m, u, 0.34 - f, h - 0.85, w, l, d, c, PI / 2 + tilt, roll)
        }
      : base
    part(shadow, 0, 0.03, 0, 1.04, 1, 0.73, 0x251915)
    const [sx, sy, visible] = project(x, y + k, z)
    if (visible) clickable.push([sx, sy, p.id])
    if (select) {
      ring.position.set(x, y + 0.045, z)
      ring.visible = true
    }
    if (distance > 75 && !select) {
      part(body, 0, 0.42, 0, 0.41, 0.78, 0.28, 0x523726)
      part(round, 0, 0.93, 0, 0.81, 0.94, 0.66, coat)
      part(round, 0, 1.51, 0, 0.57, 0.65, 0.56, hair)
      part(body, 0, 1.52, 0, 0.58, 0.13, 0.58, band)
      return
    }
    for (const j of [-1, 1]) {
      part(body, 0.14 * j, 0.4, step * j * 0.14, 0.19, 0.68, 0.22, skin, step * j * 0.43)
      part(body, 0.14 * j, 0.11, 0.08 + step * j * 0.25, 0.22, 0.23, 0.33, 0x513020)
      if (wood || stalk) {
        const lift = wood ? 0.36 + 1.35 * swing : 1.04 + 0.12 * swing
        const reach = wood ? 0.32 : 0.25
        const y = 1.21 - reach * cos(lift),
          f = 0.07 + reach * sin(lift)
        part(body, 0.31 * j, y, f, 0.18, 2 * reach, 0.18, skin, -lift)
        part(round, 0.31 * j, 2 * y - 1.21, 2 * f - 0.07, 0.2, 0.23, 0.22, skin)
        if (wood && j === 1) {
          part(point, 0.31, 2 * y - 1.21, 2 * f + 0.06, 0.27, 0.4, 0.14, 0x93908a, -lift)
          part(body, 0, 0.2, 0.76, 1.52, 0.18, 0.2, 0x704126, 0, 0.06)
        }
      } else
        part(body, 0.34 * j, 0.98, -step * j * 0.1, 0.17, 0.57, 0.17, skin, -step * j * 0.45, -j * 0.14)
    }
    part(round, 0, 0.98, 0, 0.83 + 0.08 * p.ancestry, 0.94, 0.62 + 0.05 * p.ancestry, coat)
    part(point, 0, 0.77, 0, 0.85, 0.82, 0.74, 0x79502f)
    part(body, 0, 0.85, 0, 0.62, 0.105, 0.48, band)
    part(round, 0, 1.26, 0, 0.91, 0.39, 0.61, 0xaf794a)
    part(round, 0, 1.54, 0, 0.59, 0.65, 0.57, skin)
    part(round, 0, 1.71, -0.045, 0.65, 0.49, 0.59, hair)
    part(body, 0, 1.61, 0.012, 0.56, 0.076, 0.55, band)
    if (p.sex) part(round, 0, 1.46, -0.21, 0.58, 0.65, 0.29, hair)
    else if (age(w, p) > 17) part(round, 0, 1.36, 0.127, 0.48, 0.36, 0.38, hair)
    for (const j of [-1, 1]) part(body, 0.112 * j, 1.53, 0.252, 0.058, 0.06, 0.044, 0x241815)
    if (age(w, p) >= 12 && p.skills.spear > 0.08 && !p.load && !resting && !wood) {
      const tilt =
        p.action === 'hunt' || p.action === 'fish' || p.action === 'attack'
          ? stalk
            ? 1.68 + 0.07 * swing
            : 0.85 + 0.38 * sin(t * PI)
          : 0.16
      const side = stalk ? 0.31 : 0.44,
        lift = 1.04 + 0.12 * swing
      const grip = stalk ? 1.21 - 0.5 * cos(lift) : 1.09,
        forward = stalk ? 0.07 + 0.5 * sin(lift) : 0.21
      part(body, side, grip, forward, 0.05, 2.23, 0.05, 0x673e24, tilt)
      part(
        point,
        side,
        grip + 1.24 * cos(tilt),
        forward + 1.24 * sin(tilt),
        0.17,
        0.39,
        0.16,
        0xcacccd,
        tilt,
      )
    }
    if (p.lit > w.time || p.ember)
      part(light, 0.48, 1.05, 0, 0.33, 0.4, 0.33, p.ember ? 0xff8024 : 0xfedfff)
    if (p.cargo === 'wood')
      for (let j = 0; j < 3; j++)
        part(body, 0, 0.82 + j * 0.17, -0.41, 1.05, 0.16, 0.16, 0x704126, 0, 0.24)
    else if (p.load && !p.ember)
      part(
        round,
        0,
        0.97,
        -0.36,
        0.56,
        0.62,
        0.41,
        p.load < 0 ? 0x537993 : p.cargo === 'meat' ? 0x9a4531 : 0xc58542,
      )
  }
  function animal(a, t, time) {
    if (a.dead) return
    const [x, z, v] = position(a, t),
      k = a.kind
    const growth = clamp((time - a.born) / a.maturity)
    const size = (k === 9 ? 0.81 : 1) * a.profile.scale * a.body * (0.46 + 0.54 * Math.sqrt(growth))
    const step = (tracks ? sin(gesture * 6 + a.uid) : sin(4 * PI * t)) * v
    const part = model(x, height(x, z), z, a.angle, size)
    const fur = [
      0xb56837, 0x684437, 0xdbbc91, 0x593224, 0xd1bb93, 0x865938, 0xd87028, 0x72787a, 0x65402d,
      0x867b73,
    ][k]
    const [sx, sy, visible] = project(x, height(x, z) + size, z)
    if (visible) clickable.push([sx, sy, 'wild:' + a.uid])
    if (following === 'wild:' + a.uid) {
      ring.position.set(x, height(x, z) + 0.07, z)
      ring.scale.setScalar(Math.max(0.68, size * 1.35))
      ring.visible = true
    }
    part(shadow, 0, 0.04, 0, 1.14, 1, k === 9 ? 2.45 : 1.9, 0x251915)
    const detailed = distance < 100 || k === 9
    if (k === 9) {
      // Straight-tusked elephant, with a domed skull, rounded ears and articulated trunk.
      const ivory = 0xffe6bd
      part(round, 0, 0.97, 0, 1.25, 1.24, 2.1, fur)
      part(round, 0, 1.29, 0.83, 1.01, 1.05, 1.02, 0x988a7c)
      for (const j of [-1, 1]) {
        part(round, j * 0.49, 1.24, 0.71, 0.37, 0.87, 0.79, 0x756962, 0, j * 0.22)
        part(round, j * 0.29, 1.34, 1.18, 0.076, 0.085, 0.076, 0x181416)
        for (const f of [-1, 1])
          part(
            body,
            j * 0.3,
            0.435,
            f * 0.53 + step * j * f * 0.065,
            0.29,
            0.88,
            0.34,
            fur,
            step * j * f * 0.14,
          )
        if (growth > 0.24) {
          const len = 0.38 + 0.84 * growth
          part(body, j * 0.255, 0.99, 1.16 + len * 0.34, 0.075, 0.078, len * 0.79, ivory, 0.23)
          part(body, j * 0.255, 0.9, 1.16 + len * 0.81, 0.05, 0.058, len * 0.28, ivory, -0.07)
        }
      }
      for (let i = 0; i < 6; i++)
        part(
          round,
          0.035 * i * sin(5 * t),
          1.25 - i * 0.163,
          1.29 + 0.02 * i * i,
          0.31 - 0.025 * i,
          0.39 - 0.02 * i,
          0.3 - 0.022 * i,
          0x908176,
        )
      return
    }
    const neck = k === 0 || k === 5
    const bulk = k === 3 || k === 8
    part(round, 0, 0.82, 0, bulk ? 1.12 : 0.84, bulk ? 1.06 : 0.83, 1.55, fur)
    if (bulk) part(round, 0, 1.01, 0.38, 1.05, 1.02, 1.02, k === 3 ? 0x3f261e : fur)
    part(round, 0, neck ? 1.19 : 0.93, 0.61, 0.57, neck ? 1.03 : 0.7, 0.68, fur, 0.32)
    part(round, 0, neck ? 1.64 : 1.04, 0.93, bulk ? 0.8 : 0.54, bulk ? 0.72 : 0.53, 0.74, fur)
    if (k === 6 || k === 7) part(round, 0, 0.66, -0.91, 0.37, 0.4, 0.96, fur, -0.45)
    if (!detailed) return
    part(round, 0, neck ? 1.57 : 1, 1.2, 0.29, 0.26, 0.28, 0x3e291b)
    for (const j of [-1, 1]) {
      for (const f of [-1, 1])
        part(
          body,
          j * (bulk ? 0.27 : 0.205),
          0.36,
          f * 0.42,
          bulk ? 0.21 : 0.14,
          0.72,
          bulk ? 0.21 : 0.16,
          0x473325,
          step * j * f * 0.45,
        )
      part(round, j * (bulk ? 0.245 : 0.164), neck ? 1.69 : 1.1, 1.15, 0.073, 0.081, 0.08, 0x28201b)
      part(
        k === 8 ? round : point,
        j * (bulk ? 0.27 : 0.16),
        neck ? 1.93 : 1.32,
        0.79,
        0.18,
        k === 2 ? 0.73 : 0.3,
        0.27,
        fur,
        0,
        -j * 0.38,
      )
      if (neck && !a.sex && growth >= 0.7) {
        part(body, j * 0.32, 2.1, 0.81, 0.065, 0.69, 0.07, 0xe8c898, 0, -j * 0.57)
        part(body, j * 0.31, 2.29, 0.81, 0.055, 0.33, 0.06, 0xe8c898, 0, j * 0.06)
      }
      if (k === 3 || k === 4)
        part(
          point,
          j * (k === 3 ? 0.46 : 0.19),
          1.39,
          0.84,
          0.126,
          k === 4 ? 0.72 : 0.37,
          0.14,
          0xe6d5aa,
          -0.55,
          -j * 0.42,
        )
      if (k === 1) part(point, j * 0.14, 0.99, 1.26, 0.084, 0.2, 0.08, 0xf5dfb9, 0.59, -j * 0.49)
    }
  }
  const random = { seed: 876 }
  const drops = Array.from({ length: 450 }, () => [
    (2 * rand(random) - 1) * bounds.x,
    (2 * rand(random) - 1) * bounds.z,
    rand(random) * 30,
  ])
  let tx = 0,
    tz = 15,
    x = 0,
    z = 15,
    y = 0,
    angle = 0,
    pitch = 0.79,
    aimAngle = 0,
    aimPitch = 0.79,
    zoom = 148,
    distance = 148,
    following = null
  const overview = () => (terrainScale / 1.42) * Math.max(235, (375 * innerHeight) / innerWidth)
  function home() {
    following = null
    tx = 0
    tz = 15
    zoom = overview()
    aimPitch = 0.79
    aimAngle = 0
  }
  function resize() {
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(1.7, devicePixelRatio))
    renderer.setSize(innerWidth, innerHeight, false)
    if (zoom > 110) zoom = distance = overview()
  }
  resize()
  home()
  distance = zoom
  addEventListener('resize', resize)
  function focus(p, follow = false) {
    tx = p.x
    tz = p.z
    zoom = follow ? 12 : 32
    aimPitch = follow ? 0.47 : 0.74
    if (follow && p.action === 'wood' && p.work) {
      aimAngle = -1.05
      aimPitch = 0.76
    }
    if (follow && p.action === 'hunt' && p.work) {
      aimAngle = 0
      aimPitch = 0.58
    }
    following = follow ? (p.type === 'animal' ? 'wild:' + p.uid : p.id) : null
    if (p.type === 'animal') {
      zoom = Math.max(6.8, (p.kind === 9 ? 10 : 9) * p.profile.scale) * (innerWidth < 700 ? 1.7 : 1)
      if (p.kind === 9) aimPitch = 0.68
    }
  }
  function scale(f) {
    zoom = clamp(zoom * f, 5.3, overview() * 1.34)
  }
  let drag,
    pointers = new Map(),
    pinch
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, e)
    drag = { x: e.clientX, y: e.clientY, moved: false, rotate: e.button === 2 || e.shiftKey }
  }
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, e)
    if (pointers.size === 2) {
      const [a, b] = pointers.values(),
        d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
      if (pinch && d) scale(pinch / d)
      pinch = d
      drag.moved = true
      return
    }
    if (!drag) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (!drag.moved && Math.hypot(dx, dy) < 3) return
    drag.moved = true
    drag.x = e.clientX
    drag.y = e.clientY
    if (drag.rotate || following != null) {
      aimAngle -= dx * 0.006
      aimPitch = clamp(aimPitch + dy * 0.005, 0.26, 1.47)
    } else {
      const f = (0.64 * distance) / innerHeight
      tx = clamp(tx - f * (dx * cos(angle) + (dy * sin(angle)) / sin(pitch)), -bounds.x, bounds.x)
      tz = clamp(tz - f * (-dx * sin(angle) + (dy * cos(angle)) / sin(pitch)), -bounds.z, bounds.z)
      onPan()
    }
  }
  canvas.onpointerup = (e) => {
    pointers.delete(e.pointerId)
    pinch = null
    if (drag && !drag.moved && !drag.rotate) {
      let best = Math.max(10, (innerHeight / distance) * 0.93),
        pick
      for (const [a, b, id] of clickable) {
        const d = Math.hypot(a - e.clientX, b - e.clientY)
        if (d < best) {
          best = d
          pick = id
        }
      }
      if (pick != null) onSelect(pick)
    }
    drag = null
  }
  canvas.onpointercancel = () => {
    drag = null
    pointers.clear()
    pinch = null
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    scale(Math.exp(clamp(e.deltaY * 0.00155, -0.32, 0.32)))
  }
  canvas.ondblclick = (e) => {
    if (following != null) return
    const ray = new T.Raycaster()
    ray.setFromCamera(
      new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2),
      camera,
    )
    const hit = ray.intersectObject(ground)[0]
    if (hit) {
      tx = hit.point.x
      tz = hit.point.z
      scale(0.52)
    }
  }
  function draw(w, t, dt, clock, selected, offset, offsetY, slow = false) {
    if (slow && (!tracks || frameWorld !== w || frameHour !== w.time)) {
      tracks = forecast(w)
      frameWorld = w
      frameHour = w.time
    } else if (!slow) {
      tracks = frameWorld = null
    }
    gesture = clock
    camps = w.tribes.filter((c) => c.size)
    huts.forEach((hut, i) => {
      const show = camps.some((c) => sites[i].x === c.x && sites[i].z === c.z)
      if (show !== hut.visible) {
        hut.visible = show
        renderer.shadowMap.needsUpdate = true
      }
    })
    workGroup(w, selected)
    duels.clear()
    for (const e of w.relations?.history || []) {
      if (e.at !== w.time) break
      if (e.type !== 'internal' && e.type !== 'external') continue
      const a = w.people[e.id],
        b = w.people[e.peer]
      if (Math.hypot(a.x - b.x, a.z - b.z) < 0.9) {
        duels.set(e.id, 1)
        duels.set(e.peer, -1)
      }
    }
    const a = 1 - Math.exp(-dt * 6.8),
      follow =
        typeof following === 'string'
          ? w.animals.find((b) => 'wild:' + b.uid === following && !b.dead)
          : w.people[following]
    if (follow) [tx, tz] = position(follow, t)
    const focalHeight =
      follow?.type === 'animal'
        ? follow.body *
          follow.profile.scale *
          (0.46 + 0.54 * Math.sqrt(clamp((w.time - follow.born) / follow.maturity)))
        : 0.89
    cut.value = follow && distance < 38 ? Math.max(focalHeight, 1) : 0
    if (follow) tracking.value.set(tx, height(tx, tz) + focalHeight, tz)
    x += (tx - x) * a
    z += (tz - z) * a
    angle += (aimAngle - angle) * a
    pitch += (aimPitch - pitch) * a
    distance += (zoom - distance) * a
    y += ((Math.max(0, height(x, z)) + focalHeight) * clamp((115 - distance) / 74) - y) * a
    camera.position.set(
      x + sin(angle) * cos(pitch) * distance,
      y + sin(pitch) * distance,
      z + cos(angle) * cos(pitch) * distance,
    )
    camera.lookAt(x, y, z)
    if (offset || offsetY)
      camera.setViewOffset(innerWidth, innerHeight, offset, offsetY, innerWidth, innerHeight)
    else if (camera.view?.enabled) camera.clearViewOffset()
    camera.updateMatrixWorld()
    const day = clamp((sin(((((w.time + t) % 24) - 6) * PI) / 12) + 0.19) * 1.8)
    const rain = w.weather
    uniforms.time.value = clock
    uniforms.day.value = day * (rain ? 0.8 : 1)
    hemi.intensity = 1.03 + 0.76 * day
    hemi.color.set(0x9ab8ff).lerp(tint.set(rain ? 0xd4dce6 : 0xfff9ee), day)
    sun.intensity = 0.23 + day * (rain ? 0.9 : 2.08)
    sun.color.set(0x9ebaff).lerp(tint.set(0xffebce), day)
    ground.material.color.set(zoneFor(w).tint[season(w)])
    for (const m of meshes) m.count = 0
    clickable.length = 0
    ring.visible = false
    ring.scale.setScalar(1)
    for (const halo of halos) halo.visible = false
    for (const [i, p] of [...camps, ...(w.magic ? sources : [])].entries()) {
      const ore = i - camps.length
      const halo = halos[ore < 0 ? i : sites.length + ore]
      const h = height(p.x, p.z)
      halo.position.set(p.x, h + 1.5, p.z)
      halo.scale.setScalar(5 + 0.37 * sin(clock * 2))
      halo.visible = ore >= 0 ? !!w.deposits[ore].available : p.fire > 0
      if (ore >= 0) halo.scale.setScalar(1 + 4 * w.charge[ore] + (w.time - w.pulse[ore] < 2 ? 5 : 0))
      if (ore < 0 && halo.visible) {
        for (let j = 0; j < 6; j++) {
          const u = clock * 3 + j
          put(
            light,
            p.x + 0.32 * cos(u),
            h + 0.57,
            p.z + 0.3 * sin(u),
            0.64,
            1.27 + 0.66 * cos(j + clock * 5),
            0.67,
            j % 2 ? 0xff571a : 0xffdd52,
          )
        }
        for (let j = 0; j < 12; j++) {
          const v = (j + clock * 1.6) % 12,
            d = 0.47 + 0.12 * v
          put(
            smoke,
            p.x + v * v * 0.024 + sin(v) * 0.2,
            h + 1.26 + v * 0.49,
            p.z + 0.22 * cos(v),
            d,
            d,
            d,
            0xf5ebd7,
          )
        }
      } else if (i > 1 && halo.visible) {
        for (let j = -1; j < 2; j++)
          put(
            light,
            p.x + j * 0.57,
            h + 1 - Math.abs(j) * 0.42,
            p.z,
            0.83,
            2.6 - Math.abs(j),
            0.84,
            j ? 0xb173ee : 0xe9bbff,
            0,
            0,
            -j * 0.36,
          )
        for (let j = 0; j < 9; j++)
          put(
            light,
            p.x + 1.15 * cos(j + clock),
            h + ((j + clock) % 3),
            p.z + 1.15 * sin(j + clock),
            0.11,
            0.16,
            0.11,
            0xf6e6ff,
          )
      }
    }
    if (rain)
      for (const [u, v, h] of drops)
        put(body, u, (h + 300 - ((clock * 15) % 30)) % 30, v, 0.022, 0.59, 0.022, 0xdde8f7, 0, 0, 0.19)
    // Surface flashes give the observer a way to spot productive pools.
    if (distance < 100)
      for (const reach of w.fish) {
        for (let j = 0; j < Math.ceil(reach.available / 10); j++) {
          const a = clock * 0.85 + reach.uid + j * 2.4,
            radius = 0.35 + 0.16 * j
          const u = reach.pool.x + radius * cos(a),
            v = reach.pool.z + radius * sin(a)
          if (height(u, v) > -0.05) continue
          put(round, u, 0.01, v, 0.15, 0.09, 0.52, 0x29656a, -a)
          put(round, u, 0.049, v, 0.066, 0.028, 0.32, 0xc3e6ce, -a)
          put(
            body,
            u + 0.26 * sin(a),
            0.02,
            v - 0.26 * cos(a),
            0.17,
            0.045,
            0.12,
            0x416b65,
            -a + 0.37 * sin(7 * a),
          )
        }
      }
    for (const g of w.groves) {
      if (follow && distance < 38 && Math.hypot(tx - g.x, tz - g.z) < 0.92) continue
      const h = height(g.x, g.z)
      const growth = g.mature > w.time ? 0.42 : 1
      put(
        round,
        g.x,
        h + 0.22 * growth,
        g.z,
        1.21 * growth,
        0.91 * growth,
        1.14 * growth,
        g.available ? 0x477f35 : 0x857645,
      )
      if (g.amount >= 1)
        for (let i = 0; i < 3; i++)
          put(
            round,
            g.x + 0.37 * cos(i * 2),
            h + 0.51,
            g.z + 0.37 * sin(i * 2),
            0.23,
            0.26,
            0.23,
            [0xb63126, 0xffb643, 0x793655][g.kind % 3],
          )
    }
    if (distance < 120) {
      for (const b of w.wood) {
        for (let i = 0; i < Math.ceil(b.available / 2); i++)
          put(
            body,
            b.x + 0.83,
            height(b.x, b.z) + 0.135 + i * 0.112,
            b.z + 0.21 * i,
            0.18,
            0.17,
            1.12,
            0x704326,
            i * 0.32,
          )
      }
      for (const c of w.carcasses)
        if (c.available) {
          const k = Math.min(1.7, 0.32 + c.available * 0.035)
          put(round, c.x, height(c.x, c.z) + 0.27, c.z, k, 0.55, k * 1.55, 0x7b4331)
        }
    }
    for (const p of w.people) if (!p.died) human(p, w, t, selected === p.id)
    for (const b of w.animals) animal(b, t, w.time)
    for (const m of meshes) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    renderer.render(scene, camera)
  }
  return {
    dispose() {
      removeEventListener('resize', resize)
      scene.traverse((obj) => {
        obj.geometry?.dispose()
        obj.material?.dispose()
        if (obj.isInstancedMesh) obj.dispose()
      })
      uniforms.coast.value.dispose()
      texture.dispose()
      sun.shadow.dispose()
      renderer.dispose()
    },
    draw,
    project,
    locate(p, t) {
      const [x, z] = position(p, t)
      return project(x, height(x, z) + 2.35, z)
    },
    focus,
    home,
    scale,
    before,
    get distance() {
      return distance
    },
    get angle() {
      return angle
    },
    north() {
      aimAngle = 0
    },
    track(id) {
      following = id
    },
    release() {
      following = null
    },
  }
}
