import { metre as defaultMetre } from './sceneScale.js'
import * as T from 'three'

// Several tapering sheets curl independently around the log bed. Noise
// travels upward with the hot gases. The outer edge fades into the air.
export function hearths(scene, count, time, metre = defaultMetre) {
  const fire = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1, 6, 12),
    new T.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      vertexShader: `
    varying vec2 v;
    varying float seed;
    uniform float time;
    void main(){
      v=uv;
      seed=instanceMatrix[3].x*8.+instanceMatrix[3].z*10.;
      float phase=seed+time*5.;
      vec3 p=position;
      p.x+=v.y*v.y*(.18*sin(phase-4.*v.y)+.11*sin(phase*1.41-6.*v.y));
      p.z+=.17*cos(v.y*4.+phase);
      p.y+=v.y*(.092*cos(phase)+.107*sin(1.7*phase));
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
    }`,
      fragmentShader: `
    varying vec2 v;
    varying float seed;
    uniform float time;
    float hash(vec2 p){return fract(sin(dot(p,vec2(12.79,73.47)))*17361.538);}
    float noise(vec2 p){
      vec2 f=fract(p),i=floor(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                 mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    void main(){
      vec2 st=v*vec2(5.,3.)+vec2(seed,-time*4.4);
      float n=.71*noise(st)+.29*noise(st*2.7);
      float h=v.y;
      float heat=1.-abs(v.x-.5)*2.1-pow(h,1.33)*1.31+(n-.47)*(.52+.92*h);
      float alpha=smoothstep(.03,.31,heat)*smoothstep(.0,.11,h)*(1.-smoothstep(.78,1.,h));
      vec3 col=mix(vec3(.94,.05,.002),vec3(1.,.51,.023),smoothstep(.09,.6,heat));
      col=mix(col,vec3(1.,.95,.60),smoothstep(.55,.93,heat));
      gl_FragColor=vec4(col,alpha*.94);
      #include <colorspace_fragment>
    }`,
    }),
    count * 9,
  )
  fire.frustumCulled = false
  scene.add(fire)
  const at = new T.Object3D()
  return {
    start() {
      fire.count = 0
    },
    draw(c, y) {
      for (let j = 0; j < 9; j++) {
        const a = j * 2.4,
          r = Math.sqrt(j / 9) * 0.54,
          h = 1.48 - 0.92 * r + 0.09 * Math.sin(j)
        at.position.set(c.x + Math.sin(a) * r * metre, y + (h * 0.5 + 0.07) * metre, c.z + Math.cos(a) * r * metre)
        at.scale.set(0.74, h, 0.56).multiplyScalar(metre)
        at.rotation.set(0.18 * Math.sin(a), a, 0.16 * Math.cos(a))
        at.updateMatrix()
        fire.setMatrixAt(fire.count++, at.matrix)
      }
      fire.instanceMatrix.needsUpdate = true
    },
  }
}
