import * as T from 'three'

// A dorsal stripe, pale flanks and forked caudal fin. Each fish is one
// instance, swimming tangent to its orbit within a productive pool.
export function troutGeometry() {
  const pos = [],
    rgb = []
  const tint = new T.Color()
  function triangle(a, b, c, colour) {
    pos.push(...a, ...b, ...c)
    tint.set(colour)
    for (let i = 0; i < 3; i++) rgb.push(tint.r, tint.g, tint.b)
  }
  const rings = [
    [-0.3, 0.019, 0.03],
    [-0.16, 0.057, 0.085],
    [0.06, 0.092, 0.13],
    [0.23, 0.081, 0.106],
    [0.3, 0.074, 0.092],
    [0.43, 0.026, 0.037],
    [0.454, 0, 0],
  ]
  const at = ([z, w, h], j) => [w * Math.sin((j * Math.PI) / 6), h * Math.cos((j * Math.PI) / 6), z]
  for (let i = 1; i < rings.length; i++)
    for (let j = 0; j < 12; j++) {
      const a = at(rings[i - 1], j),
        b = at(rings[i], j)
      const c = at(rings[i - 1], j + 1),
        d = at(rings[i], j + 1)
      const k = Math.min(j, 11 - j)
      const col = [0x213f42, 0x456353, 0x9ca789, 0xd49973, 0xdecd9e, 0xeee7c2][k]
      triangle(a, b, c, col)
      triangle(b, d, c, col)
    }
  for (const s of [-1, 1]) {
    triangle([0, 0, -0.254], [s * 0.121, 0.014, -0.522], [0, 0.008, -0.438], 0x315456)
    triangle([s * 0.07, 0.04, 0.18], [s * 0.165, 0.014, 0.028], [s * 0.055, 0.034, 0.052], 0x966645)
    triangle(
      [s * 0.066, 0.069, 0.285],
      [s * 0.079, 0.052, 0.247],
      [s * 0.079, 0.052, 0.304],
      0x0e201f,
    )
  }
  triangle([0, 0.081, -0.15], [0, 0.191, -0.135], [0, 0.113, 0.048], 0x484939)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.computeVertexNormals()
  return g
}

// Light ripples from tails and rain. Radial falloff avoids hard circular
// decals, while the larger spear impact bends the water surface itself.
export function wakeMaterial(uniforms) {
  return new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{time:uniforms.time,day:uniforms.day},
    vertexShader:`
      varying vec2 disc;
      varying vec3 tint;
      void main() {
        disc=position.xz*2.;
        #ifdef USE_INSTANCING_COLOR
          tint=instanceColor;
        #else
          tint=vec3(.7,.82,.86);
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 disc;
      varying vec3 tint;
      uniform float time,day;
      void main() {
        float r=length(disc);
        float d=r+.031*sin(disc.x*12.+disc.y*4.+time*3.)+.029*cos(11.*disc.y-time);
        float wave=sin(d*32.+.3)*.5+.5;
        float fade=smoothstep(.18,.57,r)*(1.-smoothstep(.59,.985,r));
        float shimmer=.58+.42*cos(5.*disc.x+disc.y*3.+time*2.);
        gl_FragColor=vec4(tint*(.16+.84*day),fade*shimmer*wave*wave*.52);
        #include <colorspace_fragment>
      }`,
  })
}

export function troutMaterial(uniforms) {
  const mat=new T.MeshLambertMaterial({
    vertexColors:true,transparent:true,opacity:.88,side:T.DoubleSide,depthWrite:false,
  })
  mat.onBeforeCompile=s=>{
    s.uniforms.current=uniforms.time
    s.uniforms.grain=uniforms.grain
    s.vertexShader='uniform float current; varying vec3 flank;\n'+s.vertexShader.replace(
      '#include <begin_vertex>',`
      #include <begin_vertex>
      flank=position;
      float beat=current*(12.+2.*sin(float(gl_InstanceID)))+2.4*float(gl_InstanceID);
      float tail=1.-smoothstep(-.57,.14,position.z);
      transformed.x+=.145*tail*tail*sin(beat+position.z*5.);
      transformed.y+=.012*sin(beat*.41+position.z*4.);
    `)
    s.fragmentShader='varying vec3 flank; uniform sampler2D grain;\n'+s.fragmentShader.replace(
      '#include <color_fragment>',`
      #include <color_fragment>
      vec2 uv=flank.zy+vec2(.1,.6)*flank.x;
      float spots=texture2D(grain,uv*.154).r;
      float scales=texture2D(grain,uv*.48).r;
      diffuseColor.rgb*=1.-.6*smoothstep(.65,.83,spots);
      diffuseColor.rgb+=vec3(.18,.24,.21)*smoothstep(.57,.92,scales);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.037,.135,.124),.21);
    `)
  }
  return mat
}
