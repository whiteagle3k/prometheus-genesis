import * as T from 'three'
import { bounds, gridFor } from './island.js'
import { layoutFor } from './earth.js'

// Each fuel patch has a stable world position. Build the ground scars and the
// moving plume from the same observation, including after a backward seek.
const capacity = 12
const tongues = 9, puffs = 6, sparks = 17

// Reuse the island's pigment and the existing sun/shadow pass. The hook is
// installed only in Nature, after the original terrain and tree shaders.
function surface(material, position, uniforms) {
  const prior = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + ':nature:' + position
  material.onBeforeCompile = function (shader, renderer) {
    prior.call(this, shader, renderer)
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = 'varying float facingSouth;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n facingSouth=normal.z;')
    shader.fragmentShader = `
      varying float facingSouth;
      uniform vec3 climate;
      uniform vec4 patches[${capacity}], extent;
      uniform int countBurned;
      uniform float daylight;
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec2 site=${position}.xz;
      if(climate.x+climate.y+climate.z>0.) {
        float variation=texture2D(grain,site*.004).r;
        float flecks=texture2D(grain,site*.076).r;
        float green=smoothstep(-.02,.08,diffuseColor.g-diffuseColor.r);
        float exposure=smoothstep(.15,.83,variation+.31*(flecks-.5));
        float rime=climate.x*(.08+.57*exposure);
        vec3 frost=vec3(.62,.79,.94)*(.12+.88*daylight);
        outgoingLight=mix(outgoingLight,frost,rime);
        float thaw=climate.y*green*clamp(.65+facingSouth,0.,1.)*(.25+.75*exposure);
        outgoingLight+=thaw*vec3(.115,.21,.012)*(.09+daylight);
        float dry=climate.z*green*(.3+.7*exposure);
        outgoingLight=mix(outgoingLight,vec3(1.35,.76,.23)*outgoingLight.g,dry);
      }
      if(countBurned>0 && all(greaterThan(site,extent.xy)) && all(lessThan(site,extent.zw))) {
        float ash=0.,hot=0.;
        for(int i=0;i<${capacity};i++) {
          if(i>=countBurned) break;
          vec2 offset=site-patches[i].xy;
          float d2=dot(offset,offset);
          ash=max(ash,1.-d2*.18);
          hot=max(hot,patches[i].z*max(0.,1.-d2*.051));
        }
        float charcoal=texture2D(grain,site*.019).r;
        float cinder=texture2D(grain,site*.18).r;
        ash=smoothstep(.02,.48,ash+.46*(charcoal-.5)+.22*(cinder-.5))*smoothstep(.0,.13,ash);
        vec3 soot=outgoingLight*.093+vec3(.019,.016,.014)*charcoal*(.15+.85*daylight);
        outgoingLight=mix(outgoingLight,soot,ash);
        outgoingLight+=vec3(.66,.09,.003)*hot*hot*(.7+charcoal);
        outgoingLight+=vec3(1.,.32,.031)*hot*ash*smoothstep(.77,.94,cinder);
      }
      #include <opaque_fragment>
    `)
  }
  material.needsUpdate = true
}

// Curled vertical sheets with several ignition points per patch. Both the
// sheet and the rising gas lean along the wind vector in world coordinates.
const flameVertex = `
  uniform float seconds;
  uniform vec2 wind;
  varying vec2 v;
  varying float phase;
  void main() {
    v=uv;
    vec2 root=instanceMatrix[3].xz;
    phase=dot(root,vec2(4.81,8.29));
    float beat=seconds*4.3+phase;
    float h=v.y;
    vec3 p=position;
    p.x+=h*h*(.13*sin(beat-4.*h)+.08*cos(1.4*beat-6.*h));
    p.z+=.11*sin(beat+h*5.);
    p.y+=h*(.068*sin(beat)+.07*sin(beat*1.72));
    vec4 world=instanceMatrix*vec4(p,1.);
    world.xz+=wind*(.5+.11*sin(beat))*instanceMatrix[1].y*h*h;
    gl_Position=projectionMatrix*viewMatrix*world;
  }`
const flameFragment = `
  uniform sampler2D grain;
  uniform float seconds;
  varying vec2 v;
  varying float phase;
  void main() {
    vec2 p=v*vec2(5.,3.8)+vec2(phase,-seconds*4.95);
    float n=.67*texture2D(grain,p/256.).r+.33*texture2D(grain,p*.011).r;
    float heat=1.-abs(v.x-.5)*2.-pow(v.y,1.31)*1.24+(n-.47)*(.6+v.y);
    float fade=smoothstep(0.,.14,v.y)*(1.-smoothstep(.68,1.,v.y));
    fade*=smoothstep(0.,.18,min(v.x,1.-v.x));
    float a=smoothstep(-.16,.41,heat)*fade;
    vec3 col=mix(vec3(1.,.029,.001),vec3(1.,.37,.006),smoothstep(.03,.61,heat));
    col=mix(col,vec3(1.,.89,.33),smoothstep(.47,1.08,heat));
    gl_FragColor=vec4(col,a*.96);
    #include <colorspace_fragment>
  }`

// Smoke and embers share a plume trajectory. Billboard only the individual
// billows, so the column still has depth as the camera orbits around it.
const plumeVertex = `
  uniform float seconds,reach;
  uniform vec2 wind;
  varying vec2 v;
  varying float life,phase;
  void main() {
    v=uv;
    float k=instanceMatrix[0].x;
    float heat=instanceMatrix[1].y;
    vec3 root=instanceMatrix[3].xyz;
    phase=dot(root.xz,vec2(.85,1.29))+k*11.;
    vec2 wobble=vec2(sin(phase*4.),cos(phase*7.));
    #ifdef EMBER
      life=fract(seconds*(.52+.13*sin(phase))+k);
      root.y+=.21+life*(1.9+heat*(2.5+.6*sin(phase)));
      root.xz+=wind*3.*life*life+wobble*.92+.38*sin(wobble*life*7.);
      vec2 radius=vec2(.057,.118)*heat*(1.-.52*life);
    #else
      life=fract(seconds*.19+k);
      root.y+=heat*(1.1+life*9.)+life*2.;
      root.xz+=normalize(wind)*heat*reach*(.2+.8*life)*life+wobble*(.43+life*1.27);
      vec2 radius=vec2(1.,1.16)*(.55+.45*heat)*(2.6+life*5.7);
    #endif
    vec4 eye=viewMatrix*vec4(root,1.);
    eye.xy+=radius*position.xy;
    gl_Position=projectionMatrix*eye;
  }`
const smokeFragment = `
  uniform sampler2D grain;
  uniform float daylight;
  varying vec2 v;
  varying float life,phase;
  void main() {
    vec2 p=v*2.-1.;
    vec2 q=(p*2.7+vec2(phase,-life*5.))/256.;
    float swirl=.63*texture2D(grain,q).r+.37*texture2D(grain,q*2.7).r;
    float n=1.-length(p)+.68*(swirl-.5);
    float density=smoothstep(.02,.54,n)*smoothstep(0.,.14,life)*(1.-smoothstep(.58,1.,life));
    density*=1.-smoothstep(.76,1.,length(p));
    vec3 soot=mix(vec3(.045,.037,.036),vec3(.29,.27,.25),.63*swirl+.37*life);
    vec3 col=soot*(.32+.68*daylight)+vec3(.47,.098,.013)*(1.-smoothstep(.0,.39,life));
    gl_FragColor=vec4(col,density*.55);
    #include <colorspace_fragment>
  }`
const emberFragment = `
  varying vec2 v;
  varying float life;
  void main() {
    float a=(1.-smoothstep(.02,.5,length(v-.5)))*sin(life*3.14159);
    gl_FragColor=vec4(1.,.48,.078,a);
    #include <colorspace_fragment>
  }`

function fireMeshes(scene, height, uniforms) {
  function sheet(count, vertexShader, fragmentShader, order, ember = false) {
    const mat = new T.ShaderMaterial({
      uniforms, vertexShader, fragmentShader, depthWrite:false, transparent:true,
      defines: ember ? { EMBER:1 } : {}, side:T.DoubleSide,
      blending: ember ? T.AdditiveBlending : T.NormalBlending,
    })
    mat.forceSinglePass = true
    const geometry = count === tongues ? new T.PlaneGeometry(1,1,3,7) : new T.PlaneGeometry()
    const mesh = new T.InstancedMesh(geometry, mat, capacity * count)
    mesh.frustumCulled = false
    mesh.renderOrder = order
    scene.add(mesh)
    return mesh
  }
  const fire = sheet(tongues, flameVertex, flameFragment, 5)
  const smoke = sheet(puffs, plumeVertex, smokeFragment, 4)
  const embers = sheet(sparks, plumeVertex, emberFragment, 6, true)
  const layers = [fire, smoke, embers]
  const at = new T.Object3D()
  function emit(mesh, x, y, z, width, tall, angle = 0) {
    at.position.set(x,y,z)
    at.rotation.y = angle
    at.scale.set(width,tall,1)
    at.updateMatrix()
    mesh.setMatrixAt(mesh.count++,at.matrix)
  }
  return (cells) => {
    for (const mesh of layers) mesh.count = 0
    for (const cell of cells.slice(0,capacity)) {
      const {x,z,heat} = cell
      const y = height(x,z)
      for (let i=0; i<tongues; i++) {
        const a = i*2.4+x+z, r = Math.sqrt(i/tongues)*1.26
        const u = x+r*Math.sin(a), v = z+r*Math.cos(a)
        const h = (.28+.9*heat)*(5.3-r*2.16+.76*Math.sin(i*1.67))
        emit(fire,u,height(u,v)+h*.5-.19,v,1.64+.57*heat,h,a)
      }
      for (let i=0; i<puffs; i++) emit(smoke,x,y,z,(i+.5)/puffs+x*.12+z*.08,heat)
      for (let i=0; i<sparks; i++) emit(embers,x,y,z,(i+.5)/sparks,heat)
    }
    for (const mesh of layers) {
      mesh.visible = mesh.count>0
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true
    }
  }
}

// A second, shallow water surface follows only the connected fresh-water
// cells. Its edges slip beneath the normal ocean and banks at the estuary.
function highWater(scene, layout, uniforms) {
  const { fresh } = gridFor(layout)
  const stride = 2*bounds.x+1
  const positions = []
  const vertex = i => positions.push(i%stride-bounds.x,fresh[i] ? .19 : -.03, Math.floor(i/stride)-bounds.z)
  for (let i=0; i<fresh.length-stride-1; i++) {
    if (i%stride===stride-1) continue
    const j = i+stride
    if (fresh[i] || fresh[i+1] || fresh[j] || fresh[j+1]) {
      vertex(i); vertex(j); vertex(j+1)
      vertex(i); vertex(j+1); vertex(i+1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  const river = new T.Mesh(geo,new T.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false,
    vertexShader:`
      varying vec3 river;
      void main(){
        river=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float seconds,daylight;
      uniform sampler2D grain;
      varying vec3 river;
      void main(){
        vec2 st=river.xz-vec2(0.,seconds*1.63);
        st.x+=.37*sin(.53*st.y+river.x*.28);
        float riffle=texture2D(grain,st*vec2(.014,.004)).r;
        float foam=texture2D(grain,st*.02+riffle*.008).r;
        float crest=smoothstep(.57,.91,.59*riffle+.41*foam);
        vec3 col=mix(vec3(.029,.202,.24),vec3(.62,.85,.77),crest);
        gl_FragColor=vec4(col*(.17+.83*daylight),smoothstep(.0,.13,river.y)*(.63+.3*crest));
        #include <colorspace_fragment>
      }`,
  }))
  river.name='Freshwater surge'
  scene.add(river)
  return river
}

export function natureVisual(scene, ground, forest, height, shared) {
  const uniforms = {
    grain:shared.grain, daylight:shared.day,
    seconds:{value:0}, reach:{value:0}, wind:{value:new T.Vector2()}, climate:{value:new T.Vector3()},
    extent:{value:new T.Vector4()}, countBurned:{value:0},
    patches:{value:Array.from({length:capacity},() => new T.Vector4())},
  }
  surface(ground.material,'land',uniforms)
  surface(forest,'surface',uniforms)
  let fire, river, previous, hour
  return (w, clock, still) => {
    const event = w.natureDynamics
    // Reconstruct visuals from the historical state. Never advance the
    // particle clock while fast-forwarding or in reduced-motion mode.
    if (!still) uniforms.seconds.value = clock
    if (event === previous && (!event || w.time === hour)) return
    previous = event
    hour = w.time
    const kind = event?.active && event.kind
    uniforms.climate.value.set(+(kind==='cold'), +(kind==='spring'), +(kind==='drought'))
    if (kind==='river' && !river) river = highWater(scene,layoutFor(w.setup),uniforms)
    if (river) river.visible = kind==='river'

    const front = event?.fire
    const scars = front?.scar ?? []
    const cells = front?.cells ?? []
    const n = Math.min(capacity, scars.length)
    uniforms.countBurned.value = n
    if (n) {
      let x0=Infinity, x1=-Infinity, z0=Infinity, z1=-Infinity
      for (let i=0; i<n; i++) {
        const {x,z} = scars[i]
        const heat = cells.find(c => c.x===x && c.z===z)?.heat ?? 0
        uniforms.patches.value[i].set(x,z,heat,0)
        x0 = Math.min(x0,x); x1 = Math.max(x1,x)
        z0 = Math.min(z0,z); z1 = Math.max(z1,z)
      }
      uniforms.extent.value.set(x0-5,z0-5,x1+5,z1+5)
    }
    if (cells.length) {
      uniforms.wind.value.set(front.windX,front.windZ)
      uniforms.reach.value = front.reach
      fire ??= fireMeshes(scene,height,uniforms)
    }
    fire?.(cells)
  }
}
