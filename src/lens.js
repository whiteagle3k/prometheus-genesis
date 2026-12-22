import * as T from 'three'

// Screen-space circle of confusion from the actual perspective depth.
// Leave a band in focus for a working group and their tools. The island
// overview goes directly to the canvas, without an extra render target.
export function lens(renderer, scene, camera) {
  const size = new T.Vector2()
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    colorSpace: T.SRGBColorSpace,
  })
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const uniforms = {
    colorMap: { value: target.texture },
    previousMap: { value: null },
    previousWeight: { value: 0 },
    depthMap: { value: target.depthTexture },
    inverseSize: { value: new T.Vector2() },
    focus: { value: 10 },
    lens: { value: new T.Vector2(camera.near, camera.far) },
    amount: { value: 1 },
  }
  const screen = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 p;
     void main(){p=uv; gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
    varying vec2 p;
    uniform sampler2D colorMap,depthMap,previousMap;
    uniform vec2 inverseSize,lens;
    uniform float focus,amount,previousWeight;
    float depthAt(vec2 uv) {
      float d=texture2D(depthMap,uv).r;
      return lens.x*lens.y/(lens.y-d*(lens.y-lens.x));
    }
    // Opposite taps cancel the slope of a flat bank. Darken contact
    // creases only when both samples are within local reach.
    float crease(vec2 d,float z,float r) {
      float a=(z-depthAt(p+d))/r,b=(z-depthAt(p-d))/r;
      float w=1.-smoothstep(.76,2.2,max(abs(a),abs(b)));
      return w*smoothstep(.045,.76,a+b);
    }
    void main(){
      float z=depthAt(p);
      float coc=smoothstep(.17,.8,abs(z-focus)/focus)*amount;
      vec3 source=texture2D(colorMap,p).rgb;
      vec3 col=source;
      vec3 light=col;
      float wt=1.;
      vec2 dir=vec2(1.,0.);
      if(coc>.02) for(int i=1;i<=12;i++){
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
        vec2 q=p+dir*sqrt(float(i))*inverseSize*(.255+1.62*coc);
        float depth=depthAt(q);
        vec3 c=texture2D(colorMap,q).rgb;
        float k=1.-.94*smoothstep(.0,.11,(z-depth)/focus);
        col+=c*k; wt+=k;
        light+=c;
      }
      // Fade the first subpixel taps in as the subject leaves focus.
      float blur=smoothstep(.02,.15,coc);
      col=mix(source,col/wt,blur);
      if(coc<.73){
        float r=min(.36,z*.029);
        vec2 delta=inverseSize*(r*1.14/(z*inverseSize.y));
        float ao=crease(delta*vec2(.41,.14),z,r)
                +crease(delta*vec2(-.14,.41),z,r)
                +crease(delta*vec2(.61,-.77),z,r)
                +crease(delta*vec2(.77,.61),z,r);
        col*=1.-vec3(.143,.132,.108)*ao*min(1.,amount)*(1.-smoothstep(.52,.73,coc));
      }
      // Soft film shoulder and cool skylight in the shadows.
      col+=max(light/13.-.64,0.)*.095*blur;
      col=max(vec3(.0),col*1.06-.009);
      col=mix(vec3(dot(col,vec3(.21,.72,.07))),col,1.09);
      col+=vec3(.004,.009,.017)*(1.-col);
      col*=1.-.26*dot(p-.5,p-.5);
      // Fade the whole grade (including the vignette) to the direct pass
      // at a fixed camera distance, independent of screen density.
      gl_FragColor=vec4(mix(col,source,smoothstep(32.,41.,focus)),1.);
      if(previousWeight>0.)
        gl_FragColor.rgb=mix(gl_FragColor.rgb,texture2D(previousMap,p).rgb,previousWeight);
      #include <colorspace_fragment>
    }`,
    }),
  )
  let still = null, valid = false, blending = false
  function release() {
    still?.dispose()
    still = null
    blending = valid = false
    uniforms.previousMap.value = null
    uniforms.previousWeight.value = 0
  }
  return {
    render(distance, dissolve) {
      if (dissolve == null && still) release()
      if (distance >= 41 && dissolve == null) {
        valid = false
        renderer.render(scene, camera)
        return
      }
      renderer.getDrawingBufferSize(size)
      if (size.x < 1 || size.y < 1) return
      if (!dissolve || target.width !== size.x || target.height !== size.y) {
        blending = valid = false
      }
      // On a cut the previous colour and depth are still on the GPU. Keep
      // one graded frame, without reading pixels or drawing the world twice.
      if (dissolve === 1 && valid) {
        still ??= new T.WebGLRenderTarget(size.x, size.y, {
          depthBuffer: false, colorSpace: T.SRGBColorSpace,
        })
        still.setSize(size.x, size.y)
        uniforms.previousMap.value = null
        uniforms.previousWeight.value = 0
        renderer.setRenderTarget(still)
        try {
          renderer.render(screen, flat)
        } finally {
          renderer.setRenderTarget(null)
        }
        blending = true
      }
      uniforms.previousMap.value = blending ? still.texture : null
      uniforms.previousWeight.value = blending ? dissolve : 0
      target.setSize(size.x, size.y)
      uniforms.inverseSize.value.set(1 / size.x, 1 / size.y)
      uniforms.focus.value = distance
      uniforms.amount.value = T.MathUtils.clamp((41 - distance) / 18, 0, 1) * Math.min(1.7, size.y / 740)
      renderer.setRenderTarget(target)
      // Three blends fog in output space. Over dark trees the linear target
      // looks hazier than the sRGB canvas at the same density. Match that
      // boundary approximately, retaining the original haze up close.
      const fog = scene.fog?.isFogExp2 ? scene.fog : null
      const density = fog?.density
      try {
        if (fog) fog.density *= 1 - 0.2 * T.MathUtils.smoothstep(distance, 32, 41)
        renderer.render(scene, camera)
      } finally {
        if (fog) fog.density = density
        renderer.setRenderTarget(null)
      }
      renderer.render(screen, flat)
      valid = true
    },
    dispose() {
      release()
      target.dispose()
      screen.geometry.dispose()
      screen.material.dispose()
    },
  }
}
