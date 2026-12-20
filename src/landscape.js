import * as T from 'three'
import { bounds, clamp, rand } from './island.js'

// One repeatable, mipmapped field shared by all of the outdoor materials.
export function pigment() {
  const state = { seed: 0x88711 }
  const pixels = Uint8Array.from({ length: 256 * 256 }, () => rand(state) * 256)
  const grain = new T.DataTexture(pixels, 256, 256, T.RedFormat)
  grain.magFilter = T.LinearFilter
  grain.minFilter = T.LinearMipmapLinearFilter
  grain.generateMipmaps = true
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.needsUpdate = true
  return grain
}

// Each sample shares a normal with the adjacent cells. Keep the actual
// triangles unchanged for pointer picking, feet and the water line.
export function landscape(ground, trees, sites, height, grain) {
  const { geometry, material } = ground
  const p = geometry.attributes.position
  const normal = geometry.attributes.normal
  const field = geometry.attributes.color
  const width = 2 * bounds.x + 1
  const shade = new Float32Array(width * (2 * bounds.z + 1))
  const index = (x, z) => (z + bounds.z) * width + x + bounds.x
  function occlude(u, v, radius, amount) {
    for (let z = Math.ceil(v - radius); z <= v + radius; z++)
      for (let x = Math.ceil(u - radius); x <= u + radius; x++) {
        if (Math.abs(x) > bounds.x || Math.abs(z) > bounds.z) continue
        const d = ((x - u) ** 2 + (z - v) ** 2) / (radius * radius)
        shade[index(x, z)] += amount * Math.max(0, 1 - d) ** 2
      }
  }
  for (const t of trees) occlude(t.x, t.z, 0.8 + t.h * 0.8, 0.58)
  const up = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      h = p.getY(i)
    const l = height(x - 1, z),
      r = height(x + 1, z),
      b = height(x, z - 1),
      f = height(x, z + 1)
    if (h === height(x, z)) {
      up.set(l - r, 2, b - f).normalize()
      normal.setXYZ(i, up.x, up.y, up.z)
    }
    const cavity = clamp((l + r + b + f) * 0.25 - h, 0, 0.8)
    let d = 100
    for (const c of sites) d = Math.min(d, (x - c.x) ** 2 + (z - c.z) ** 2)
    field.setXYZ(i, normal.getY(i), Math.sqrt(d), Math.exp(-shade[index(x, z)] - 0.88 * cavity))
  }
  material.flatShading = false
  material.vertexColors = false
  material.onBeforeCompile = (s) => {
    s.uniforms.grain = { value: grain }
    s.vertexShader =
      'attribute vec3 color; varying vec3 land,biome;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nland=position;biome=color;',
      )
    s.fragmentShader =
      'varying vec3 land,biome;uniform sampler2D grain;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      vec2 uv=land.xz+land.y*vec2(.34,.61);
      float broad=texture2D(grain,uv*.00057).r;
      float patchy=texture2D(grain,uv*.0027).r;
      float moss=texture2D(grain,uv*.013).r;
      float fleck=texture2D(grain,uv*.061).r;
      float grit=texture2D(grain,uv*.26).r;
      float n=.38*patchy+.36*moss+.17*fleck+.09*grit-.5;
      float bank=land.y+.68*n+.08*(fleck-.5);
      float stone=smoothstep(.04,.31,1.-biome.x-.22*n+.02*max(land.y-4.,0.));
      float snow=smoothstep(8.7,12.,land.y+10.*n+land.x*.048+2.*(broad-.5))*smoothstep(.29,.83,biome.x+n*.88);
      float gold=smoothstep(.19,.89,.64*broad+.36*patchy+.46*n);
      vec3 grass=mix(vec3(.046,.16,.096),vec3(.39,.46,.104),gold);
      grass=mix(grass,vec3(.52,.38,.123),.53*smoothstep(.56,.85,moss+.14*n));
      vec3 sand=mix(vec3(.153,.136,.083),vec3(.69,.51,.31),smoothstep(.0,.48,bank));
      vec3 albedo=mix(sand,grass,smoothstep(.46,1.1,bank));
      float stratum=sin(land.y*8.+uv.x*.67+12.*n)*.065;
      vec3 rock=mix(vec3(.077,.086,.102),vec3(.39,.32,.256),clamp(.45+1.55*n+stratum,0.,1.));
      albedo=mix(albedo,rock,stone);
      albedo=mix(albedo,vec3(.83,.88,.92),snow);
      float path=biome.y+2.6*n+.38*fleck;
      vec3 soil=mix(vec3(.171,.078,.034),vec3(.49,.298,.137),clamp(.45+n*1.6+.47*(grit-.5),0.,1.));
      soil*=.33+.67*smoothstep(.65,1.88,path);
      albedo=mix(albedo,soil,(1.-smoothstep(3.92,6.68,path))*smoothstep(.18,.68,bank));
      diffuseColor.rgb*=albedo*(.75+.46*moss+.36*(fleck-.5)+.37*(grit-.5))*biome.z;
    `,
      )
  }
}

export function sea(uniforms, span) {
  return new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 p;
    void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p;uniform float time,day,rain;uniform sampler2D coast,grain;
    float noise(vec2 q){return texture2D(grain,q/256.).r;}
    void main(){
      vec2 uv=p/${span}.+.5;
      float d=texture2D(coast,uv).r;
      float t=time*.52;
      float swell=noise(p*.43+vec2(.24,-.38)*t);
      float wave=noise(p*vec2(1.7,4.7)+vec2(.22,-.76)*t+swell);
      float rip=noise(p*vec2(3.1,12.)+wave*1.8+t*1.47);
      vec3 eye=normalize(cameraPosition-vec3(p.x,0.,p.y));
      float fresnel=pow(1.-clamp(eye.y,.0,1.),3.);
      float deep=noise(p*.052)+.5*noise(p*.118);
      float depth=d+.049*(swell-.5)+.073*(deep-.75);
      float close=1.-smoothstep(20.,96.,length(cameraPosition-vec3(p.x,0.,p.y)));
      vec3 col=mix(vec3(.014,.093,.162),vec3(.016,.256,.328),.18+.36*deep);
      col=mix(col,vec3(.046,.37,.391),smoothstep(.04,.66,depth));
      col=mix(col,vec3(.25,.55,.473),smoothstep(.60,.94,depth));
      col=mix(col,vec3(.53,.65,.473),smoothstep(.93,1.04,depth));
      float bands=noise(vec2(p.x*3.,p.y*9.)+wave*1.65+t*.68);
      vec3 blue=mix(vec3(.014,.159,.193),vec3(.275,.502,.383),smoothstep(.72,1.04,depth));
      blue+=vec3(.07,.135,.119)*(bands-.38)+vec3(.01,.048,.045)*swell;
      col=mix(col,blue,close*.91);
      vec2 drift=vec2(swell-.5,wave-.5);
      vec3 norm=normalize(vec3(.2*drift.x,1.,.34*drift.y+.29*(rip-.5)));
      float gleam=max(0.,dot(norm,normalize(eye+vec3(-.44,.55,-.71))));
      vec3 sky=mix(vec3(.52,.76,.86),vec3(.91,.83,.68),fresnel);
      col=mix(col,sky,clamp(fresnel*.87+.28*(rip-.44)+.12*(wave-.48),0.,1.));
      float shore=depth+.036*wave+.024*rip+.018*sin(p.x*1.5+t*3.);
      float lip=1.-smoothstep(.003,.023+fwidth(shore)*.4,abs(shore-.983));
      float wake=1.-smoothstep(.01,.079,abs(shore-.917-.035*sin(t*2.+4.*swell)));
      col=mix(col,vec3(.83,.94,.87),clamp(lip*.8+wake*smoothstep(.48,.89,wave)*.63,0.,1.)*(1.-close*.84));
      col+=vec3(.99,.88,.66)*(.29*pow(gleam,165.)+.085*pow(gleam,14.)+.25*smoothstep(.81,.99,rip));
      col+=close*vec3(.57,.72,.7)*smoothstep(.795,.98,bands+.14*wave);
      col=mix(col,vec3(.31,.43,.48),rain*.46);
      col*=mix(vec3(.16,.27,.39),vec3(1.),day);
      vec3 horizon=mix(vec3(.146,.22,.33),mix(vec3(.99,.88,.71),vec3(.62,.72,.72),rain),day);
      col=mix(col,horizon,(1.-smoothstep(.0,.11,eye.y)));
      gl_FragColor=vec4(col,1.);
    }`,
  })
}

// Render the same horizon at the end of the water plane and above it.
// Keep the camera inside the sky even at the largest overview zoom.
export function sky(scene, uniforms) {
  const dome = new T.Mesh(
    new T.SphereGeometry(2900, 24, 12),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 ray;
    void main(){
      ray=position;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
      gl_Position.z=gl_Position.w;
    }`,
      fragmentShader: `varying vec3 ray;uniform sampler2D grain;uniform float day,rain,time;
      void main(){
        vec3 n=normalize(ray);
        float skyHeight=smoothstep(-.01,.44,n.y);
        vec3 nearSky=mix(vec3(.146,.22,.33),mix(vec3(.99,.88,.71),vec3(.62,.72,.72),rain),day);
        vec3 highSky=mix(vec3(.021,.048,.111),mix(vec3(.235,.563,.79),vec3(.36,.443,.49),rain),day);
        vec3 col=mix(nearSky,highSky,sqrt(skyHeight));
        vec2 st=n.xz/(max(.0,n.y)+.08)*.012+vec2(time*.00038,0.);
        float cloud=texture2D(grain,st).r*.52+texture2D(grain,st*2.7).r*.31+texture2D(grain,st*7.7).r*.17;
        col=mix(col,nearSky,smoothstep(.45,.75,cloud)*.68);
        float shine=max(0.,dot(n,normalize(vec3(-.72,.34,-.53))));
        col+=vec3(1.,.79,.44)*day*(1.-rain)*(.32*pow(shine,32.)+pow(shine,775.));
        gl_FragColor=vec4(col,1.);
      }`,
    }),
  )
  dome.frustumCulled = false
  dome.renderOrder = -5
  scene.add(dome)
}
