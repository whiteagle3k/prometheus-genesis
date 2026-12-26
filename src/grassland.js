import * as T from 'three'

// Sample exactly the two triangles used by terrain.js. Coordinates in
// this texture are grid vertices, not texel centres on the coast map.
export const groundSample = `
uniform sampler2D relief;
float floorAt(vec2 xz){
  ivec2 hi=textureSize(relief,0)-1;
  vec2 p=clamp(xz+.5*vec2(hi),vec2(0.),vec2(hi));
  ivec2 k=min(ivec2(p),hi-1);
  vec2 f=p-vec2(k);
  float a=texelFetch(relief,k,0).r;
  float b=texelFetch(relief,k+ivec2(1),0).r;
  float c=texelFetch(relief,k+(f.x>f.y?ivec2(1,0):ivec2(0,1)),0).r;
  return a*(1.-max(f.x,f.y))+b*min(f.x,f.y)+c*abs(f.x-f.y);
}
`

// A fixed-size grid of ribbons follows the eye. Hash the absolute cell so
// crossing a boundary never moves existing plants or uses the model RNG.
export function grassland(scene,unit,uniforms,compact){
  const count=compact?128:212
  const grid=new T.InstancedBufferGeometry()
  // The main blade and two shorter, splayed leaves share one root.
  // Position.z is the leaf index, not a world-space depth.
  grid.setAttribute('position',new T.Float32BufferAttribute([
    -1,0,0, 1,0,0, -.62,.56,0, .62,.56,0, 0,1,0,
    -1,0,1, 1,0,1, 0,1,1,
    -1,0,2, 1,0,2, 0,1,2
  ],3))
  grid.setIndex([0,1,2,2,1,3,2,3,4,5,6,7,8,9,10])
  // A second, sparser belt bridges the metre-scale ribbons and the
  // distant terrain pigment. Both belts share one material and draw.
  const outer=compact?84:148
  grid.instanceCount=count*count+outer*outer
  const material=new T.MeshLambertMaterial({side:T.DoubleSide})
  const origin={value:new T.Vector2()},clear={value:new T.Vector2()},growth={value:0}
  const actors={value:new T.Vector4()}
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{relief:uniforms.relief,grain:uniforms.grain,
      breeze:uniforms.time,origin,hearth:clear,growth,actors})
    s.vertexShader=groundSample+`
    varying vec3 fieldColor;
    uniform sampler2D grain;
    uniform vec2 origin,hearth;
    uniform vec4 actors;
    uniform float breeze,growth;
    vec3 hashBlade(vec2 p){
      vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      h+=dot(h,h.yzx+33.33);
      return fract((h.xxy+h.yzz)*h.zyx);
    }
    `+s.vertexShader.replace('#include <beginnormal_vertex>',`
      bool farField=gl_InstanceID>=${count*count};
      int cells=farField?${outer}:${count};
      int slot=farField?gl_InstanceID-${count*count}:gl_InstanceID;
      const float m=${unit.toFixed(11)};
      float pitch=farField?.38:${compact?'.13':'.092'};
      vec2 id=vec2(slot%cells,slot/cells)-float(cells)*.5+floor(origin/(m*pitch));
      vec3 r=hashBlade(id);
      vec2 uv=(id+r.xy)*pitch;
      vec2 root=uv*m;
      float ground=floorAt(root);
      float patchiness=textureLod(grain,uv*.0011,0.).r;
      float tuft=textureLod(grain,uv*.009,0.).r;
      float field=smoothstep(.18,.84,patchiness*.62+tuft*.38);
      float wind=sin(dot(uv,vec2(.59,-.34))+breeze*1.63)+.32*sin(dot(uv,vec2(1.47,.65))+breeze*3.1);
      float l=length(root-origin)/m;
      float edge=1.-smoothstep(.29,.48,l/(pitch*float(cells)));
      if(farField)edge*=smoothstep(3.,7.,l);
      float clearPath=smoothstep(7.,10.8,length(root-hearth)/m+tuft);
      float trample=smoothstep(.18,.61,min(distance(root,actors.xy),distance(root,actors.zw))/m);
      float h=(.031+.24*field+.062*r.z)*(.34+.81*r.x);
      h*=.66+.56*smoothstep(.15,.83,tuft);
      h*=growth*edge*clearPath*smoothstep(.30,1.08,ground/m)*(1.-smoothstep(4.4,6.2,ground));
      float leaf=position.z;
      float spread=step(.5,leaf);
      h*=mix(1.,.51+.44*fract(r.z+leaf*.47),spread);
      float a=6.283*r.y+.7*tuft+leaf*2.39;
      vec2 side=vec2(sin(a),cos(a));
      vec2 lean=vec2(side.y,-side.x)*(.18+.7*r.z+.46*spread)+vec2(.22+.22*wind,.11*wind);
      float f=position.y;
      float width=(farField?.014+.014*r.x:.003+.004*r.x+.00085*l)*position.x*min(1.,h*48.);
      float straw=smoothstep(.52,.9,1.-patchiness*.75+r.z*.26);
      vec3 hue=mix(vec3(.054,.121,.037),vec3(.28,.335,.072),r.x);
      hue=mix(hue,vec3(.49,.31,.104),straw*.74);
      fieldColor=hue*(.37+f*.95)*(.73+.38*tuft);
      fieldColor*=1.-.17*spread;
      vec3 objectNormal=normalize(vec3(side.y,.92+f,-side.x));
    `).replace('#include <begin_vertex>',`
      vec2 bend=lean*(f*f*.54+.46*f)*h;
      vec2 base=root+m*(side*width+bend+spread*.014*side);
      vec3 transformed=vec3(base.x,ground+m*(h*f*(.32+.68*trample)-.014),base.y);
    `)
    s.fragmentShader='varying vec3 fieldColor;\n'+s.fragmentShader.replace(
      '#include <color_fragment>','diffuseColor.rgb*=fieldColor;'
    ).replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      normal*=faceDirection;`).replace('#include <opaque_fragment>', `
      outgoingLight+=fieldColor*.15*max(0.,dot(normal,normalize(vViewPosition)));
      #include <opaque_fragment>`)
  }
  const mesh=new T.Mesh(grid,material)
  mesh.frustumCulled=false
  mesh.receiveShadow=true
  mesh.name='Windblown ground cover'
  scene.add(mesh)
  return (x,z,range,camps,subject,other)=>{
    growth.value=1-T.MathUtils.smoothstep(range/unit,22,44)
    mesh.visible=growth.value>0
    if(!mesh.visible)return
    origin.value.set(x,z)
    clear.value.set(1e4,1e4)
    for(const c of camps)if(Math.hypot(c.x-x,c.z-z)<24*unit){
      clear.value.set(c.x,c.z)
      break
    }
    actors.value.set(subject?.[0]??1e4,subject?.[1]??1e4,other?.[0]??1e4,other?.[1]??1e4)
  }
}
