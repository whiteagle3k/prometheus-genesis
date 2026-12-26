import * as T from 'three'
import { rand } from './island.js'

// Two twig silhouettes in a single channel. Each texel records illumination
// within the spray, with zero left for the spaces between leaves.
export function leafAtlas() {
  const size=256, pixels=new Uint8Array(2*size*size)
  const state={seed:9941}, r=()=>rand(state)
  function stroke(x,z,dx,dz,w,light) {
    const n=Math.ceil(Math.hypot(dx,dz))
    for (let k=0;k<=n;k++) {
      const t=k/n, u=x+t*dx, v=z+t*dz
      const width=w*Math.sqrt(4*t*(1-t))
      for(let j=Math.floor(v-width);j<=v+width;j++)
        for(let i=Math.floor(u-width);i<=u+width;i++) {
          if(j<2 || j>=size-2 || (i&255)<2 || (i&255)>=size-2) continue
          if((i-u)**2+(j-v)**2>width*width) continue
          pixels[i+size*2*j]=Math.min(255,light*(.67+.4*t))
        }
    }
  }
  for(const pine of [false,true]) {
    const center=pine ? 384 : 128
    stroke(center,1,0,238,3,121)
    for (let j=0;j<20;j++) {
      const f=j/20, side=j%2 ? 1 : -1
      const x=center, z=9+197*f
      const dx=side*(78-54*f)*(.81+.39*r()), dz=28+17*r()
      stroke(x,z,dx,dz,1.9,138)
      const n=pine ? 62 : 24
      for (let k=0;k<n;k++) {
        const t=k/n, a=side*(.91+(k%2?1:-1)*(.42+.62*r()))
        const length=pine ? 12+21*r() : 12+16*r()
        stroke(x+dx*t,z+dz*t,length*Math.sin(a),length*Math.cos(a),
          pine ? 1.3+r() : 4.5+3.6*r(),110+90*r()+48*t)
      }
    }
  }
  const map=new T.DataTexture(pixels,2*size,size,T.RedFormat)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}
