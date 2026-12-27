import { weight as loadWeight } from './fieldCamp.js'
import { throwFrame, projectile } from './handSpear.js'
import { twoFingerCamera } from './touchCamera.js'
import { sceneMetre, spacing, mapRuler } from './sceneScale.js'
import { movieCamera } from './movieCamera.js'
import { eyeMotion, landing } from './strideView.js'
import { fishingFrame, shoalTarget, offshore } from './spearfishing.js'
import { settleStride, pose as bodyPose } from './motion.js'
import { cameraFlight, easeTurn, nearestAngle, terrainPitch } from './camera.js'
import { CollisionField, populate, bodyBox, animalSize, carcassScale } from './collisions.js'
import { colors } from './magic.js'
import { locomotion, turn } from './pursuit.js'
import * as T from 'three'
import { appearance, physique } from './appearance.js'
import { flintPoint, portraits } from './portrait.js'
import { figures } from './figure.js'
import { choreograph, between, ease, storeSite, shelterCount, shelterSize, settleAtBed } from './staging.js'
import { supplyRack, bundle } from './props.js'
import { sampleMotion } from './animalMotion.js'
import { sampleWalk, surveying } from './walking.js'
import { forecast } from './observation.js'
import { zoneFor } from './scenarios.js'
import { hearths } from './hearth.js'
import { natureVisual } from './natureVisual.js'
import { lens } from './lens.js'
import { visionProfile, HUMAN_VISION } from './vision.js'
import { troutGeometry, troutMaterial, wakeMaterial } from './brook.js'
import { fauna } from './fauna.js'
import { mouseStrike, drawMouse } from './mouseScene.js'
import { boar } from './boar.js'
import { leafAtlas } from './leafAtlas.js'
import { layoutFor } from './earth.js'
import { forestLayers } from './forest.js'
import { grassland } from './grassland.js'
import { meadow, shrubGeometry } from './meadow.js'
import { island } from './terrain.js'
import { updateSound } from './sound.js'
import { clamp, rand, bounds, water as freshBanks, scale as terrainScale } from './island.js'
import { age, season } from './world.js'
const { cos, sin, PI } = Math
export function view(canvas, onSelect, onPan, world) {
  const { sites } = world
  const earth = world.setup?.geo === 'earth'
  const metre = sceneMetre(world)
  const campSpacing = spacing(metre)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.15 * metre, 3600)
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
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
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
  const { ground, uniforms, woods, forest, huts, height, rocks, layout, leanTo } =
    island(scene, sites, earth, metre, world.setup?.zone, layoutFor(world.setup))
  const updateWoods = forestLayers(scene, forest, woods, metre)
  const field = new CollisionField(undefined, metre, woods)
  for (const rock of rocks) field.addRock(rock)
  const fire = hearths(scene, sites.length, uniforms.time, metre)
  let weatherEffects
  const portraitLens = lens(renderer, scene, camera)
  const sward=grassland(scene,metre,uniforms,innerWidth<=760)
  const grass = meadow(scene, height, uniforms.time, sites, huts, metre)
  ground.castShadow = false
  scene.fog = new T.FogExp2(0xffe6be, 0)
  scene.add(sun.target)
  const lightTarget = new T.Vector3(1e4, 0, 1e4)
  const fireLight = new T.PointLight(0xff8738, 0, 12 * metre, 1.49)
  const bounce = new T.DirectionalLight(0xffe6c6, 0)
  scene.add(bounce)
  const rim = new T.DirectionalLight(0xffcb76, 0)
  rim.position.set(1, 0.42, -0.8)
  scene.add(fireLight, rim)
  let shadowBand = -1,
    lastShadow = -1
  function sunlight(x, z, clock, range, day, rain, motion) {
    const close = range < 80 * metre
    const band = close ? 0 : range < 320 * metre ? 1 : 2
    const localSun = band < 2
    const blend = clamp((160 - range / metre) / 80)
    const morning = 1 - Math.abs(2 * day - 1)
    scene.fog.density = blend * (rain ? 0.0016 : 0.00032) / metre
    scene.fog.color.set(0x465b76).lerp(tint.set(rain ? 0x99b3ae : 0xebe2ce), day)
    bounce.position.copy(camera.position).sub(sun.target.position)
    bounce.position.y = Math.abs(bounce.position.y) * 0.65 + metre
    bounce.intensity = blend * (0.13 + 0.56 * day)
    rim.intensity = blend * (rain ? 0.33 : .78) * day
    const closest = close && camps.find((c) => c.fire > 0 && Math.hypot(x - c.x, z - c.z) < 9 * metre)
    if (closest) fireLight.position.set(closest.x, height(closest.x, closest.z) + 1.55 * metre, closest.z)
    fireLight.intensity = closest
      ? metre ** 1.49 * (29 - 26 * day) * (1 + 0.12 * sin(clock * 4.6) + 0.14 * sin(clock * 9))
      : 0
    if (
      shadowBand !== band ||
      (localSun && Math.hypot(lightTarget.x - x, lightTarget.z - z) > (close ? 6 : 32) * metre) ||
      lightTarget.x === 1e4
    ) {
      shadowBand = band
      const extent = close ? 23 * metre : localSun ? 204 * metre : 145
      const sunScale = close ? metre : localSun ? 4 * metre : 1
      Object.assign(sun.shadow.camera, {
        near: sunScale,
        far: 340 * sunScale,
        left: -extent,
        right: extent,
        bottom: -extent,
        top: extent,
      })
      sun.shadow.camera.updateProjectionMatrix()
      sun.shadow.normalBias = localSun ? 0.014 * sunScale : 0.09
      sun.shadow.bias = close ? -0.000055 : -0.0002
      lightTarget.set(localSun ? x : 0, localSun ? height(x, z) : 0, localSun ? z : 0)
      sun.target.position.copy(lightTarget)
      sun.position.set(-111, 104, -69).multiplyScalar(sunScale).add(lightTarget)
      for (const m of meshes) m.castShadow = close && (m.material === material || m.material === wood || m === shrubs)
      renderer.shadowMap.needsUpdate = true
    }
    // A tenth of a second leaves a sprinting animal well ahead of its
    // shadow. Match close movement while keeping the slower midrange rate.
    const interval = range < 32*metre ? 0 : .095
    if (close && (motion - lastShadow > interval || motion < lastShadow)) {
      lastShadow = motion
      renderer.shadowMap.needsUpdate = true
    }
    sun.color.set(0x90adff).lerp(tint.set(0xffe4bf), day)
    sun.intensity = 0.28 + day * (rain ? 1.05 : 2.64 + morning * 0.52)
    hemi.intensity = 1.04 + day * 0.24
    hemi.color.set(0x7291df).lerp(tint.set(rain ? 0xbed0dd : 0xc9e3ff), day)
  }
  let camps = []
  // Fade obstructing trees and shelters along the line of sight to a tracked person.
  const tracking = { value: new T.Vector3() },
    cut = { value: 0 }
  const autumn = { value: 0 }
  const leaves = leafAtlas()
  forest.onBeforeCompile = (shader) => {
    shader.uniforms.twigs = {value:leaves}
    shader.uniforms.breeze = uniforms.time
    shader.uniforms.tracked = tracking
    shader.uniforms.grain = uniforms.grain
    shader.uniforms.autumn = autumn
    shader.uniforms.cut = cut
    shader.vertexShader =
      'varying vec3 surface; varying vec2 twigUv; varying float silver;\n#ifdef USE_INSTANCING\nattribute vec3 lodBand; uniform float breeze;\n#endif\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          twigUv=uv;
          silver=smoothstep(1.23,1.43,instanceColor.r);
          float rangeMetres=distance(cameraPosition,instanceMatrix[3].xyz)/${metre.toFixed(10)};
          float detail=1.-smoothstep(lodBand.x,lodBand.y,rangeMetres);
          transformed=mix(vec3(0.,lodBand.z,0.),position,detail);
          // Vary the shape above the fork while keeping the foot stationary.
          float form=instanceColor.r-1.;
          float upper=smoothstep(.19,.62,position.y);
          transformed.xz*=1.+upper*vec2(.54,-.27)*form;
          transformed.x+=upper*.11*form;
          if(uv.y>0.){
            float gust=sin(breeze*1.52+instanceMatrix[3].x*31.+position.y*4.);
            transformed.xz+=detail*uv.y*vec2(.003,.0015)*gust;
          }
          surface=(instanceMatrix*vec4(transformed,1.)).xyz;
        #else
          twigUv=vec2(0.);
          silver=0.;
          surface=position;
        #endif`,
      )
    shader.fragmentShader =
      'varying vec2 twigUv; varying float silver; uniform sampler2D twigs; varying vec3 surface;uniform vec3 tracked;uniform float cut,autumn;uniform sampler2D grain;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        if(twigUv.x>0.){
          float leaflet=texture2D(twigs,twigUv).r;
          if(leaflet<.25) discard;
          diffuseColor.rgb*=.71+leaflet*1.13;
        }
        vec2 st=(surface.xz+surface.y*vec2(.4,.83))/${metre.toFixed(10)};
        float a=texture2D(grain,st*.028).r;
        float b=texture2D(grain,st*.137).r;
        float f=texture2D(grain,st*.316).r;
        float leaf=smoothstep(.0,.04,diffuseColor.g-diffuseColor.r);
        if(leaf>.45 && twigUv.x<=0.){
          float envelope=1.-smoothstep(85.,270.,length(vViewPosition)/${metre.toFixed(10)});
          float gaps=.53*a+.34*b+.13*f;
          if(gaps<.426*envelope)discard;
          diffuseColor.rgb*=.72+.48*gaps;
        }
        vec3 russet=vec3(.54,.155,.026)*(.53+.81*a);
        diffuseColor.rgb=mix(diffuseColor.rgb,russet,autumn*leaf*smoothstep(.03,.20,diffuseColor.r));
        diffuseColor.rgb*=.99+.47*(a-.5)+.46*(b-.5)+.31*(f-.5);
        float bark=texture2D(grain,(surface.xz+surface.y*vec2(.07,.1))*(.107/${metre.toFixed(10)})).r;
        float cracks=texture2D(grain,(surface.xz+surface.y*vec2(.033,.016))*(.263/${metre.toFixed(10)})).r;
        diffuseColor.rgb*=1.+(.73*(bark-.5)-.38*smoothstep(.62,.85,cracks))*(1.-leaf);
        float wood=1.-smoothstep(-.018,.005,diffuseColor.g-diffuseColor.r);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.34,.25)*(.8+bark*.5),silver*wood*.71);
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `float mist=smoothstep(38.,365.,length(vViewPosition)/${metre.toFixed(10)});
          outgoingLight+=diffuseColor.rgb*leaf*vec3(.16,.19,.075)*(.42+.58*a);
          outgoingLight=mix(outgoingLight,fogColor*.33,mist*.29);
          #include <opaque_fragment>`,
        )
        .replace(
          '#include <clipping_planes_fragment>',
          `
   #include <clipping_planes_fragment>
   if(cut>0.){
    vec3 dir=normalize(cameraPosition-tracked);
    float t=dot(surface-tracked,dir);
    float radius=length(surface-tracked-t*dir);
    const float metre=${metre.toFixed(9)};
    if(t>-.25*metre*cut && radius<1.68*metre*cut && surface.y>tracked.y-.73*metre){
      // A thin dithered outline keeps the shape of the sleeping shelter.
      if(cut>.9||t>2.65*metre||radius<.79*metre||mod(gl_FragCoord.x+3.*gl_FragCoord.y,7.)>1.) discard;
    }
   }`,
        )
  }
  const material = new T.MeshLambertMaterial({ flatShading: false })
  material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);
      outgoingLight+=vec3(.20,.14,.075)*edge*max(0.,normal.y+.25);
      #include <opaque_fragment>`,
    )
  }
  const glow = new T.MeshBasicMaterial()
  const transform = new T.Object3D(),
    tint = new T.Color()
  const cube = new T.BoxGeometry(),
    ball = new T.IcosahedronGeometry(0.5),
    cone = new T.ConeGeometry(0.5, 1, 6)
  const meshes = []
  const mesh = (g, count, mat = material) => {
    const m = new T.InstancedMesh(g, mat, count)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.frustumCulled = false
    m.receiveShadow = mat === material
    meshes.push(m)
    m.count = 0
    scene.add(m)
    return m
  }
  const body = mesh(cube, 10500),
    round = mesh(ball, 11000),
    light = mesh(ball, 350, glow),
    point = mesh(cone, 1800)
  const smoke = mesh(
    new T.PlaneGeometry(1, 1),
    12 * sites.length,
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.175,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  const dust = mesh(
    new T.PlaneGeometry(1, 1),
    144,
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  const drizzle = mesh(
    new T.PlaneGeometry(1, 1),
    480,
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.32,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  const wave = mesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),240,wakeMaterial(uniforms))
  const trout = mesh(troutGeometry(),400,troutMaterial(uniforms))
  const catchFish = mesh(troutGeometry(),400,new T.MeshLambertMaterial({
    vertexColors:true,side:T.DoubleSide,
  }))
  wave.renderOrder = 1
  const shadow = mesh(
    new T.CircleGeometry(0.5, 10).rotateX(-PI / 2),
    1200,
    new T.MeshBasicMaterial({ transparent:true,opacity:.58,depthWrite:false,
      onBeforeCompile(s){
        s.vertexShader='varying vec2 disc;\n'+s.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n disc=position.xz*2.;')
        s.fragmentShader='varying vec2 disc;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
          'diffuseColor.a*=pow(max(0.,1.-dot(disc,disc)),2.);\n #include <opaque_fragment>')
      }
    }),
  )
  // Use object-space grain, so the shaft can turn in the guiding
  // hand without swimming through a world-space texture.
  const wood = new T.MeshStandardMaterial({roughness:.71})
  wood.onBeforeCompile = shader => {
    shader.uniforms.grain = uniforms.grain
    shader.vertexShader = 'varying vec2 stave;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nstave=uv;')
    shader.fragmentShader = 'varying vec2 stave; uniform sampler2D grain;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 st=stave+vec2(.014*sin(stave.y*17.),0.);
        float bark=texture2D(grain,st*vec2(.41,.19)).r;
        float fiber=texture2D(grain,st*vec2(.76,.33)).r;
        diffuseColor.rgb*=.57+.56*bark+.42*fiber;
        diffuseColor.rgb+=vec3(.045,.024,.01)*smoothstep(.59,.91,fiber);
      `)
  }
  const wildlife = {
    round: mesh(new T.IcosahedronGeometry(0.5, 2), 700),
    limb: mesh(new T.CylinderGeometry(0.42, 0.49, 1, 7), 1100),
    shaft: mesh(new T.CylinderGeometry(0.47, 0.5, 1, 12), 330, wood),
    flint: mesh(flintPoint(), 48),
    point,
  }
  wildlife.shaft.receiveShadow=true
  const shrubs = mesh(shrubGeometry(), 135, new T.MeshLambertMaterial({ vertexColors: true }))
  shrubs.receiveShadow = true
  const branch = mesh(new T.CylinderGeometry(0.28, 0.5, 1, 6), 1800)
  const wildlifeDetail = fauna(scene, uniforms.grain, height)
  const closeups = portraits(scene, wildlife, height)
  const figure = figures(mesh, { round, point })
  function put(m, x, y, z, w, h, d, c, a = 0, b = 0, f = 0) {
    if (m.count >= m.instanceMatrix.count) return
    transform.position.set(x, y, z)
    transform.rotation.set(b, a, f, 'YXZ')
    transform.scale.set(w, h, d)
    transform.updateMatrix()
    m.setMatrixAt(m.count, transform.matrix)
    m.setColorAt(m.count++, tint.set(c))
  }
  const ring = new T.Mesh(
    new T.RingGeometry(0.76, 0.784, 80).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ color: 0xffdd89, depthTest: true, transparent: true, opacity: 0.76 }),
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
  smoke.material.map = dust.material.map = texture
  const glint = mesh(
    new T.PlaneGeometry(1, 1),
    128,
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map: texture,
      blending: T.AdditiveBlending,
      opacity: 0.66,
    }),
  )
  const crystal = mesh(
    new T.OctahedronGeometry(0.5),
    160,
    new T.MeshPhongMaterial({
      flatShading: true,
      shininess: 42,
      specular: 0xf4faff,
    }),
  )
  function mineral(d, hour, clock, follow) {
    const { x: u, z: v } = d
    const h = height(u, v)
    const active =
      following === 'mineral:' + d.uid || (follow?.action === 'study' && follow.mineral === d.uid)
    if (!active && obstructs(u, h + 0.6 * metre, v, 0.75 * metre)) return
    const [sx, sy, visible] = project(u, h + 0.86 * metre, v)
    if (!visible) return
    clickable.push([sx, sy, 'mineral:' + d.uid])
    const charge = d.charge / 1000
    const color = colors[d.kind]
    const pulse = d.pulse === hour ? 1 : 0
    const size = metre * (d.available ? 0.64 + (0.36 * d.available) / d.capacity : 0.2)
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4 + d.uid
      const r = j ? metre * (0.27 + 0.062 * j) : 0
      const x = u + r * cos(a),
        z = v + r * sin(a)
      const y = height(x, z)
      put(round, x, y + 0.04 * metre, z, 0.64 * metre, 0.43 * metre, 0.58 * metre, j % 2 ? 0x48495b : 0x353c4e, a)
      const length = size * (j ? 0.72 + (j % 3) * 0.27 : 2.16)
      put(
        crystal,
        x,
        y + length * 0.39,
        z,
        0.54 * size,
        length,
        0.51 * size,
        d.available ? color : 0x646472,
        -a,
        0,
        j ? -0.44 : 0.09,
      )
      if (charge && j < 4) put(light, x, y + length * 0.54, z, 0.11 * metre, 0.25 * metre, 0.11 * metre, color)
    }
    if (!charge && !pulse) return
    const radius = 1.1 + 1.8 * charge + 0.24 * sin(clock * 2 + d.uid) + pulse
    put(glint, u, h + 0.96 * metre, v, radius * metre, radius * metre, 1, color, angle, -pitch)
    if (distance > 68 * metre) return
    for (let i = 0; i < 8 + pulse * 12; i++) {
      const t = (clock * 0.31 + i * 0.393 + (d.uid % 7)) % 1
      const a = i * 2.39 + clock * 0.72
      const r = metre * (0.38 + t * (0.66 + pulse))
      const k = metre * (0.036 + 0.052 * charge) * sin(t * PI)
      put(
        light,
        u + cos(a) * r,
        h + metre * (0.43 + t * (1.9 + pulse)),
        v + sin(a) * r,
        k,
        k * 1.5,
        k,
        i % 3 ? color : 0xffffff,
      )
    }
  }
  for (let i = 0; i < sites.length; i++) {
    const h = new T.Sprite(
      new T.SpriteMaterial({
        map: texture,
        blending: T.AdditiveBlending,
        depthWrite: false,
        color: 0xff7c28,
      }),
    )
    scene.add(h)
    halos.push(h)
  }
  const prev = new WeakMap(),
    screen = new T.Vector3(),
    clickable = []
  let lastPos,
    poses,
    posesWorld,
    posesAt,
    tracks,
    gesture = 0,
    frameWorld,
    frameHour
  const duels = new Map()
  let avatars = new WeakMap()
  const covered = new Set()
  const shelters = new Map()
  const pitchKey = ({ x, z }) => x + ',' + z
  // As with the large camps, offset the model slightly to clear scenery.
  // Both sleeping poses and geometry use the same local patch of dry land.
  function huntingPitch(site) {
    // Slow playback forecasts a cloned world. Reuse the active doorway so
    // that the collision solver still admits the hunter from that forecast.
    const existing = shelters.get(pitchKey(site))
    if (existing) return existing
    const obstacles = []
    field.terrain.collect(obstacles, site.x, site.z, 5, 5)
    woods.collect(obstacles, site.x, site.z, 5 * metre, 5 * metre)
    let best = { x: site.x, z: site.z }, score = Infinity
    for (let i = 0; i < 36; i++) {
      const r = 0.49 * metre * Math.sqrt(i), x = site.x + Math.cos(i * 2.4) * r,
        z = site.z + Math.sin(i * 2.4) * r, h = height(x,z)
      const block = obstacles.some(b =>
        Math.abs(b.x-x) < 1.48 * metre + b.rx && Math.abs(b.z-z) < 1.52 * metre + b.rz && b.h > 0.1 * metre)
      let penalty = r + (block ? 8 : 0)
      for (const du of [-1.25, 0, 1.25]) for (const dv of [-1.44, 0, 1.18]) {
        const y = height(x + du * metre, z + dv * metre)
        penalty += y < 0.05 ? 15 : Math.abs(h - y) * 0.58
      }
      if (penalty < score) { score = penalty; best = { x, z } }
      if (r > score) break
    }
    best.a = PI
    return best
  }
  function huntingShelters(w) {
    for (const current of shelters.values()) current.present = false
    for (const c of w.tribes) for(const site of [c.outpost,...(w.fieldSites??[]).filter(s=>s.tribe===c.id)]) {
      if (!c.size || !site?.established) continue
      const at = huntingPitch(site)
      at.present = true
      if (!at.roof || at.paint !== c.color) {
        if (at.roof) {
          scene.remove(at.roof)
          at.roof.geometry.dispose()
        }
        at.paint = c.color
        at.site = pitchKey(site)
        at.roof = leanTo(at, c.color)
        shelters.set(at.site, at)
        renderer.shadowMap.needsUpdate = true
      }
    }
    for (const [key, { present, roof }] of shelters) if (!present) {
      scene.remove(roof)
      roof.geometry.dispose()
      shelters.delete(key)
      renderer.shadowMap.needsUpdate = true
    }
  }
  function places(w) {
    if (w !== posesWorld || posesAt !== w.time) {
      const previous = w === posesWorld && posesAt + 1 === w.time ? poses : null
      posesWorld = w
      posesAt = w.time
      huntingShelters(w)
      poses = choreograph(w, layout, huntingPitch, previous, metre)
      covered.clear()
      for (const c of w.tribes) {
        if (!c.size || c.relocation) continue
        const plan = layout(c).slice(0, shelterCount(shelterSize(c, poses)))
        const rack = storeSite(c, metre)
        for (const g of w.groves) {
          if (Math.abs(g.x - c.x) > 20 || Math.abs(g.z - c.z) > 20) continue
          if ((Math.abs(g.x - rack.x) < 1.94 * metre && Math.abs(g.z - rack.z) < 0.96 * metre) ||
            plan.some((h) => (g.x - h.x) ** 2 + (g.z - h.z) ** 2 < (2.1 * metre) ** 2)) covered.add(g)
        }
        for (const b of w.wood) {
          if (!b.available || Math.abs(b.x - c.x) > 20 || Math.abs(b.z - c.z) > 20) continue
          const bx = b.x + 0.83 * metre
          if ((Math.abs(bx - rack.x) < 2.13 * metre && Math.abs(b.z - rack.z) < 1.16 * metre) ||
            plan.some((h) => (bx - h.x) ** 2 + (b.z - h.z) ** 2 < (2.1 * metre) ** 2)) covered.add(b)
        }
      }
      for (const {x,z} of shelters.values()) {
        for (const g of w.groves)
          if (Math.abs(g.x-x) < 1.7*metre && Math.abs(g.z-z) < 1.85*metre) covered.add(g)
        for (const b of w.wood)
          if (Math.abs(b.x+0.83*metre-x) < 2*metre && Math.abs(b.z-z) < 1.85*metre) covered.add(b)
      }
      populate(field,w,layout,covered,poses)
      for (const site of shelters.values()) field.add(site, 1.36 * metre, 1.39 * metre, 1.7 * metre)
    }
    return poses
  }
  function before(w) {
    lastPos = places(w)
    for (const p of w.animals) prev.set(p, { x: p.x, z: p.z, a: p.angle })
  }
  function wildPosition(p, t) {
    const impact=tracks?.impacts?.get(p)
    if(impact && impact.kill)return {x:p.x,z:p.z,walk:0,run:0,facing:p.angle,travelled:0,stride:1.32}
    if(impact)t=clamp((t-impact.second/3600)/(1-impact.second/3600))
    const route=tracks?.runs?.get(p)
    if(route)return sampleMotion(route,t)
    // Let the pup plant its paws before interpolating to its next position.
    if (tracks && p.mouseHunt===posesAt) t=clamp((t-0.54)/0.46)
    const current = poses?.wild.get(p.uid)
    const from = tracks
      ? current || { x: p.x, z: p.z, a: p.angle }
      : lastPos?.wild.get(p.uid) || prev.get(p) || current || p
    const to = tracks ? tracks.poses.wild.get(p.uid) || tracks.get(p) || p : current || p
    if (!from.mode && to.mode && !to.rush) return locomotion({ ...from, mode: to.mode }, to, t, metre)
    if (from.mode) return locomotion(from, to, t, metre)
    // Let grazers pause independently instead of marching in lockstep.
    const beat = t * 2 * PI + p.uid * 2.39
    const u = t + (0.69 * (sin(beat) - sin(p.uid * 2.39))) / (2 * PI)
    const dx = to.x - from.x,
      dz = to.z - from.z,
      d = Math.hypot(dx, dz)
    return {
      x: from.x + dx * u,
      z: from.z + dz * u,
      run: 0,
      walk: clamp(d * (1 + 0.69 * cos(beat))),
      facing: d > 0.01 ? turn(from.a ?? p.angle, Math.atan2(dx, dz), ease(t * 6)) : p.angle,
      travelled: d * u,
      stride: 1.32,
    }
  }
  function requested(p, t) {
    if (p.type === 'animal') {
      const path = wildPosition(p, t)
      return [path.x, path.z, path.walk, path]
    }
    const current = poses?.get(p.id)
    const previous = lastPos?.get(p.id)
    // The last sleeping hour held the mat. Begin the exit at wake-up.
    const waking = previous?.restUntil && !current?.asleep
    const from = current ? (tracks && !waking ? current : previous || current) : null
    const to = current ? (tracks ? tracks.poses.get(p.id) || current : current) : null
    const leg = !waking && tracks?.walks?.get(p)
    const walk = leg && sampleWalk(leg,t)
    const progress = walk ? walk.fraction : t
    const frame = current ? between(from, to, progress, metre) : null
    let x = frame?.x ?? p.x
    let z = frame?.z ?? p.z
    if (frame) {
      if (!frame.walk && from.a == null && to.a == null) frame.facing = p.angle
      if (walk) {
        x = walk.x
        z = walk.z
        frame.travelled = walk.travelled
        // A detour must not keep pulling the scout to the end of the
        // entire route during a stop to examine the surroundings.
        frame.waypoint = walk.paused ? {x,z} : walk.goal
        frame.pace = leg.speed
        frame.walk = !walk.paused && progress > 0 && progress < 1 ? 1 : 0
        frame.facing = progress === 0 ? from.a ?? p.angle :
          progress === 1 ? to.a ?? walk.heading : walk.heading
        if (progress === 1 && to.fishing) frame.bank = to
      } else if (
        !from.hut &&
        !to.hut &&
        !from.delivery &&
        !to.delivery &&
        ((from.action === 'study' && from.a != null) ||
          (p.work?.at === posesAt &&
            p.work.action === p.action &&
            ['fish', 'wood', 'forage', 'butcher'].includes(p.action))) &&
        !to.item
      ) {
        const leave = ease(t * 2.35 - 1.35)
        x = from.x + (to.x - from.x) * leave
        z = from.z + (to.z - from.z) * leave
        if (leave === 0) {
          frame.walk = 0
          frame.facing = from.a ?? p.angle
        } else frame.walk = Math.min(1, Math.hypot(to.x - from.x, to.z - from.z))
      }
      frame.phase = t
      frame.thrust = 0
      const rush = from.mode || (to.mode === 'escape' && !from.asleep && !from.item)
      const route=tracks?.runs?.get(p)
      if(route){
        const path=sampleMotion(route,t)
        x=path.x
        z=path.z
        Object.assign(frame,path)
      }else if (rush && !from.hut && !to.hut && !from.delivery && !to.delivery) {
        // The last spear thrust spans a few steps, even on a one-hour tick.
        const closing=tracks && posesWorld.metricWildlife && from.rush
        const phase=closing ? Math.min(1,t*3600/3) : t
        const path = locomotion(from.mode ? from : { ...from, mode: to.mode }, to, phase, metre)
        if(closing){
          path.waypoint=to
          path.pace=6*metre*3600
        }
        x = path.x
        z = path.z
        Object.assign(frame, path)
        if (from.quarry && !from.quarry.dead) {
          const prey = wildPosition(from.quarry, t)
          const gap = Math.hypot(prey.x - x, prey.z - z)
          const aim = Math.atan2(prey.x - x, prey.z - z)
          if (gap < 3 || from.quarry.uid === to.quarry?.uid)
            frame.facing = turn(path.facing, aim, ease((phase - 0.67) * 5.5))
          frame.thrust *= 1 - ease((gap / metre - 2.1) / 0.67)
          frame.aimDown = clamp(0.94 - 0.45 * from.quarry.profile.scale, 0.25, 0.87)
        }
      }
      frame.travelled ??= Math.hypot(x - from.x, z - from.z)
      if (tracks && !route && !rush && !waking && !from.hut && !to.hut && !from.asleep &&
          !to.asleep && !from.delivery && !to.delivery && !from.item && !to.item &&
          (surveying(p) || (p.action==='explore' && p.reason==='Scouting beyond camp' && walk))) {
        const still=walk ? walk.paused || progress===1 : !frame.walk
        // Use the bounded gesture clock for the head and arms. At 60×,
        // driving them with the hour fraction would cause rapid flicker.
        const phase=(gesture+p.id*11)%24
        frame.survey={metres:Math.round(frame.travelled/metre),still,
          ground:still && phase<9 ? Math.sin(Math.PI*phase/9)**2 : 0}
      }
      if (current.delivery && previous?.load && (!leg || t < leg.start)) {
        if (t < 0.38) frame.drop = previous
        frame.parcel = previous
        frame.lower = 1
      } else if (p.load && to.delivery) frame.lower = ease((progress - 0.76) * 4.5)
      if (!from.mode && from.item && to.item && from.item.uid === to.item.uid) frame.walk *= 0.42
    }
    if (frame?.inside) frame.door = from.hut || to.hut
    x += (duels.get(p.id) || 0) * 0.93 * metre
    return [x, z, frame?.walk ?? 0, frame]
  }
  const positions = new Map()
  let drawnWorld, drawnTime, drawnTracks, outlines
  function position(p,t) {
    return positions.get(p) ?? requested(p,t)
  }
  function resolveFrame(w,t) {
    const time = w.time+t
    if (w===drawnWorld && time===drawnTime && drawnTracks===!!tracks) return
    const elapsed = w===drawnWorld && drawnTracks===!!tracks ? time-drawnTime : -1
    drawnWorld=w
    drawnTime=time
    drawnTracks=!!tracks
    positions.clear()
    const actors=[]
    const add = p => {
      const pose=requested(p,t)
      positions.set(p,pose)
      const box = bodyBox(w,p,pose,metre)
      const plan = tracks ? tracks.poses : poses
      box.goal = p.type === 'animal' ? plan.wild.get(p.uid) || tracks?.get(p) || p : plan.get(p.id) || p
      if (pose[3]?.waypoint) {
        box.goal = pose[3].waypoint
        box.pace = pose[3].pace
      }
      if (p.action === 'butcher' && p.work?.at === w.time && !p.load && !pose[3]?.travelled) {
        const site = poses.get(p.id)?.item
        if (site?.available && p.work.uid === site.uid) box.site = site
      }
      actors.push(box)
    }
    for (const p of w.people) if (!p.died) add(p)
    for (const a of w.animals) if (!a.dead) add(a)
    const previous=field.prior
    for (const [p,b] of field.solve(actors,elapsed)) {
      const pose=positions.get(p), frame=pose[3]
      pose[0]=b.x
      pose[1]=b.z
      if (!frame) continue
      frame.x=b.x
      frame.z=b.z
      if(p.fieldTrip?.role==='pull'){
        const s=w.fieldSites.find(a=>a.uid===p.fieldTrip.uid)
        const to=tracks?.sleds.get(s?.uid)
        const i=to?.crew.indexOf(p.id)??-1
        if(s?.sled && i>=0){
          const sled=s.sled, yaw=to.angle
          const side=(i%2?.56:-.56)*metre,f=(1+Math.floor(i/2)*1.25)*metre
          frame.facing=yaw
          frame.x=pose[0]=sled.x+(to.x-sled.x)*t+sin(yaw)*f+cos(yaw)*side
          frame.z=pose[1]=sled.z+(to.z-sled.z)*t+cos(yaw)*f-sin(yaw)*side
        }
      }
      const shot=tracks?.throws?.get(p.id)
      if(shot && p.type!=='animal'){
        frame.throwing=throwFrame(shot,t*3600)
        const impact=tracks.impacts.get(shot.target)
        if(impact && impact.second+.25<=t*3600)frame.outcome=impact.kill?'caught':'escaped'
        if(frame.throwing.t<1.6){
          frame.facing=Math.atan2(shot.target.x-b.x,shot.target.z-b.z)
          frame.atSite=true
        }
      }
      const bout=p.type!=='animal' && tracks?.fishing.get(p.id)
      if (bout || (p.action==='fish' && (p.work?.at===w.time || frame.bank))) {
        const start=poses.get(p.id), end=tracks?.poses.get(p.id)
        const bank=bout && end?.bankId===bout.uid ? end : frame.bank ?? start
        frame.atSite=!!bank?.fishing && (!bout || bank.bankId===bout.uid) &&
          Math.hypot(b.x-bank.x,b.z-bank.z)<.33*metre
        if (frame.atSite) {
          frame.bank=bank
          frame.facing=bank.a
          frame.cast=fishingFrame(bout,t*3600)
          if(frame.cast)delete frame.survey
        }
      }
      if (b.site) {
        frame.atSite = !!b.stance && Math.hypot(b.x-b.tx,b.z-b.tz) < .065 * metre
        frame.walk = frame.atSite ? 0 : 1
        frame.facing = Math.atan2(b.site.x-b.x,b.site.z-b.z)
      }
      settleAtBed(b, previous.get(p), frame, elapsed, metre)
      settleStride(b, previous.get(p), frame, elapsed, b.strideScale, w.metricWalking || (w.metricWildlife && p.type==='animal') ? metre : 0)
      if (frame.survey && frame.walk>.1) {
        frame.survey.still=false
        frame.survey.ground=0
      }
      if (b.site && Math.cos(frame.facing - Math.atan2(b.site.x-b.x,b.site.z-b.z)) < .93)
        frame.atSite = false
      const old = previous.get(p)
      const speed = old && frame.run && elapsed > 0 && elapsed < .001
        ? Math.min(24, Math.hypot(b.x-old.x, b.z-old.z)/(elapsed*3600*metre)) : 0
      frame.clearance = field.rise(b, speed, frame.facing)
      frame.hop = speed >= 1.6 ? frame.clearance / metre : 0
      pose[2] = frame.walk
    }
  }

  // Render the actual resolved boxes. Wireframes are allocated on demand.
  function toggleBoxes() {
    if (!outlines) {
      outlines = mesh(cube, 12000, new T.MeshBasicMaterial({
        wireframe:true, transparent:true, opacity:0.62, depthWrite:false,
      }))
      outlines.visible=false
    }
    outlines.visible=!outlines.visible
    canvas.dataset.collisions=outlines.visible ? 'on' : 'off'
    return outlines.visible
  }
  function drawBoxes() {
    let blocked=0
    const show = (b,color) => {
      if (Math.abs(b.x-x)>distance*1.6+10 || Math.abs(b.z-z)>distance*1.6+10) return
      put(outlines,b.x,height(b.x,b.z)+b.h/2,b.z,2*b.rx,b.h,2*b.rz,color)
    }
    for (const grid of [field.terrain,field.objects])
      for (const b of grid.entries) show(b,0xf5a559)
    const localTrees = []
    if (distance < 150 * metre) woods.collect(localTrees, x, z, 180 * metre, 180 * metre)
    for (const b of localTrees) show(b,0xf5a559)
    for (const b of field.prior.values()) {
      if (b.blocked) blocked++
      show(b,b.blocked ? 0xff241c : b.owner.type==='animal' ? 0x7cdbff : 0x71ffb4)
    }
    canvas.dataset.blocked=String(blocked)
    canvas.dataset.boxes=String(outlines.count)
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
      put(
        m,
        x + u * c + f * s,
        y + v * k,
        z - u * s + f * c,
        w * k,
        h * k,
        d * k,
        col,
        a,
        tilt,
        roll,
      )
  }
  // Cut away just the foreground figures which would cover a close-up.
  let quarry, chaseLane, wet
  // Leave short puffs at the last two contacts, anchored to their world
  // positions. They scrub with the action rather than accumulating on pause.
  function footfalls(path, x, z, size, id) {
    if (!path?.run || distance > 27*metre || Math.hypot(x - tx, z - tz) > 16*metre) return
    const a = path.facing,
      s = sin(a),
      c = cos(a)
    const length = path.stride * size * 0.5
    const count = path.travelled / length
    for (let i = 0; i < 2; i++) {
      const n = Math.floor(count) - i
      if (n < 0) break
      const age = count - n,
        lateral = n % 2 ? 0.13 : -0.13
      const u = x - age * length * s + lateral * c * size,
        v = z - age * length * c - lateral * s * size
      const h = height(u, v)
      if (h < -.16 * metre || path.clearance > .09*metre) continue
      const splashing = h < .06 * metre
      const k = size * path.run * (1 - age * 0.5)
      const radius = k * (0.34 + age * 0.56)
      if (!wet && !splashing) put(dust, u, h + metre * (0.085 + age * 0.21), v, radius, radius * 0.76, 1, 0xdbb57d, angle)
      for (let j = 0; j < 4; j++) {
        const d = (age + 0.12) * size * 0.32
        const rise = d * (1.6 - age)
        if (rise < 0) continue
        const q = id + j * 2.39 + n,
          r = (0.034 + 0.016 * sin(q)) * k
        put(
          round,
          u + cos(q) * d,
          h + 0.032 * metre + rise * (0.42 + 0.2 * sin(q)),
          v + sin(q) * d,
          r,
          r * 0.65,
          r,
          splashing ? 0xb7e5df : wet ? 0x523c29 : 0x987348,
        )
      }
    }
  }
  const sight = new T.Vector3(),
    relative = new T.Vector3()
  function obstructs(x, y, z, radius) {
    if (!cut.value || (distance > 20 && !chaseLane)) return false
    if (chaseLane && chaseLane(x, z, radius)) return true
    relative.set(x, y, z).sub(tracking.value)
    const depth = relative.dot(sight)
    return depth > 0.06 * metre && relative.lengthSq() - depth * depth < (radius + 0.34 * metre) ** 2
  }
  function mark(x, z, scale = 1) {
    const vertices = ring.geometry.attributes.position
    for (let i = 0; i < vertices.count; i++)
      vertices.setY(
        i,
        (height(x + vertices.getX(i) * scale, z + vertices.getZ(i) * scale) + 0.048 * metre) / scale,
      )
    vertices.needsUpdate = true
    ring.frustumCulled = false
    ring.position.set(x, 0, z)
    ring.scale.setScalar(scale)
    ring.visible = true
  }
  let stillWater = false, detailRange = Infinity
  function human(p, w, t, select) {
    const [x, z, v, frame] = position(p, t),
      y = height(x, z) + 0.035 * metre + (frame?.clearance || 0)
    const years = age(w, p),
      metrics = physique(p, years)
    metrics.scale *= metre
    const k = metrics.scale
    if (
      !select &&
      p !== quarry &&
      (!quarry || poses.get(p.id)?.quarry !== quarry) &&
      obstructs(x, y + k, z, 0.5 * k)
    )
      return
    const step = sin(frame?.stridePhase ?? p.id) * v
    const facing = frame?.facing ?? p.angle
    if (frame?.parcel && t >= 0.38 && t < 0.9) {
      const bag = frame.parcel
      const part = model(x, height(x, z + 0.69 * metre), z + 0.69 * metre, 0, metre)
      bundle(
        part,
        wildlife,
        bag.cargo,
        0.49 + 0.15 * (1 - ease((t - 0.38) * 7)),
        0.02,
        Math.abs(bag.load),
      )
    }
    footfalls(frame, x, z, k, p.id)
    if (!avatars.has(p)) avatars.set(p, Object.assign(Object.create(p), {posture:{}}))
    p = avatars.get(p)
    p.frame = frame
    // A visible stance can start before the next hourly harvest result.
    // The animation must never debit a resource or edit the live worker.
    if(frame?.cast)p.action='fish'
    else if(Object.hasOwn(p,'action'))delete p.action
    if (frame?.bank && frame.atSite && p.action === 'fish') p.work = {action:'fish',at:w.time}
    else if (Object.hasOwn(p,'work')) delete p.work
    // During a second bout the first catch is set down on the bank.
    const base = model(x, y, z, duels.has(p.id) ? (-duels.get(p.id) * PI) / 2 : facing, k)
    if(Object.hasOwn(p,'load'))delete p.load
    if(frame?.cast){
      // Show only fish already taken off the point, including a previous
      // load set down at the bank. This is a view-only count, never cargo.
      const prior=p.cargo==='fish' && p.load ? (p.lastFishing?.caught ?? 0) : 0
      if(prior)p.load=0
      if(detailRange<29*metre){
        const scale=frame.cast.grayling?.38:.31
        for(let i=0;i<prior+frame.cast.landed;i++){
          const side=(i%5-2)*.083, back=.52+.35*(Math.floor(i/5)%2)
          const u=x+(cos(facing)*side-sin(facing)*back)*metre
          const v=z-(sin(facing)*side+cos(facing)*back)*metre
          const h=height(u,v)+(.034+.055*Math.floor(i/10))*metre
          put(catchFish,u,h,v,metre*scale,metre*scale,metre*scale,0xffefd2,
            facing+(i%2?PI:0)+.07*sin(i*3.1),0,1.35)
        }
      }
    }
    if(p.fieldTrip?.cargo && !p.load && p.action==='home'){
      p.load=loadWeight(p.fieldTrip.cargo)
      p.cargo='meat'
    }else if(Object.hasOwn(p,'cargo'))delete p.cargo
    p.strideSpeed = v
    const resting = frame?.sleep > 0.52
    const part = resting
      ? (m, u, h, f, w, l, d, c, tilt = 0, roll = 0) => {
          if (m === shadow) base(m, u, h, f, w, l, 2, c)
          else base(m, u, 0.34 - f, h - 0.85, w, l, d, c, PI / 2 + tilt, roll)
        }
      : base
    if (w.magic && distance < 45 && !resting) {
      const power = p.ember > w.time ? 0 : p.lit > w.time ? 1 : p.warm > w.time ? 2 : -1
      if (power >= 0) {
        const color = colors[power]
        const glowSize = metre * ((power === 1 ? 2.15 : 0.87) + 0.09 * sin(gesture * 4))
        put(glint, x, y + k, z, glowSize, glowSize, 1, color, angle, -pitch)
        base(light, 0.32, 1, 0.3, 0.1, 0.13, 0.1, color)
      }
    }
    if (resting && frame.sleep > 0.93 && distance < 38) {
      base(round, 0, 0.383, 0.18, 0.695, 0.443, 1.37, p.id % 2 ? 0x98603c : 0x694331)
      base(round, 0, 0.392, -0.256, 0.687, 0.41, 0.243, 0xcfab81)
    }
    if(frame?.throwing && frame.throwing.t>=0 && frame.throwing.t<2){
      const shot=tracks.throws.get(p.id), a=shot.target
      const end={x:a.x,z:a.z,y:height(a.x,a.z)+(shot.hit?.93*animalSize(a,w.time):.06)*metre}
      const tip=projectile(shot,frame.throwing.t,{x,y,z},end,metre)
      if(tip){
        const shaft=model(tip.x,tip.y,tip.z,tip.yaw,metre)
        const draw=(m,d,r,h,col)=>shaft(m,0,-d*cos(tip.tilt),-d*sin(tip.tilt),r,h,r,col,tip.tilt)
        draw(wildlife.shaft,1.21,.035,2.1,0x865535)
        draw(wildlife.flint,.115,.084,.236,0x7d817c)
      }
    }
    if (!stillWater && detailRange < 29 * metre && frame?.cast?.t!=null && !v) {
      const cast=frame.cast, phase=cast.t
      const aim=(side,forward)=>[x+(sin(facing)*forward+cos(facing)*side)*k,
        z+(cos(facing)*forward-sin(facing)*side)*k]
      const [u,r]=aim(.115,1.35)
      const fish=shoalTarget(cast)
      if(fish){
        const [fx,fz]=aim(fish.u,fish.f)
        const size=metre*(cast.grayling?.38:.31)*fish.size
        const rise=fish.y ? Math.max(.008*metre,y+fish.y*k) : .008*metre
        if(fish.y || height(fx,fz)<0)
          put(trout,fx,rise,fz,size,.93*size,size,0xffefd2,facing+fish.yaw,0,fish.roll)
      }
      if (phase >= 0 && phase < 1.25 && height(u,r)<0) {
        const impact=uniforms.impact.value
        if(impact.z<0 || select || Math.hypot(u-tx,r-tz)<Math.hypot(impact.x-tx,impact.y-tz))
          impact.set(u,r,phase)
        else {
          const diameter=metre*(.14+phase*2.9)
          put(wave,u,.008*metre,r,diameter,1,diameter,0xacebda)
        }
        // Each droplet has a short ballistic arc and lands back at water level.
        const seconds=phase
        if(seconds<.55)for(let i=0;i<24;i++){
          const a=i*2.4, velocity=1.48+1.12*cos(i*3.63)
          const rise=seconds*(velocity-4.905*seconds)
          if (rise<=0) continue
          const d=metre*(.028+seconds*(.73+.42*sin(i*7.12)))
          const size=metre*(.009+.008*(.5+.5*cos(i*2.1)))
          put(wildlife.round,u+cos(a)*d,rise*metre,r+sin(a)*d,size,size*(1+Math.abs(velocity-9.81*seconds)),size,0xc0e2e5)
        }
      }
    }
    const [sx, sy, visible] = project(x, y + k, z)
    if (visible) clickable.push([sx, sy, p.id])
    if (select && !movie && !(fpvBlend > 0.35 && typeof following === 'number' && p.id === following)) {
      mark(x, z, Math.min(metre, k + 0.24 * metre))
    }
    if (
      !select &&
      (!visible ||
        sx < -innerHeight * 0.6 ||
        sx > innerWidth + innerHeight * 0.6 ||
        sy < -innerHeight * 0.6 ||
        sy > innerHeight * 1.6)
    )
      return
    p.firstPerson = fpvBlend > .75 && p.id === following
    if (p.firstPerson && resting) return
    part(shadow, 0, 0.03 - (frame?.clearance || 0)/k, 0, 1.04, 1, 0.73, 0x251915)
    const range = Math.hypot(camera.position.x - x, camera.position.y - y, camera.position.z - z)
    if (range > 84 * metre && !select) {
      const { tunic, hair, fur } = appearance(p, years)
      part(body, 0, 0.38, 0, 0.34, 0.74, 0.28, 0x523726)
      part(round, 0, 0.93, 0, 0.72 * metrics.hips, 0.91, 0.58, tunic)
      part(round, 0, 1.26, 0, 0.79 * metrics.shoulders, 0.27, 0.54, fur)
      part(round, 0, 1.54, 0, 0.53, 0.6, 0.52, hair)
      part(body, 0, 1.58, 0, 0.55, 0.13, 0.54, w.tribes[p.tribe].color)
      return
    }
    if (
      ((select && range < 58 * metre) || (range < 36 * metre && detailRange < 48 * metre)) &&
      closeups.render(
        part,
        p,
        w,
        years,
        metrics,
        step,
        gesture,
        x,
        y,
        z,
        duels.has(p.id) ? (-duels.get(p.id) * PI) / 2 : facing,
        resting,
      )
    )
      return
    figure(part, p, w, years, metrics, select || range < 24 ? 2 : 1, step, gesture, resting)
  }
  function animal(a, t, time) {
    if (a.dead) return
    const [x, z, v, path] = position(a, t),
      k = a.kind
    const growth = clamp((time - a.born) / a.maturity)
    const size = animalSize(a,time) * metre
    const phase = path.stridePhase
    const step = sin(phase) * v * (1 + 0.46 * path.run)
    if (
      a !== movie?.subject &&
      a !== quarry &&
      (!quarry || poses.wild.get(a.uid)?.other !== quarry) &&
      following !== 'wild:' + a.uid &&
      (obstructs(x, height(x, z) + size, z, size * 1.02) ||
        (k === 9 &&
          cut.value &&
          distance < 20 &&
          Math.hypot(x - tracking.value.x, z - tracking.value.z) < size * 1.65))
    )
      return
    const impact=tracks?.impacts?.get(a)
    const fall=impact?.kill?ease(clamp((t*3600-impact.second-.24)/(k===9?2.45:.82))):0
    footfalls(path, x, z, size, a.uid)
    const y = height(x, z) + (path.clearance || 0)
    const part = model(x, y, z, path.facing, size)
    const fur = [
      0xb56837, 0x684437, 0xdbbc91, 0x593224, 0xd1bb93, 0x865938, 0xd87028, 0x72787a, 0x65402d,
      a.woolly?0x70442d:0x867b73,
    ][k]
    const [sx, sy, visible] = project(x, height(x, z) + size, z)
    if (visible) clickable.push([sx, sy, 'wild:' + a.uid])
    if (!movie && following === 'wild:' + a.uid && !(a.mouseHunt===time && tracks) && fpvBlend <= 0.35) {
      mark(x, z, Math.max(0.68 * metre, size * 1.35))
    }
    if (
      fpvBlend > 0.55 &&
      following === 'wild:' + a.uid
    )
      return
    part(shadow, 0, 0.04 - (path.clearance || 0)/size, 0, 1.14, 1, k === 9 ? 2.45 : 1.9, 0x251915)
    let strike
    if (k===7 && a.mouseHunt===time && tracks && distance<25 && t<0.56 &&
        (following==='wild:'+a.uid || Math.hypot(x-tx,z-tz)<15)) {
      const side=a.uid%2 ? 1 : -1
      strike=mouseStrike(t,a.mouseCatch===time,side)
      drawMouse(strike,x,z,path.facing,size,side,height,model,round,shadow)
    }
    if (
      detailRange < 96 * metre &&
      (following === 'wild:' + a.uid || Math.hypot(x - tx, z - tz) < 52) &&
      wildlifeDetail.draw(
        a,
        x,
        y,
        z,
        size,
        phase,
        v,
        gesture,
        growth,
        path.run,
        path.facing,
        poses.wild.has(a.uid),
        strike,
        path.clearance,fall,tracks?.activity?.get(a)??a.agent?.action,
      )
    )
      return
    const detailed = detailRange < 100 * metre || k === 9
    if (k === 1 && distance < 42 && Math.hypot(x - tx, z - tz) < 20) {
      boar(part, wildlife, step, gesture, a.uid, growth)
      return
    }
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
    following = null,
    autoAngle = false,
    firstPerson = false,
    bioVision = true,
    fpvBlend = 0,
    fpvYaw = 0,
    fpvPitch = 0,
    fpvFov = HUMAN_VISION.fov,
    fpvManualFov = false,
    fpvProfile = HUMAN_VISION,
    fpvHeading = 0,
    fpvSubject = null,
    fpvTime = -1,
    eyeLevel = 0,
    gaze = 0,
    lean = 0,
    vertical = 0,
    gaitStrength = 0
  const cameraBasis = new T.Matrix4(), eyeRotation = new T.Quaternion()
  const fpvEye = new T.Vector3(),
    fpvLook = new T.Vector3(),
    orbitEye = new T.Vector3(),
    orbitLook = new T.Vector3()
  function resetFpv() {
    firstPerson = false
    fpvTime = -1
    fpvYaw = 0
    fpvPitch = 0
  }
  const overview = () => (terrainScale / 1.42) * Math.max(235, (375 * innerHeight) / innerWidth)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let flight = null, tilt = 0, lift = 0, lastPan = -Infinity
  let lensX = 0, lensY = 0, resized = true
  function depart() {
    // Resolve the final target after poses and chase framing are available.
    flight = { time: 0, orbit: true }
    lastPan = -Infinity
  }
  function takeControl() {
    flight = null
    tx = x
    tz = z
    zoom = distance
    aimAngle = angle
    aimPitch = pitch
    autoAngle = false
    if (following != null) {
      following = null
      resetFpv()
      onPan()
    }
  }
  function panTo(px, pz) {
    if (!Number.isFinite(px) || !Number.isFinite(pz)) return
    const now = performance.now()
    if (now - lastPan > 180 || following != null) {
      takeControl()
      depart()
    } else flight = null // Let a continuous minimap drag steer directly.
    lastPan = now
    tx = clamp(px, -bounds.x, bounds.x)
    tz = clamp(pz, -bounds.z, bounds.z)
  }
  function home() {
    depart()
    following = null
    resetFpv()
    autoAngle = false
    tx = 0
    tz = 15
    zoom = overview()
    aimPitch = 0.79
    aimAngle = nearestAngle(angle, 0)
  }
  function resize() {
    resized = true
    const wasPortrait = camera.aspect < 0.93
    camera.aspect = innerWidth / innerHeight
    const portrait = camera.aspect < 0.93
    if (wasPortrait !== portrait && typeof following === 'number' && zoom < 100)
      zoom *= portrait ? 1.67 : 1 / 1.67
    camera.updateProjectionMatrix()
    // Spend a little more on edges of hair, grass and foliage on small
    // buffers. Never inflate an already large desktop or tablet target.
    const native = Math.min(1.7, devicePixelRatio)
    const budget = Math.sqrt(1_550_000/Math.max(1,innerWidth*innerHeight))
    renderer.setPixelRatio(Math.max(native,Math.min(2,native*1.18,budget)))
    renderer.setSize(innerWidth, innerHeight, false)
    if (zoom > 110) zoom = overview()
  }
  resize()
  home()
  distance = zoom
  flight = null
  addEventListener('resize', resize)
  let manualZoom = false
  const closeRange = () => metre * (camera.aspect < 0.93 ? 21 : 13)
  const closeFollow = () => autoAngle && zoom <= closeRange() && distance <= closeRange()
  function focus(p, follow = false) {
    depart()
    manualZoom = false
    aimAngle = angle
    if (p.type === 'mineral') {
      resetFpv()
      autoAngle = false
      tx = p.x
      tz = p.z
      following = 'mineral:' + p.uid
      zoom = metre * (camera.aspect < 0.93 ? 11 : 7)
      aimPitch = 0.39
      return
    }
    autoAngle = follow && p.type !== 'animal'
    tx = p.x
    tz = p.z
    zoom = follow ? 12 : 32 * campSpacing
    aimPitch = follow ? 0.47 : 0.74
    if (follow && p.type !== 'animal') {
      zoom = p.load ? 7.25 : 5.85
      aimPitch = 0.32
      aimAngle = nearestAngle(angle, p.angle - 0.64)
    }
    if (follow && ['wood', 'forage', 'butcher'].includes(p.action) && p.work) {
      zoom = 9.6
      aimAngle = nearestAngle(angle, -1.05)
      aimPitch = 0.76
    }
    if (follow && p.action === 'fish' && p.work) {
      zoom = 7.94
      aimPitch = 0.54
    }
    if (follow && p.fieldTrip?.role==='pull') {
      zoom=10.4
      aimPitch=.43
      aimAngle=nearestAngle(angle,p.angle+1.24)
    }
    if (follow && p.action === 'hunt' && p.work) {
      zoom = 9.55
      aimAngle = nearestAngle(angle, 0.08)
      aimPitch = 0.41
    }
    if (follow && p.type !== 'animal') zoom *= metre * (camera.aspect < 0.93 ? 1.67 : 1)
    following = follow ? (p.type === 'animal' ? 'wild:' + p.uid : p.id) : null
    if (!follow) resetFpv()
    else if (following !== fpvSubject) {
      fpvYaw = 0
      fpvPitch = 0
      fpvManualFov = false
    }
    if (p.type === 'animal') {
      zoom = Math.max(6.8, (p.kind === 9 ? 10 : 9) * p.profile.scale) * (innerWidth < 700 ? 1.7 : 1)
      const pouncing=p.mouseHunt!=null && p.mouseHunt===posesAt
      if (pouncing) zoom=innerWidth<700 ? 5.8 : 4.1
      zoom *= metre
      // Look across the animal's path from the clearer side of a ridge.
      // Choose once on selection so turning prey can't spin the camera.
      aimPitch = p.kind === 9 ? 0.435 : 0.31
      const floor = height(p.x, p.z)
      const other = pouncing ? null : poses?.wild.get(p.uid)?.other
      const axis = other ? Math.atan2(other.x - p.x, other.z - p.z) : p.angle
      if (other) aimPitch = 0.43
      if (pouncing) aimPitch = 0.72
      let best = Infinity
      for (const turn of pouncing ? [1.32,-1.32] : other
        ? [1.38, -1.38, 1.86, -1.86]
        : [0.91, -0.91, 1.49, -1.49, 2.13, -2.13]) {
        const yaw = axis + turn
        let score = 0.09 * Math.abs(turn)
        for (let l = metre; l < zoom; l += metre) {
          const hill = height(p.x + sin(yaw) * l, p.z + cos(yaw) * l) - floor
          score += Math.max(0, hill - l * Math.tan(aimPitch)) / metre
        }
        if (score < best) {
          best = score
          aimAngle = nearestAngle(angle, yaw)
        }
      }
    }
  }
  // One establishing shot of the current front. Keep the bearing fixed
  // between visits so spreading flames never tug the camera around.
  function focusFront(fire) {
    const patches = fire.cells.length ? fire.cells : fire.scar
    if (!patches.length) return focus(fire)
    const xs = patches.map(c => c.x), zs = patches.map(c => c.z)
    const x0 = Math.min(...xs), x1 = Math.max(...xs)
    const z0 = Math.min(...zs), z1 = Math.max(...zs)
    const drift = fire.cells.length ? 1.2 : 0
    focus({ x:(x0+x1)/2+drift*fire.windX, z:(z0+z1)/2+drift*fire.windZ })
    aimAngle = nearestAngle(angle, Math.atan2(fire.windX, fire.windZ)-1.07)
    aimPitch = fire.cells.length ? 0.44 : 0.67
    zoom = (19+0.83*Math.hypot(x1-x0,z1-z0)) * (camera.aspect<0.93 ? 1.83 : 1)
  }
  function scale(f) {
    if (firstPerson && following != null) {
      const prof = bioVision ? fpvProfile : HUMAN_VISION
      fpvManualFov = true
      fpvFov = clamp(fpvFov * f, prof.minFov, prof.maxFov)
      return
    }
    // A chase can be framed much wider than the default orbit. Start
    // pinching at the current distance, not the original follow preset.
    if (!manualZoom && !flight && following != null) zoom = distance
    manualZoom = true
    zoom = clamp(zoom * f, metre * (following != null ? 4.25 : 5.3), overview() * 1.34)
    if (zoom > closeRange() && (autoAngle || flight?.orbit)) {
      if (flight) flight.orbit = false
      aimAngle = angle
      aimPitch = pitch
    }
  }
  const pointers = new Map()
  let drag, pair, multi = false, suppressDoubleTap = -Infinity
  function orbitBy(yaw, elevation) {
    if (flight?.orbit || autoAngle) {
      if (flight) flight.orbit = false
      aimAngle = angle
      aimPitch = pitch
    }
    autoAngle = false
    aimAngle += yaw
    aimPitch = clamp(aimPitch + elevation, 0.26, 1.47)
  }
  function applyPair() {
    if (!pair || pointers.size !== 2) return
    const { yaw, pitch, factor } = pair(...pointers.values())
    if (yaw || pitch) {
      if (firstPerson && following != null) {
        fpvYaw = clamp(fpvYaw + yaw, -2.25, 2.25)
        fpvPitch = clamp(fpvPitch - pitch, -0.82, 0.72)
      } else orbitBy(yaw, pitch)
    }
    if (factor !== 1) scale(factor)
  }
  let movie = null, compose = null, saved = null
  function film(shot) {
    if (shot && !movie) {
      // Preserve the user's orbit and target independently of the cast.
      saved = { tx, tz, zoom, aimAngle, aimPitch, following, autoAngle, manualZoom,
        aspect: camera.aspect }
      compose = movieCamera(height, metre)
      canvas.onpointercancel()
      flight = null
      following = null
      resetFpv()
    } else if (movie && !shot) {
      ;({ tx, tz, zoom, aimAngle, aimPitch, following, autoAngle, manualZoom } = saved)
      if (zoom > 110 && saved.aspect !== camera.aspect) zoom = overview()
      else if ((saved.aspect < .93) !== (camera.aspect < .93) && typeof following === 'number' && zoom < 100)
        zoom *= saved.aspect < .93 ? 1/1.67 : 1.67
      aimAngle = nearestAngle(angle, aimAngle)
      compose = saved = null
      depart()
    }
    movie = shot
  }
  canvas.onpointerdown = (e) => {
    if (movie) return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, e)
    if (pointers.size > 1) {
      multi = true
      drag = null
      pair = pointers.size === 2 ? twoFingerCamera(...pointers.values()) : null
      return
    }
    // Pointer capture sends the release to the canvas. Preserve a label
    // tap, but never activate it after a drag or a multi-touch gesture.
    const label = e.target === canvas ? null : e.target.closest('button[data-a]')
    drag = { label, x: e.clientX, y: e.clientY, moved: false, rotate: e.button === 2 || e.shiftKey }
  }
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, e)
    if (!drag || multi) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (!drag.moved && Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 8 : 3)) return
    if (firstPerson && following != null) {
      drag.moved = true
      drag.x = e.clientX
      drag.y = e.clientY
      fpvYaw = clamp(fpvYaw - dx * 0.0065, -2.25, 2.25)
      fpvPitch = clamp(fpvPitch - dy * 0.0055, -0.82, 0.72)
      return
    }
    if (!drag.panning && !drag.rotate) {
      takeControl()
      drag.panning = true
    }
    drag.moved = true
    drag.x = e.clientX
    drag.y = e.clientY
    if (drag.rotate) {
      orbitBy(-dx * 0.006, dy * 0.005)
    } else {
      const f = (0.64 * distance) / innerHeight
      tx = clamp(tx - f * (dx * cos(angle) + (dy * sin(angle)) / sin(pitch)), -bounds.x, bounds.x)
      tz = clamp(tz - f * (-dx * sin(angle) + (dy * cos(angle)) / sin(pitch)), -bounds.z, bounds.z)
    }
  }
  canvas.onpointerup = (e) => {
    if (!pointers.has(e.pointerId)) return
    applyPair()
    pointers.delete(e.pointerId)
    if (multi) {
      // Ignore the trailing finger until it lifts. Even a small release
      // movement would otherwise detach the camera from the subject.
      pair = pointers.size === 2 ? twoFingerCamera(...pointers.values()) : null
      if (!pointers.size) {
        multi = false
        suppressDoubleTap = performance.now() + 350
      }
      return
    }
    if (drag && !drag.moved && !drag.rotate) {
      if (drag.label) {
        const { label } = drag
        drag = null
        label.click()
        return
      }
      let best = Math.max(10, (innerHeight / distance) * 0.93 * metre),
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
    pair = null
    multi = false
  }
  canvas.onlostpointercapture = e => {
    if (pointers.has(e.pointerId)) canvas.onpointercancel()
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    if (movie) return
    const step = firstPerson || distance < 60 * metre ? 0.00155 : 0.0038
    scale(Math.exp(clamp(e.deltaY * step, -0.65, 0.65)))
  }
  canvas.ondblclick = (e) => {
    if (multi || performance.now() < suppressDoubleTap) return
    if (firstPerson && following != null) {
      fpvYaw = 0
      fpvPitch = 0
      return
    }
    if (movie || following != null) return
    const ray = new T.Raycaster()
    ray.setFromCamera(
      new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2),
      camera,
    )
    const hit = ray.intersectObject(ground)[0]
    if (hit) {
      depart()
      tx = hit.point.x
      tz = hit.point.z
      scale(distance > 180 * metre ? 0.2 : 0.52)
    }
  }
  // Only actor motion follows the simulation rate during time compression.
  let ambientTime = 0, lastMotion = 0
  function draw(w, t, dt, motion, selected, offset, offsetY, slow = false, escaping, quiet = false, moving = true) {
    applyPair()
    if (!quiet) ambientTime += Math.max(0, motion - lastMotion)
    lastMotion = motion
    const clock = ambientTime
    places(w)
    if (slow && (!tracks || frameWorld !== w || frameHour !== w.time)) {
      tracks = forecast(w, layout, huntingPitch, poses, metre)
      frameWorld = w
      frameHour = w.time
    } else if (!slow) {
      tracks = frameWorld = null
    }
    gesture = motion
    camps = w.tribes.filter((c) => c.size && !c.relocation)
    huts.forEach((hut, i) => {
      const camp = camps.find((c) => sites[i].x === c.x && sites[i].z === c.z)
      const show = !!camp
      if (show) hut.populate(shelterSize(camp, poses))
      if (show !== hut.visible) {
        hut.visible = show
        renderer.shadowMap.needsUpdate = true
      }
    })
    duels.clear()
    for (const e of w.relations?.history || []) {
      if (e.at !== w.time) break
      if (e.type !== 'internal' && e.type !== 'external') continue
      const a = w.people[e.id],
        b = w.people[e.peer]
      if (!poses.get(a.id)?.restUntil && !poses.get(b.id)?.restUntil && Math.hypot(a.x - b.x, a.z - b.z) < 0.9) {
        duels.set(e.id, 1)
        duels.set(e.peer, -1)
      }
    }
    resolveFrame(w,t)
    const instant = reduced.matches || !!movie?.reduced
    const a = instant ? 1 : 1 - Math.exp(-dt * 13)
    const sceneFrame = movie && compose(movie, positions, camera.aspect, dt, w.time)
    let follow =
        typeof following === 'string'
          ? following.startsWith('mineral:')
            ? w.deposits?.find((d) => 'mineral:' + d.uid === following)
            : following.startsWith('camp:')
              ? null
              : w.animals.find((b) => 'wild:' + b.uid === following && !b.dead)
          : w.people[following]
    const pouncing=slow && !sceneFrame && follow?.mouseHunt===w.time && !manualZoom
    const closePaws=pouncing ? 1-ease((t-0.47)/0.38) : 0
    let framing = zoom,
      chaseWidth = 0
    quarry = null
    chaseLane = null
    wet = !!w.weather
    if (sceneFrame) {
      flight = null
      follow = positions.has(movie.subject) ? movie.subject : null
      selected = follow?.type === 'animal' ? null : follow?.id
      quarry = positions.has(movie.partner) ? movie.partner : null
      chaseWidth = Math.min(4.5 * metre, sceneFrame.span * .34 + .95 * metre)
      tx = sceneFrame.x
      tz = sceneFrame.z
      if (quarry && (movie.kind === 'hunt' || movie.kind === 'wolf')) {
        // Keep the sight line to both runners clear in a passing herd.
        const s = sin(sceneFrame.angle), c = cos(sceneFrame.angle)
        chaseLane = (px, pz, radius) => {
          const u = px - tx, v = pz - tz
          const depth = u*s + v*c
          return depth > .08 && depth < 5 + radius &&
            Math.abs(u*c - v*s) < sceneFrame.span * .5 + radius
        }
      }
      if (sceneFrame.cut) tilt = lift = 0
    } else if (follow?.type === 'mineral') {
      tx = follow.x
      tz = follow.z
    } else if (follow) {
      ;[tx, tz] = position(follow, t)
      const spot = follow.type === 'animal' ? poses.wild.get(follow.uid) : poses.get(follow.id)
      const other = pouncing ? null : tracks?.throws?.get(follow.id)?.target || spot?.quarry || spot?.threat || spot?.other || escaping
      if (other && !other.dead && !other.died) quarry = other
      if (spot?.rush && closeFollow() && !manualZoom) {
        // Keep the side-on action legible if another herd crosses the rush.
        const s = sin(spot.a),
          c = cos(spot.a)
        chaseLane = (x, z, r) => {
          const u = x - spot.x,
            v = z - spot.z
          const along = u * s + v * c
          return along > -r && along < 7 + r && Math.abs(u * c - v * s) < 1.02 + r
        }
      }
      if (quarry) {
        const [px, pz] = position(other, t)
        // At metre scale a short horizontal gap can hide a steep drop.
        // Frame the actual separation and keep the focal point on the
        // followed animal when the other runner crosses a ridge.
        const rise=height(px,pz)-height(tx,tz)
        const gap = Math.hypot(px - tx, pz - tz, rise)
        const weight = 1 - ease((gap / metre - 24) / 18)
        const pairRange = (gap + (other.kind===9?5.3:2.35) * metre) * Math.max(1.34, 1.75 / camera.aspect)
        if (!manualZoom) framing = Math.max(zoom, weight * pairRange)
        if (follow.type === 'animal' && weight > 0) {
          chaseWidth = Math.min(5.2 * metre, 1.26 * metre + gap * 0.38) * weight
          // Keep the entire stretch between the animals clear of foreground occlusion.
          chaseLane = (x, z, r) => {
            const u = x - tx,
              v = z - tz
            const depth = u * sin(angle) + v * cos(angle)
            return (
              depth > -0.36 &&
              depth < 5 + r &&
              Math.abs(u * cos(angle) - v * sin(angle)) < chaseWidth + r
            )
          }
        }
        // Shift from the pair to the selected runner gradually as the
        // user zooms in. Keep both in frame while zooming out.
        const pairWeight = manualZoom ? ease((zoom / pairRange - .48) / .52) : 1
        const middle = (chaseLane ? 0.5 : 0.46)*weight*pairWeight
        const base=height(tx,tz)
        const mx=tx+(px-tx)*middle, mz=tz+(pz-tz)*middle
        if(Math.abs(height(mx,mz)-base-rise*middle)<metre){
          tx=mx
          tz=mz
        }
      }
      if(follow.fieldTrip?.role==='pull' && !manualZoom){
        framing=Math.max(framing,10.4*metre)
        const leg=tracks?.sleds.get(follow.fieldTrip.uid)
        const yaw=leg?.angle??follow.angle
        const slot=leg?.crew.indexOf(follow.id)??-1
        if(slot>=0){
          const offset=(.2-Math.floor(slot/2)*1.25)*metre
          tx+=sin(yaw)*offset
          tz+=cos(yaw)*offset
        }
      }
      const composing = flight ? flight.orbit && !flight.path && autoAngle : closeFollow()
      if (closePaws) {
        const facing=position(follow,t)[3].facing, ahead=0.46*animalSize(follow,w.time)*metre*closePaws
        tx+=sin(facing)*ahead
        tz+=cos(facing)*ahead
        chaseLane=(px,pz,r)=>Math.hypot(px-tx,pz-tz)<(1.05+r)*closePaws
      }
      if (!pouncing && composing && framing <= closeRange() && spot && slow && !instant) {
        let dir
        if (follow.action === 'study' && spot.a != null) {
          aimPitch = 0.39
          dir = spot.a + 1.24
        } else if(follow.fieldTrip?.role==='pull'){
          dir=follow.angle+1.24
          aimPitch=.43
        } else if (spot.delivery) {
          dir = 1.3
          aimPitch = 0.55
        } else if (follow.load) {
          const c = w.tribes[follow.tribe]
          dir = Math.atan2(c.x - follow.x, c.z - follow.z) + 0.94
          if (Math.hypot(c.x - follow.x, c.z - follow.z) < 5.35) dir = 1.3
          aimPitch = 0.397
        } else if (spot.asleep && spot.hut) {
          dir = spot.hut.a + PI + 0.58
          aimPitch = 0.48
        } else if (follow.action === 'fish' && spot.a != null) {
          dir = spot.a + 1.39
          aimPitch = 0.36
        } else if (spot.quarry || spot.threat) {
          aimPitch = 0.34
          dir = (spot.a ?? follow.angle) + 1.49
        } else if (spot.item) {
          aimPitch = spot.item.type === 'animal' ? 0.39 : 0.594
          dir = 0.08
        }
        if (dir != null) aimAngle = nearestAngle(angle, dir)
      }
      if (follow.action === 'study' && spot?.a != null) {
        tx += 0.55 * metre * sin(spot.a)
        tz += 0.55 * metre * cos(spot.a)
      }
      if (follow.action === 'fish' && spot?.a != null) {
        tx += 0.75 * metre * sin(spot.a)
        tz += 0.75 * metre * cos(spot.a)
      }
      if (!spot?.quarry && spot?.item && distance > 6 * metre) {
        tx += (spot.item.x - tx) * 0.41
        tz += (spot.item.z - tz) * 0.41
      }
    } else if (typeof following === 'string' && following.startsWith('camp:')) {
      const camp = w.tribes[following.slice(5)]
      if (camp) [tx, tz] = [camp.x, camp.z]
    }
    const focalHeight = metre * (
      follow?.type === 'animal'
        ? follow.body *
          follow.profile.scale * (1-0.52*closePaws) *
          (0.46 + 0.54 * Math.sqrt(clamp((w.time - follow.born) / follow.maturity)))
        : follow && poses.get(follow.id)?.asleep
          ? 0.35
          : follow?.body
            ? Math.max(0.43, (0.98 * follow.body.height) / 163)
            : 0.89)
    // Follow resolved motion directly at ground level. Even a frame of lag
    // can otherwise put the subject metres outside a portrait shot.
    const pan = follow && framing < 60 * metre ? 1 : chaseLane && !instant ? 1 - Math.exp(-dt * 22) : a
    if (instant) flight = null
    const orbit = flight?.orbit
    if (sceneFrame) {
      ;({ x, z, angle, pitch, distance } = sceneFrame)
    } else if (flight) {
      if (!flight.path) {
        flight.x = tx
        flight.z = tz
        flight.distance = framing
        flight.path = cameraFlight(
          { x, z, angle, pitch, distance },
          { x: tx, z: tz, angle: aimAngle, pitch: aimPitch, distance: framing },
          camera.aspect,
        )
        // A slow frame before selection belongs to the previous shot.
        flight.time = Math.min(dt, 1 / 30)
      } else {
        flight.time += dt
        flight.x += (tx - flight.x) * pan
        flight.z += (tz - flight.z) * pan
        flight.distance += (framing - flight.distance) * a
      }
      const shot = flight.path.sample(flight.time, flight.x, flight.z, flight.distance)
      x = shot.x
      z = shot.z
      distance = shot.distance
      if (orbit) {
        angle = shot.angle
        pitch = shot.pitch
      }
      if (flight.time >= flight.path.duration) flight = null
    } else {
      x += (tx - x) * pan
      z += (tz - z) * pan
      distance += (framing - distance) * a
    }
    if (!sceneFrame && !orbit) {
      if (autoAngle && !instant) {
        if (slow && closeFollow() && framing <= closeRange()) {
          angle = easeTurn(angle, aimAngle, dt, 1.45)
          pitch = easeTurn(pitch, aimPitch, dt, 0.63)
        }
      } else {
        angle += (aimAngle - angle) * a
        pitch += (aimPitch - pitch) * a
      }
    }
    const canFpv = !sceneFrame && !!follow && follow.type !== 'mineral'
    if (firstPerson && !canFpv) resetFpv()
    const fpvTarget = firstPerson && canFpv ? 1 : 0
    if (instant) fpvBlend = fpvTarget
    else fpvBlend += (fpvTarget - fpvBlend) * (1 - Math.exp(-dt * 9.5))
    if (Math.abs(fpvBlend - fpvTarget) < 0.002) fpvBlend = fpvTarget
    cut.value =
      fpvBlend > 0.35
        ? 0
        : follow && (distance < 38 || chaseWidth > 0)
        ? follow.type !== 'animal' && poses.get(follow.id)?.asleep
          ? 0.785
          : Math.max(
              focalHeight / metre,
              chaseWidth / metre,
              chaseLane
                ? 2.89
                : follow.action === 'hunt' || follow.action === 'butcher'
                  ? 2.12
                  : 1.28,
            )
        : 0
    if (follow) tracking.value.set(tx, sceneFrame?.y ?? height(tx, tz) + focalHeight, tz)
    const groundY = Math.max(0, height(x, z))
    const local = clamp((115 - distance) / 74)
    if (sceneFrame) y = sceneFrame.y
    else y += ((groundY + focalHeight) * local - y) * (distance < 60 * metre ? 1 : a)
    y = Math.max(y, (groundY + 0.22 * metre) * local)
    // Clear the crest immediately, then settle gently instead of dropping
    // the camera as soon as the last obstructing triangle goes out of view.
    const decay = instant ? 0 : Math.exp(-dt * 8)
    tilt = Math.max(terrainPitch(height, x, y, z, angle, pitch, distance, metre), tilt * decay)
    const elevation = Math.min(1.53, pitch + tilt)
    orbitEye.set(
      x + sin(angle) * cos(elevation) * distance,
      y + sin(elevation) * distance,
      z + cos(angle) * cos(elevation) * distance,
    )
    lift = Math.max(0, height(orbitEye.x, orbitEye.z) + 0.4 * metre - orbitEye.y, lift * decay)
    orbitEye.y += lift
    orbitLook.set(x, y, z)
    if (fpvBlend > 0 && canFpv) {
      fpvProfile = visionProfile(follow)
      const activeProf = bioVision ? fpvProfile : HUMAN_VISION
      if (!fpvManualFov) {
        if (instant) fpvFov = activeProf.fov
        else fpvFov += (activeProf.fov - fpvFov) * (1 - Math.exp(-dt * 8))
      }
      const [fx, fz, fv, path] = position(follow, t)
      const fpath = path ?? {walk:0,run:0,facing:follow.angle}
      const elapsed = (w.time+t-fpvTime)*3600
      const reset = following!==fpvSubject || elapsed<0 || elapsed>1 || instant
      fpvTime = w.time+t
      const up = fpath.clearance || 0
      vertical = reset ? up : landing(vertical,up,elapsed)
      if (reset || quiet) gaitStrength = 0
      else if (elapsed>0) gaitStrength = clamp((8 - elapsed/Math.max(.001,dt))/7)
      const fy = height(fx, fz) + vertical
      let desiredHeading = fpath.facing ?? follow.angle ?? 0
      if (quarry && !fpvYaw) {
        const [qx, qz] = position(quarry, t)
        const toQ = Math.atan2(qx - fx, qz - fz)
        const diff = Math.atan2(Math.sin(toQ - desiredHeading), Math.cos(toQ - desiredHeading))
        if (Math.abs(diff) < 1.1 && Math.hypot(qx-fx,qz-fz)<28*metre) desiredHeading += diff * 0.45
      }
      if (reset) {
        fpvSubject = following
        fpvHeading = desiredHeading
      } else {
        const hDelta = Math.atan2(Math.sin(desiredHeading - fpvHeading), Math.cos(desiredHeading - fpvHeading))
        if (elapsed>0) fpvHeading += hDelta * (1 - Math.exp(-dt * 7.5))
      }
      const gazeYaw = fpvHeading + fpvYaw
      const wild = follow.type === 'animal'
      const scale = wild ? animalSize(follow,w.time) : physique(follow,age(w,follow)).scale
      const gait = eyeMotion(fpath, wild ? follow.kind : null, scale, sin(gesture*1.41), gaitStrength)
      const bodyYaw = fpath.facing ?? fpvHeading
      const ahead = 3.5 * metre
      const grade = (height(fx+sin(gazeYaw)*ahead,fz+cos(gazeYaw)*ahead)-height(fx,fz))/ahead
      let eyeHeight, forward, basePitch
      if (wild) {
        const k = follow.kind
        eyeHeight = [1.69,1.09,.95,1.18,1.69,1.69,1.07,1.07,1.18,1.36][k]
        forward = k === 9 ? 1.15 : k === 2 ? .59 : .78
        basePitch = -.085
      } else {
        const sleeping = fpath.sleep > .52
        const actor = Object.assign(Object.create(follow), {frame:fpath,strideSpeed:fv})
        if(fpath.cast)actor.action='fish'
        if (actor.action==='fish' && fpath.atSite && fpath.bank) actor.work={action:'fish',at:w.time}
        if(fpath.cast && actor.cargo==='fish')actor.load=0
        const g = bodyPose(actor,w.time,gesture,sin(fpath.stridePhase??0)*fv,sleeping)
        // Avoid repeated head dips from striking or picking when time
        // is compressed or the viewer has requested reduced motion.
        const bend = instant || quiet ? (g.task==='fish' ? .16 : 0) : g.bend
        eyeHeight = sleeping ? .36 : 1.66 - bend * .77 - .085*g.run
        forward = sleeping ? .2 : (g.task==='fish' ? .113 : .075) + bend*.35 + .116*g.run
        const fishing = g.task==='fish' && !fv
        basePitch = sleeping ? .12 : fishing ? -.615-.10*g.strain*gaitStrength : -.17-.86*bend
      }
      // Settle working posture independently of the footfalls. A new task
      // changes the gaze gradually, while manual look remains responsive.
      const easePose = reset ? 1 : elapsed>0 ? 1-Math.exp(-dt*12) : 0
      eyeLevel += (eyeHeight-eyeLevel)*easePose
      lean += (forward-lean)*easePose
      gaze += (basePitch-gaze)*easePose
      const offset = (lean*scale + gait.surge)*metre
      const ex = fx + sin(bodyYaw)*offset + cos(bodyYaw)*gait.side*metre
      const ez = fz + cos(bodyYaw)*offset - sin(bodyYaw)*gait.side*metre
      fpvEye.set(ex,Math.max(height(ex,ez)+.12*metre,fy+(eyeLevel*scale+gait.height)*metre),ez)
      const lookPitch = clamp(gaze+fpvPitch+gait.pitch+clamp(grade,-.34,.34)*.6, -1.32, 1.09)
      const lookDist = 3*metre
      fpvLook.set(
        fpvEye.x + sin(gazeYaw) * cos(lookPitch) * lookDist,
        fpvEye.y + sin(lookPitch) * lookDist,
        fpvEye.z + cos(gazeYaw) * cos(lookPitch) * lookDist,
      )
      const u = fpvBlend * fpvBlend * (3 - 2 * fpvBlend)
      camera.position.lerpVectors(orbitEye, fpvEye, u)
      camera.quaternion.setFromRotationMatrix(cameraBasis.lookAt(orbitEye,orbitLook,camera.up))
      eyeRotation.setFromRotationMatrix(cameraBasis.lookAt(fpvEye,fpvLook,camera.up))
      camera.quaternion.slerp(eyeRotation,u)
      camera.rotateZ(gait.roll*u)
      const nextFov = 36 + (fpvFov + (fpvManualFov ? 0 : gait.fov) - 36) * u
      if (Math.abs(camera.fov - nextFov) > 0.02) {
        camera.fov = nextFov
        camera.updateProjectionMatrix()
      }
    } else {
      camera.position.copy(orbitEye)
      camera.lookAt(orbitLook)
      if (Math.abs(camera.fov - 36) > 0.02) {
        camera.fov = 36
        camera.updateProjectionMatrix()
      }
    }
    // Keep enough depth precision across the full island-to-eye zoom range.
    const clip = fpvBlend > 0 ? 0.06 * metre : clamp(distance * 0.012, 0.06 * metre, 0.25)
    if (camera.near !== clip) {
      camera.near = clip
      camera.updateProjectionMatrix()
    }
    const eye = camera.position
    if (follow) sight.copy(camera.position).sub(tracking.value).normalize()
    // Slide the composition with the panel without changing the lens or
    // rotating the camera. On small screens keep the subject above the sheet.
    const shift = instant || resized || sceneFrame?.cut ? 1 : 1 - Math.exp(-dt * 19)
    lensX += (offset - lensX) * shift
    lensY += (offsetY - lensY) * shift
    if (innerWidth <= 760 || innerHeight <= 610) {
      lensX = Math.max(lensX, offset - innerWidth * 0.09)
      lensY = Math.max(lensY, offsetY - innerHeight * 0.06)
    }
    if (Math.abs(lensX - offset) < 0.1) lensX = offset
    if (Math.abs(lensY - offsetY) < 0.1) lensY = offsetY
    resized = false
    if (lensX || lensY)
      camera.setViewOffset(innerWidth, innerHeight, lensX, lensY, innerWidth, innerHeight)
    else if (camera.view?.enabled) camera.clearViewOffset()
    camera.updateMatrixWorld()
    const day = quiet ? 1 : clamp((sin(((((w.time + t) % 24) - 6) * PI) / 12) + 0.19) * 1.8)
    const rain = !quiet && w.weather
    uniforms.time.value = clock
    uniforms.day.value = day
    uniforms.rain.value = rain ? 1 : 0
    updateWoods(camera, eye.y - height(eye.x, eye.z))
    // A wide chase frame can keep its orbit tens of metres from the
    // action. During the transition, move the detail window to the eye.
    const blend = canFpv ? fpvBlend*fpvBlend*(3-2*fpvBlend) : 0
    const focusX = x + (eye.x-x)*blend, focusZ = z + (eye.z-z)*blend
    detailRange = distance*(1-blend)+3*metre*blend
    grass(focusX,focusZ,detailRange,shelters)
    sward(focusX,focusZ,detailRange,camps,positions.get(follow),positions.get(quarry))
    sunlight(focusX,focusZ,clock,detailRange,day,rain,motion)
    if (closePaws) {
      const fill=closePaws*(1-day)
      hemi.intensity+=0.7*fill
      bounce.intensity+=1.3*fill
      rim.intensity+=0.7*fill
    }
    autumn.value = season(w) === 2 && w.setup?.zone !== 'tropics' ? 0.86 : 0
    ground.material.color.set(zoneFor(w).tint[season(w)])
    if (w.natureDynamics && !weatherEffects)
      weatherEffects = natureVisual(scene, ground, forest, height, uniforms)
    weatherEffects?.(w, clock, quiet || instant)
    for (const m of meshes) m.count = 0
    clickable.length = 0
    ring.visible = false
    ring.scale.setScalar(1)
    if (w.magic) for (const d of w.deposits) mineral(d, w.time, clock, follow)
    fire.start()
    for (const halo of halos) halo.visible = false
    for (const [i, p] of camps.entries()) {
      if (distance < 240 * metre && Math.hypot(p.x - tx, p.z - tz) < 240 * metre) {
        const store = storeSite(p, metre)
        supplyRack(model(store.x, height(store.x, store.z), store.z, 0, metre), wildlife, p)
      }
      if (p.ashAt && w.time - p.ashAt < 12 && distance < 125) {
        const strength = 1 - (w.time - p.ashAt) / 12
        for (let j = 0; j < 108; j++) {
          const t = (clock * 0.19 + j * 0.471) % 1
          const x = p.x + 7 * sin(j * 2.4) + t * 2
          const z = p.z + 7 * cos(j * 1.77)
          const r = (0.03 + (j % 4) * 0.018) * strength
          put(round, x, height(x, z) + (1 - t) * 9, z, r, r * 0.68, r, j % 3 ? 0x656467 : 0xdbcac0)
        }
      }
      const halo = halos[i]
      const h = height(p.x, p.z)
      halo.position.set(p.x, h + 0.85 * metre, p.z)
      halo.scale.setScalar((follow && distance < 20 * metre ? 2.45 : 4.3) + 0.28 * sin(clock * 2)).multiplyScalar(metre)
      halo.visible = p.fire > 0
      if (halo.visible) {
        if (!obstructs(p.x, h + 0.74 * metre, p.z, 0.76 * metre)) fire.draw(p, h)
        for (let j = 0; j < 10; j++) {
          const drift = (clock * 0.55 + j * 0.43) % 1
          put(
            light,
            p.x + metre * (0.32 * cos(j * 2.4) + drift * 0.25),
            h + metre * (0.6 + drift * 1.76),
            p.z + 0.22 * metre * sin(j * 2.4),
            0.026 * metre,
            0.061 * metre,
            0.024 * metre,
            0xffb640,
          )
        }
        for (let j = 0; j < 12; j++) {
          const v = (j + clock * 1.6) % 12,
            d = metre * (1.67 + 0.219 * v)
          if (obstructs(p.x + v * v * 0.024 * metre, h + metre * (1.26 + v * 0.49), p.z, d + 0.64 * metre)) continue
          put(
            smoke,
            p.x + v * v * 0.024 * metre + sin(v) * 0.2 * metre,
            h + metre * (1.26 + v * 0.49),
            p.z + 0.22 * metre * cos(v),
            d,
            d,
            d,
            0xf5ebd7,
            angle,
            -pitch,
          )
        }
      }
    }
    if (rain) {
      // A world-aligned volume follows the camera. Wrapping only happens
      // at its edges, keeping drops in place while the player pans.
      const close = distance < 65 * metre
      const span = close ? Math.max(14 * metre, distance * 1.68) : 2 * bounds.x
      const spanY = close ? 16 * metre : 30
      const dim = close ? 0.009 * metre : 0.029
      const fall = clock * 15 * (close ? metre : 1),
        baseHeight = close ? height(x, z) - 2 * metre : 0
      const shift = (coord, at) => coord + Math.round((at - coord) / span) * span
      for (const [u, v, h] of drops) {
        const lift = h - fall
        const rise = lift - Math.floor(lift / spanY) * spanY
        const px = shift(u - 0.145 * rise, x),
          pz = shift(v, z)
        const py = rise + baseHeight
        put(
          drizzle,
          px,
          py,
          pz,
          dim,
          close ? 0.28 * metre : 0.65,
          1,
          day > 0.4 ? 0xc6e1ea : 0x9db1cb,
          angle,
          0,
          0.145 * cos(angle),
        )
        if (close && py > 0 && py < 0.37 * metre && height(px, pz) < -0.08) {
          const rad = 0.17 * metre * (1 - py / (0.37 * metre))
          put(wave, px, 0.014 * metre, pz, rad, 1, rad, 0xb7d4da)
        }
      }
    }
    // Surface flashes give the observer a way to spot productive pools.
    if (!quiet && distance < 100)
      for (const reach of w.fish) {
        for (let j = 0; j < Math.min(8,Math.ceil(reach.available / 10)); j++) {
          const beat = clock * (0.82 + 0.14 * cos(j)) + reach.uid + j * 2.4
          const {x:u,z:v}=offshore(reach,metre,j,beat)
          if (height(u, v) > -0.045 * metre) continue
          const l = metre * ((reach.grayling?.38:.31) + .032 * sin(j * 9 + reach.uid))
          const yaw = Math.atan2(-sin(beat), 0.82 * cos(beat)) + 0.13 * sin(clock * 11 + j)
          put(
            trout,
            u,
            0.008 * metre,
            v,
            l,
            l * 0.81,
            l,
            j % 3 ? 0xffffff : 0xffe6c6,
            yaw,
            0,
            0.24 * cos(beat * 6),
          )
          const t = (clock * 0.71 + 0.381 * j + reach.uid * 0.53) % 1
          if (t < 0.51) {
            const r = (0.1 + t * 1.15) * l
            put(
              wave,
              u - sin(yaw) * l * 0.43,
              0.016 * metre,
              v - cos(yaw) * l * 0.43,
              r,
              1,
              1.67 * r,
              0xd4eee3,
              yaw,
            )
          }
        }
      }
    for (const g of w.groves) {
      if (covered.has(g)) continue
      if (
        follow &&
        distance < 38 &&
        (follow.action !== 'forage' || follow.load) &&
        Math.hypot(tx - g.x, tz - g.z) < 1.23 * metre
      )
        continue
      const h = height(g.x, g.z)
      if (obstructs(g.x, h + 0.39 * metre, g.z, 0.52 * metre) && (follow?.action !== 'forage' || follow.load))
        continue
      const growth = metre * (g.mature > w.time ? 0.42 : 1)
      const rich =
        distance < 38 &&
        Math.hypot(g.x - tx, g.z - tz) < 16 * metre &&
        shrubs.count < shrubs.instanceMatrix.count
      if (rich)
        put(shrubs, g.x, h, g.z, growth, growth, growth, g.available ? 0xffffff : 0xbc976d, g.uid)
      else
        put(
          round,
          g.x,
          h + 0.22 * growth,
          g.z,
          1.21 * growth,
          0.91 * growth,
          1.14 * growth,
          g.available ? 0x345826 : 0x857645,
        )
      if (distance < 55 * metre && Math.hypot(g.x - tx, g.z - tz) < 30 * metre) {
        const foliage = model(g.x, h, g.z, g.uid, growth)
        for (let i = 0; i < 7; i++) {
          const a = i * 2.399
          const r = 0.29 + 0.104 * sin(a * 7)
          if (!rich)
            foliage(
              round,
              r * sin(a),
              0.33 + 0.12 * cos(3 * a),
              r * cos(a),
              0.59,
              0.48,
              0.56,
              g.available ? [0x62913c, 0x83a745, 0x497e40, 0x346443][i % 4] : 0x93824c,
            )
          if (g.amount >= 1 && i < Math.ceil(g.amount * 0.72)) {
            foliage(
              round,
              1.53 * r * sin(a),
              (rich ? 0.596 : 0.493) + 0.14 * cos(3 * a),
              1.53 * r * cos(a),
              0.143,
              0.161,
              0.143,
              [0xdd4b28, 0xffbd3d, 0x833e61][g.kind % 3],
            )
          }
        }
        continue
      }
      if (g.amount >= 1)
        for (let i = 0; i < 3; i++)
          put(
            round,
            g.x + 0.37 * growth * cos(i * 2),
            h + 0.51 * growth,
            g.z + 0.37 * growth * sin(i * 2),
            0.23 * growth,
            0.26 * growth,
            0.23 * growth,
            [0xb63126, 0xffb643, 0x793655][g.kind % 3],
          )
    }
    if (distance < 120) {
      for (const b of w.wood) {
        if (covered.has(b)) continue
        if (
          follow &&
          distance < 38 &&
          (follow.action === 'hunt' || follow.action === 'butcher') &&
          Math.hypot(tx - b.x - 0.83 * metre, tz - b.z) < 2.4 * metre
        )
          continue
        for (let i = 0; i < Math.ceil(b.available / 2); i++)
          put(
            branch,
            b.x + 0.83 * metre,
            height(b.x, b.z) + (0.135 + i * 0.112) * metre,
            b.z + 0.21 * i * metre,
            0.14 * metre,
            1.16 * metre,
            0.16 * metre,
            0x704326,
            i * 0.32,
            PI / 2,
          )
      }
      for(const s of w.fieldSites??[]){
        const sled=s.sled
        if(!sled)continue
        const to=tracks?.sleds.get(s.uid)??sled
        const yaw=to.angle??0
        const u=sled.x+(to.x-sled.x)*t,r=sled.z+(to.z-sled.z)*t
        const rack=model(u,height(u,r),r,yaw,metre)
        for(const id of to.active??to.crew){
          const p=w.people[id]
          if(!p || p.died || p.fieldTrip?.role!=='pull')continue
          const [px,pz]=position(p,t)
          const dx=px-sin(yaw)*.16*metre,dz=pz-cos(yaw)*.16*metre
          const gap=Math.hypot(dx-u,dz-r)
          if(gap>5*metre)continue
          const start=height(u,r)+.44*metre,end=height(px,pz)+.87*metre
          put(wildlife.shaft,dx,end,dz,.04*metre,.62*metre,.04*metre,0x956744,yaw,0,PI/2)
          put(wildlife.shaft,(dx+u)/2,(start+end)/2,(dz+r)/2,
            .03*metre,Math.hypot(gap,end-start),.03*metre,0xb19862,Math.atan2(dx-u,dz-r),Math.atan2(gap,end-start))
        }
        for(const j of [-1,1])rack(wildlife.shaft,.49*j,.44,0,.088,3.8,.088,0x835d39,1.33)
        for(let i=0;i<6;i++)rack(wildlife.shaft,0,.12+i*.055,-1.34+.23*i,.06,1.16,.06,0x735031,0,PI/2)
        const bulk=Math.cbrt(loadWeight(sled.cargo)/200)
        for(const j of [-1,1]){
          rack(wildlife.round,j*.24,.44,-.82,.66,.48*bulk,1.55,0x794731,-.18)
          rack(wildlife.round,j*.21,.48+.25*bulk,-.84,.5,.34*bulk,1.35,0x94634b,-.18)
        }
        for(const z of [-1.22,-.49]){
          rack(wildlife.shaft,0,.48+.41*bulk+(z+.82)*.18,z,.035,1.01,.035,0xd0ae79,0,PI/2)
          for(const j of [-1,1])rack(wildlife.shaft,j*.51,.39+.15*bulk+(z+.82)*.18,z,.035,.25+.54*bulk,.035,0xd0ae79)
        }
      }
      for (const c of w.carcasses)
        if (c.available && c.kind!==9) {
          const ground = height(c.x, c.z)
          const close = distance < 45 * metre && Math.hypot(c.x - tx, c.z - tz) < 22
          const k = carcassScale(c, metre)
          if (!close) {
            put(round, c.x, ground + 0.23 * k, c.z, k, 0.49 * k, k * 1.52, 0x684632)
            continue
          }
          // Keep the species silhouette after the kill. Roll it onto its
          // side over the first part of the confirmed outcome hour.
          const fresh = lastPos && [...lastPos.values()].some((p) => p.item?.uid === c.source)
          const roll = fresh ? (ease(t * 3.25) * PI) / 2 : PI / 2
          const size = (0.78 + (0.22 * c.available) / c.capacity) * k
          const draw = model(c.x, ground, c.z, -0.21, size)
          const fallen = (m, x, y, z, w, h, d, col, tilt = 0, r = 0) => {
            const u = x * cos(roll) - (y - 0.75) * sin(roll)
            const v = x * sin(roll) + (y - 0.75) * cos(roll) + 0.45 + 0.3 * cos(roll)
            draw(m, u, v, z, w, h, d, col, tilt, r + roll)
          }
          draw(shadow, 0, 0.035, 0, 1.54, 1, 2.52, 0x251915)
          if (c.kind === 1) boar(fallen, wildlife, 0, 0, c.uid, 1)
          else {
            const fur =
              [0xa06643, 0x684437, 0xdbbc91, 0x593224, 0xd1bb93, 0x865938][c.kind] || 0x77614e
            fallen(round, 0, 0.78, 0, 0.98, 0.85, 1.92, fur)
            fallen(round, 0, 0.89, 1, 0.54, 0.56, 0.81, fur)
            for (const j of [-1, 1])
              for (const f of [-1, 1]) {
                fallen(wildlife.limb, j * 0.26, 0.4, f * 0.56, 0.179, 0.78, 0.16, fur, 0.2)
                fallen(round, j * 0.26, 0.062, f * 0.5, 0.194, 0.154, 0.235, 0x3e291e)
              }
          }
        }
    }
    stillWater = quiet
    uniforms.impact.value.z = -1
    closeups.begin()
    const subject = w.people[selected]
    if (subject && !subject.died) human(subject, w, t, true)
    const partner = quarry?.type === 'animal' ? null : quarry
    if (partner && partner !== subject) human(partner, w, t, false)
    for (const p of w.people) if (!p.died && p !== subject && p !== partner) human(p, w, t, false)
    wildlifeDetail.begin()
    for(const c of w.carcasses)if(c.kind===9 && c.available){
      const size=metre*(c.woolly?2.24:2.55)
      wildlifeDetail.draw(c,c.x,height(c.x,c.z),c.z,size,0,0,0,1,0,-.21,false,null,0,1)
    }
    if (follow?.type === 'animal') animal(follow, t, w.time)
    if (quarry?.type === 'animal') animal(quarry, t, w.time)
    for (const b of w.animals) if (b !== follow && b !== quarry) animal(b, t, w.time)
    wildlifeDetail.finish()
    if (outlines?.visible) drawBoxes()
    for (const m of meshes) {
      if (!m.count) continue
      for (const attr of [m.instanceMatrix, m.instanceColor]) {
        attr.clearUpdateRanges()
        attr.addUpdateRange(0, m.count * attr.itemSize)
        attr.needsUpdate = true
      }
    }
    updateSound(w,positions,{x,z,angle,distance:distance / metre,metre},w.riverside ? w.springs : freshBanks,day,rain,quiet,moving)
    const bio =
      fpvBlend > 0.001 && canFpv
        ? {
            strength: blend,
            dichromat: bioVision ? fpvProfile.dichromat : 0,
            blueGain: bioVision ? fpvProfile.blueGain : 0,
            nightBoost: bioVision ? fpvProfile.nightBoost : 0,
            softness: bioVision ? fpvProfile.softness : 0,
            panorama: bioVision ? fpvProfile.panorama : 0,
            day,
          }
        : null
    portraitLens.render(lift > 0.01 ? Math.hypot(eye.x - x, eye.y - y, eye.z - z) : distance, movie?.dissolve, bio)
  }
  return {
    dispose() {
      removeEventListener('resize', resize)
      wildlifeDetail.dispose()
      closeups.dispose()
      scene.traverse((obj) => {
        obj.geometry?.dispose()
        obj.material?.dispose()
        if (obj.isInstancedMesh) obj.dispose()
      })
      updateWoods.dispose()
      leaves.dispose()
      uniforms.relief.value.dispose()
      uniforms.grain.value.dispose()
      uniforms.coast.value.dispose()
      texture.dispose()
      sun.shadow.dispose()
      portraitLens.dispose()
      renderer.dispose()
    },
    draw,
    film,
    toggleBoxes,
    project,
    projectSite(c) {
      return project(c.x, height(c.x, c.z) + 2.5 * metre, c.z)
    },
    ruler() {
      return mapRuler(0.001 / metre, distance, camera.fov, innerHeight)
    },
    separation(a,b,t){
      const [x,z]=position(a,t), [u,v]=position(b,t)
      return Math.hypot(u-x,v-z)
    },
    surveyProgress(p){return positions.get(p)?.[3]?.survey},
    huntOutcome(p){return positions.get(p)?.[3]?.outcome},
    catchProgress(p) {
      return positions.get(p)?.[3]?.cast
    },
    locate(p, t, offset = 2.35) {
      const [x, z] = position(p, t)
      return project(x, height(x, z) + offset * metre, z)
    },
    invalidate() {
      avatars = new WeakMap()
      field.prior.clear()
      positions.clear()
      drawnWorld = null
      frameWorld = posesWorld = null
      lastPos = null
      tracks = null
    },
    focus,
    focusArea(camp) {
      focus(camp)
      zoom = Math.min(7500, 4000 / Math.min(1, camera.aspect)) * metre
      aimPitch = 1.05
    },
    focusFront,
    home,
    panTo,
    scale,
    before,
    activity(a){return tracks?.activity?.get(a)??a.agent?.action},
    get inFlight() {
      return !!flight
    },
    get centerX() {
      return x
    },
    get centerZ() {
      return z
    },
    get metresAway() {
      return distance / metre
    },
    get distance() {
      return distance
    },
    get angle() {
      return angle
    },
    get firstPerson() {
      return firstPerson
    },
    get fieldOfView() {
      return camera.fov
    },
    get bioVision() {
      return bioVision
    },
    setBioVision(on) {
      bioVision = Boolean(on)
      fpvManualFov = false
      return bioVision
    },
    setFirstPerson(on) {
      const next = Boolean(on) && following != null &&
        !(typeof following === 'string' && (following.startsWith('camp:') || following.startsWith('mineral:')))
      if (next === firstPerson) return firstPerson
      firstPerson = next
      fpvYaw = 0
      fpvPitch = 0
      if (firstPerson) {
        flight = null
        fpvManualFov = false
      }
      return firstPerson
    },
    north() {
      if (firstPerson) {
        fpvYaw = 0
        fpvPitch = 0
        return
      }
      autoAngle = false
      if (flight) flight.orbit = false
      aimAngle = nearestAngle(angle, 0)
    },
    track(id) {
      following = id
      if (id == null) resetFpv()
    },
    release() {
      following = null
      resetFpv()
      if (autoAngle && !flight) {
        aimAngle = angle
        aimPitch = pitch
      }
      autoAngle = false
    },
  }
}
