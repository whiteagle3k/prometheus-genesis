import { groundSample } from './grassland.js'
import { metre as defaultMetre, spacing } from './sceneScale.js'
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
export function landscape(ground, sites, height, grain, huts, rocks, metre = defaultMetre, woods) {
  const campSpacing = spacing(metre)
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
  for (const rock of rocks) occlude(rock.x, rock.z, metre * (0.48 + rock.k * 1.53), rock.k * 0.72)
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
    field.setXYZ(i, normal.getY(i), woods?.density(x,z) ?? 0, Math.exp(-shade[index(x, z)] - 0.88 * cavity))
  }
  // A camp spans only a fraction of a triangle. Measure its worn soil
  // per fragment in metres, never by interpolating vertex distances.
  const clearing = new T.Vector2()
  ground.onBeforeRender = (_, __, camera) => {
    clearing.set(1e4, 1e4)
    let nearest = Infinity
    for (let i = 0; i < huts.length; i++) {
      if (!huts[i].visible) continue
      const {x,z} = sites[i]
      const d = (x - camera.position.x) ** 2 + (z - camera.position.z) ** 2
      if (d < nearest) {
        nearest = d
        clearing.set(x,z)
      }
    }
  }
  material.flatShading = false
  material.vertexColors = false
  material.customProgramCacheKey = () => 'landscape:' + metre
  material.onBeforeCompile = (s) => {
    s.uniforms.grain = { value: grain }
    s.uniforms.clearing = { value: clearing }
    s.vertexShader =
      'attribute vec3 color; varying vec3 land,biome;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        land=position;
        biome=color;`,
      )
    s.fragmentShader =
      'varying vec3 land,biome;uniform sampler2D grain;uniform vec2 clearing;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      // Horizontal pigment follows the plain. Give steep faces a second,
      // upright projection so patterns do not stretch into vertical stripes.
      vec2 uv=land.xz;
      vec2 ledge=vec2(land.x+.58*land.z,land.y-.18*land.z);
      float broad=texture2D(grain,uv*.00049).r;
      float patchy=texture2D(grain,uv*.0023).r;
      float moss=texture2D(grain,uv*.012).r;
      float fleck=texture2D(grain,uv*.056).r;
      float grit=texture2D(grain,uv*.26).r;
      float seam=texture2D(grain,ledge*vec2(.0023,.0051)).r;
      float chip=texture2D(grain,ledge*.022).r;
      float n=.46*patchy+.32*moss+.16*fleck+.06*grit-.5;
      float bank=max(land.y,smoothstep(.15,3.8,land.y/${metre.toFixed(10)})*1.14)+.68*n+.08*(fleck-.5);
      float crag=.33*seam+.19*chip+.31*patchy+.17*moss-.5;
      float stone=smoothstep(.04,.31,1.-biome.x-.22*crag+.028*max(land.y-4.,0.));
      float snow=smoothstep(8.7,12.,land.y+7.*crag+land.x*.048+2.*(broad-.5))*smoothstep(.32,.77,biome.x+crag*.65);
      float gold=smoothstep(.18,.83,.76*broad+.24*patchy+.41*n);
      vec3 grass=mix(vec3(.075,.118,.049),vec3(.235,.236,.065),gold);
      grass=mix(grass,vec3(.355,.236,.087),.52*smoothstep(.5,.82,.59*patchy+.41*moss+.28*n));
      vec3 sand=mix(vec3(.25,.201,.128),vec3(.72,.544,.312),smoothstep(-.072,.36,bank));
      vec3 albedo=mix(sand,grass,smoothstep(.43,1.12,bank));
      float stratum=sin(ledge.y*3.+uv.x*.31+4.*crag)*.087;
      vec3 rock=mix(vec3(.058,.079,.102),vec3(.45,.36,.269),clamp(.45+1.54*crag+stratum,0.,1.));
      albedo=mix(albedo,rock,stone);
      albedo=mix(albedo,vec3(.81,.87,.94),snow);
      vec2 metres=uv/${metre.toFixed(10)};
      float turf=texture2D(grain,metres*.0019).r-.5;
      float blades=texture2D(grain,metres*.017).r-.5;
      float earth=texture2D(grain,metres*.104).r-.5;
      float dust=texture2D(grain,metres*.29).r-.5;
      float path=distance(uv,clearing)/${campSpacing.toFixed(10)} + turf + .64*blades+.32*earth;
      albedo=mix(albedo,vec3(.26,.29,.092),max(0.,turf+.36*blades)*.7);
      albedo*=1.+.45*turf+.47*blades+.32*earth+.22*dust;
      // At map scale the same stand density replaces subpixel tree geometry.
      // Mipmapped grains carry the silhouette of groves across the transition.
      float rangeMetres=distance(cameraPosition,land)/${metre.toFixed(10)};
      float remote=smoothstep(220.,405.,rangeMetres);
      float grove=texture2D(grain,metres/16384.).r-.5;
      float crown=texture2D(grain,metres/2048.).r-.5;
      float woodland=smoothstep(.04,.85,biome.y+.54*grove+.25*crown+.14*(moss-.5));
      woodland*=smoothstep(.42,.91,bank)*(1.-stone)*(1.-snow);
      vec3 canopy=mix(vec3(.016,.064,.043),vec3(.094,.207,.061),gold+.49*grove);
      canopy*=1.+.65*crown+.39*grove+.24*(fleck-.5);
      albedo=mix(albedo,canopy,woodland*(.29+.68*remote));
      vec3 soil=mix(vec3(.171,.078,.034),vec3(.49,.298,.137),clamp(.45+n*1.6+.47*(grit-.5),0.,1.));
      soil*=(.33+.67*smoothstep(.65,1.88,path))*(1.+.6*blades+.54*earth+.43*dust);
      albedo=mix(albedo,soil,(1.-smoothstep(3.92,6.68,path))*smoothstep(.18,.68,bank));
      float detail=mix(.37*(moss-.5)+.28*(fleck-.5),.30*(chip-.5),stone)+.25*(grit-.5);
      float gritMask=1.-smoothstep(27.,80.,rangeMetres);
      float clod=texture2D(grain,metres*.043).r;
      float pores=texture2D(grain,metres*.31).r;
      float litter=texture2D(grain,metres*vec2(.17,.61)+clod*.004).r;
      float surface=clod*.46+pores*.28+litter*.26;
      float dry=smoothstep(.35,.76,surface+.28*earth-.23*blades);
      vec3 humus=mix(vec3(.062,.035,.019),vec3(.235,.144,.077),dry);
      albedo=mix(albedo,humus,gritMask*(1.-snow)*(1.-stone)*.41*smoothstep(.1,.42,bank));
      albedo*=1.+gritMask*(.56*(surface-.5)+.28*(pores-.5));
      float wet=1.-smoothstep(.0,.27,land.y/${metre.toFixed(10)}+.06*earth);
      albedo*=mix(vec3(1.),vec3(.34,.41,.42),wet);
      float edgeM=land.y/${metre.toFixed(10)}+.074*blades+.043*earth;
      float wash=1.-smoothstep(-.05,.076,edgeM);
      albedo=mix(albedo,vec3(.14,.154,.117)*(.73+.52*clod),wash*gritMask);
      diffuseColor.rgb*=albedo*(1.+detail*(1.-.6*snow))*biome.z;
    `,
      ).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        // Use the surface gradient in view space, without requiring UV tangents.
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec3 r1=cross(dy,normal),r2=cross(normal,dx);
        float det=dot(dx,r1);
        float reliefHeight=(clod*.018+pores*.003+litter*.002)*${metre.toFixed(10)}*gritMask;
        vec3 grad=dFdx(reliefHeight)*r1+dFdy(reliefHeight)*r2;
        normal=normalize(normal-grad*sign(det)/max(1.e-19,abs(det)));
      `)
  }
}

export function sea(uniforms, span, metre=defaultMetre) {
  return new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 p;
    void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: groundSample+`varying vec2 p;uniform float time,day,rain;uniform sampler2D coast,grain;
    uniform vec3 impact;
    float noise(vec2 q){return texture2D(grain,q/256.).r;}
    // Edge distance between adjacent cells makes curved bands of refracted
    // light. The same field at a finer scale gives stationary river gravel.
    vec3 cells(vec2 p,float phase){
      vec2 base=floor(p), st=fract(p);
      vec2 nearest=vec2(8.);
      float tint=0.;
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
        vec2 shift=vec2(x,y);
        vec2 id=base+shift;
        vec3 h=fract(id.xyx*vec3(.1031,.103,.0973));
        h+=dot(h,h.yzx+33.33);
        vec3 seed=fract((h.xxy+h.yzz)*h.zyx);
        vec2 delta=shift+.5+.39*sin(phase+seed.xy*6.283)-st;
        float d=dot(delta,delta);
        if(d<nearest.x)tint=seed.z;
        nearest=vec2(min(nearest.x,d),min(nearest.y,max(nearest.x,d)));
      }
      return vec3(sqrt(nearest),tint);
    }
    void main(){
      vec2 uv=p/${span}.+.5;
      vec3 look=cameraPosition-vec3(p.x,0.,p.y);
      vec3 eye=normalize(look);
      float fresnel=pow(1.-clamp(eye.y,.0,1.),3.);
      // A low-frequency average of depth distinguishes narrow streams
      // and the lee of headlands from beaches exposed to the swell.
      float depth=1.-texture2D(coast,uv).r;
      float shelter=smoothstep(.70,.936,textureLod(coast,uv,5.75).r);
      float t=time*.43;
      float swell=noise(p*.43+vec2(.24,-.38)*t);
      float wave=noise(p*vec2(1.7,4.7)+vec2(.22,-.76)*t+swell);
      float rip=noise(p*vec2(2.1,13.)+wave*1.12+t*.83);
      float light=noise(p*.052)+.5*noise(p*.118)-.75;
      float under=depth+.05*(swell-.5)+.095*light;
      vec3 deep=vec3(.048,.179,.278)+light*vec3(.024,.068,.087);
      vec3 shelf=mix(vec3(.036,.409,.47),deep,smoothstep(.37,1.08,under));
      vec3 sea=mix(vec3(.235,.707,.645),shelf,smoothstep(.037,.53,under));
      vec3 pool=mix(vec3(.275,.55,.461),vec3(.038,.263,.303),smoothstep(.028,.39,under));
      vec3 col=mix(sea,pool,shelter);
      // Gravel bars show through the water, without drawing a breaking
      // wave across the middle of every ford.
      float shallow=1.-smoothstep(.008,.113,under);
      float bed=noise(p*4.6+.24*wave);
      col=mix(col,vec3(.64,.67,.462)+.21*(bed-.5),shallow*(.47+.22*shelter));
      vec2 reflected=uv-(eye.xz+.48*vec2(wave-.5,rip-.5))*1.28/${span}.;
      float bank=smoothstep(.957,1.,texture2D(coast,reflected).r);
      col*=1.-.18*bank;
      vec3 norm=normalize(vec3(.145*(swell-.5),1.,.21*(wave-.5)+.17*(rip-.5)));
      float gleam=max(0.,dot(norm,normalize(eye+vec3(-.44,.55,-.71))));
      vec3 sky=mix(vec3(.52,.76,.86),vec3(.91,.83,.68),fresnel);
      col=mix(col,sky,clamp(fresnel*.87+.13*(rip-.45)+.105*(wave-.48),0.,1.));
      float shore=depth+.029*(wave-.5)+.017*(rip-.5)+.034*(swell-.5);
      float aa=.45*fwidth(shore);
      float lip=1.-smoothstep(.012,.036+aa,abs(shore-.066));
      float wake=1.-smoothstep(.01,.054+aa,abs(shore-.134-.047*sin(t*1.7+4.*swell)));
      float foam=lip*(.24+.88*swell)+wake*smoothstep(.43,.88,wave)*.69;
      col=mix(col,vec3(.84,.966,.896),clamp(foam*(1.-shelter*shelter),0.,1.));
      float shine=smoothstep(.72,.975,rip+.15*(wave-.5));
      col+=vec3(1.,.9,.68)*(.115*pow(gleam,166.)+.052*pow(gleam,14.)+.25*shine);
      const float unit=${metre.toFixed(10)};
      float range=length(look)/unit;
      float nearWater=1.-smoothstep(52.,220.,range);
      float lake=(1.-smoothstep(1000.,5100.,range))*(1.-smoothstep(4000.,10500.,look.y/unit));
      // Break up ocean-scale highlights into wind lanes on inland water.
      vec2 lanes=p/unit*vec2(.085,.29);
      float chop=noise(lanes+vec2(.33,-.18)*t+2.*noise(lanes*.21));
      vec3 lakeSky=mix(vec3(.33,.51,.56),vec3(.85,.78,.62),fresnel);
      vec3 lakeBody=mix(vec3(.19,.42,.421),vec3(.047,.214,.257),smoothstep(.015,.38,under));
      vec3 mid=mix(lakeBody,lakeSky,.16+.49*fresnel+.33*(chop-.5));
      mid+=vec3(.46,.51,.47)*smoothstep(.78,.97,chop)*.34;
      col=mix(col,mid,lake*.92);
      if(nearWater>.001){
        vec2 q=p/unit;
        float deepM=max(.0,-floorAt(p)/unit+.058*(noise(q*5.+t*.42)-.5));
        vec2 drift=vec2(t*.48,-t*.32);
        float fold=noise(q*vec2(1.7,3.8)+drift);
        float r1=noise(q*vec2(4.,12.)+drift*2.+fold*2.);
        float r2=noise(q*vec2(16.,6.)-drift*3.2+r1);
        vec2 tilt=vec2(r2-.5,r1-.5)*(.24+.09*rain)+.08*(fold-.5);
        float ripple=0.;
        if(impact.z>=0.){
          vec2 offset=(p-impact.xy)/unit;
          float d=length(offset);
          float delta=d-1.82*impact.z;
          float envelope=exp(-delta*delta*37.)*(1.-smoothstep(.1,.66,impact.z));
          ripple=sin(delta*51.+fold)*envelope;
          tilt+=.27*ripple*offset/max(.01,d);
        }
        vec3 n=normalize(vec3(tilt.x,1.,tilt.y));
        vec3 skyRay=reflect(-eye,n);
        float glare=pow(1.-clamp(dot(n,eye),0.,1.),4.);
        float bankShade=0.;
        for(int i=1;i<=6;i++){
          float stepM=.56*float(i*i);
          vec3 ray=skyRay*stepM;
          float y=floorAt(p+ray.xz*unit)/unit;
          bankShade=max(bankShade,smoothstep(.0,.75,y-ray.y));
        }
        vec3 mirror=mix(vec3(.50,.68,.78),vec3(.94,.82,.65),1.-max(0.,skyRay.y));
        mirror=mix(mirror,vec3(.135,.205,.157),bankShade*.85);
        vec2 bedUv=q+tilt*min(.24,deepM*.44);
        float silt=noise(bedUv*10.)*.65+noise(bedUv*32.)*.35;
        vec3 bedColor=mix(vec3(.16,.131,.079),vec3(.64,.548,.384),silt);
        vec3 poolColor=mix(vec3(.105,.382,.364),vec3(.038,.172,.209),smoothstep(.2,3.8,deepM));
        poolColor*=.84+.19*fold+.13*r1;
        float detail=1.-smoothstep(6.,19.,range);
        float sunBands=0.;
        if(detail>.001 && deepM<2.){
          vec2 bars=bedUv*vec2(15.,20.)+.39*fold+.16*r1;
          vec3 stones=cells(bars,0.);
          float rim=stones.y-stones.x;
          vec3 pebble=mix(vec3(.155,.131,.104),vec3(.57,.53,.42),stones.z);
          float radius=.24+.37*stones.z;
          pebble*=1.18-.68*smoothstep(.025,radius,stones.x);
          float gravel=(1.-smoothstep(.72*radius,radius,stones.x))*smoothstep(.19,.62,fold);
          bedColor=mix(bedColor,pebble,detail*.82*gravel*smoothstep(.035,.18,rim));
          vec3 caustic=cells(bedUv*vec2(2.74,3.8)+.48*fold+.14*r1+.21*drift,t*1.37);
          float line=caustic.y-caustic.x;
          sunBands=detail*exp(-line*line*123.)*(1.-rain)*day*
            smoothstep(.02,.23,deepM)*(1.-smoothstep(.85,2.,deepM));
        }
        vec3 clear=mix(poolColor,bedColor,exp(-deepM*2.1)*.92);
        clear+=sunBands*vec3(.086,.119,.09);
        vec3 closeCol=mix(clear,mirror,.13+.78*glare);
        float sparkle=pow(max(0.,dot(skyRay,normalize(vec3(-.72,.66,-.46)))),305.);
        closeCol+=vec3(.97,.84,.58)*sparkle*.8;
        closeCol=mix(vec3(.39,.406,.329)*(.74+.52*silt),closeCol,smoothstep(.0,.088,deepM));
        closeCol+=vec3(.15,.16,.13)*(1.-smoothstep(0.,.066,deepM))*smoothstep(.54,.89,r1);
        closeCol+=vec3(.19,.28,.25)*max(0.,ripple);
        col=mix(col,closeCol,nearWater);
      }
      col=mix(col,vec3(.31,.43,.48),rain*.46);
      col*=mix(vec3(.23,.36,.53),vec3(1.),day);
      vec3 horizon=mix(vec3(.146,.22,.33),mix(vec3(.99,.88,.71),vec3(.62,.72,.72),rain),day);
      col=mix(col,horizon,(1.-smoothstep(.0,.11,eye.y)));
      // Match the direct overview and the lens pass (linear render target).
      gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
      #include <colorspace_fragment>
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
        float mass=texture2D(grain,st).r;
        vec2 puff=st+.0027*texture2D(grain,st*3.).rg;
        float cloud=mass*.49+texture2D(grain,puff*2.7).r*.3+
          texture2D(grain,puff*7.7).r*.14+texture2D(grain,puff*18.6).r*.07;
        float light=texture2D(grain,st-vec2(.0016,.0012)).r;
        float sunlit=clamp(.65+(mass-light)*1.75-(cloud-.5),0.,1.);
        vec3 billow=mix(highSky*.81,nearSky*1.14,sunlit);
        col=mix(col,billow,smoothstep(.45-.16*rain,.68,cloud)*.87*skyHeight);
        float shine=max(0.,dot(n,normalize(vec3(-.72,.34,-.53))));
        col+=vec3(1.,.79,.44)*day*(1.-rain)*(.32*pow(shine,32.)+pow(shine,775.));
        gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
        #include <colorspace_fragment>
      }`,
    }),
  )
  dome.frustumCulled = false
  dome.renderOrder = -5
  scene.add(dome)
}
