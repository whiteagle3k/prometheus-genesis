import * as T from 'three'
import { rand } from './island.js'

const {sin,cos,PI} = Math
const offset = ([x,y,z],a,w,h) => [x+sin(a)*w,y+h,z+cos(a)*w]
const at = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t)
const base = [0,0,0]

// All distances in this model are fractions of mature height. Reuse the
// branching skeleton across detail passes so the growing tips meet real limbs.
export function treeModel(pine, level, start, end) {
  const pos = [], colors = [], lod = [], uv = []
  const state = {seed: 1827 + level * 17 + Number(pine)}
  const r = () => rand(state)
  const bark = new T.Color(pine ? 0x705243 : 0x695343)
  const green = new T.Color(pine ? 0x326546 : 0x668736)
  const tips = new T.Color(pine ? 0x71924d : 0x879e43)
  let pivot = level ? .64 : 0
  function tri(a,b,c,tint,light) {
    pos.push(...a,...b,...c)
    uv.push(0,0,0,0,0,0)
    for (const p of [a,b,c]) {
      const k = light * (.7 + .6*p[1])
      colors.push(tint.r*k,tint.g*k,tint.b*k)
      lod.push(start,end,pivot)
    }
  }

  // Orient the section perpendicular to the branch, even for near-horizontal roots.
  function limb(from,to,bottom,top,n) {
    const axis=new T.Vector3().fromArray(to).sub(new T.Vector3().fromArray(from)).normalize()
    const u=new T.Vector3(Math.abs(axis.y)>.9?1:0,Math.abs(axis.y)>.9?0:1,0).cross(axis).normalize()
    const v=new T.Vector3().crossVectors(axis,u)
    const ring=(p,w)=>Array.from({length:n},(_,i)=>{
      const a=i*2*PI/n
      return new T.Vector3().fromArray(p).addScaledVector(u,w*cos(a)).addScaledVector(v,w*sin(a)).toArray()
    })
    const a=ring(from,bottom), b=ring(to,top)
    for (let i=0;i<n;i++) {
      const j=(i+1)%n, light=.76+.48*r()
      tri(a[i],a[j],b[i],bark,light)
      tri(b[i],a[j],b[j],bark,light)
    }
  }

  // Irregular two-ring lobes with a broken, sunlit upper surface.
  function lobe(p,w,h,n,light) {
    const a=r()*6.28, top=offset(p,a,w*.27,h), bottom=offset(p,a+2,w*.24,-h*.7)
    const low=[], high=[]
    for (let i=0;i<n;i++) {
      const t=a+2*PI*i/n
      low.push(offset(p,t,w*(.76+.41*r()),h*(r()*.36-.28)))
      high.push(offset(p,t+1.6/n,w*(.53+.38*r()),h*(r()*.32+.31)))
    }
    for (let i=0;i<n;i++) {
      const j=(i+1)%n
      tri(low[j],low[i],bottom,green,light*.55)
      tri(low[i],low[j],high[i],green,light*(.67+.27*r()))
      tri(high[i],low[j],high[j],green,light*(.8+.41*r()))
      tri(high[i],high[j],top,green,light*(1+.37*r()))
    }
  }

  function spray(a,b,w,light) {
    const angle=Math.atan2(b[0]-a[0],b[2]-a[2])
    const left=offset(at(a,b,.46),angle-PI/2,w,-w*.31)
    const right=offset(at(a,b,.57),angle+PI/2,w,-w*.54)
    const hue=r()<.26 ? tips : green
    tri(a,left,b,hue,light)
    tri(a,b,right,hue,light*.88)
    tri(b,left,a,green,light*.61)
    tri(right,b,a,green,light*.55)
  }

  // The card has two lit faces. In the distance its shaded base merges
  // into the solid lobe. Nearby the atlas resolves the leaves and needles.
  function twig(p,angle,w,length,dy,roll,light) {
    const tip=offset(p,angle,length,dy)
    const edge=(q,s)=>offset(q,angle+PI/2,s*w*cos(roll),s*w*sin(roll))
    const a=edge(p,-1), b=edge(p,1), c=edge(tip,-1), d=edge(tip,1)
    const left=pine ? .501 : .001, right=left+.498
    const paint=r()<.17 ? tips : green
    tri(a,b,c,paint,light)
    tri(c,b,d,paint,light)
    tri(c,b,a,green,light*.74)
    tri(d,b,c,green,light*.74)
    const start=uv.length-24
    const coords=[left,0,right,0,left,1, left,1,right,0,right,1,
                  left,1,right,0,left,0, right,1,right,0,left,1]
    for(let i=0;i<24;i++) uv[start+i]=coords[i]
  }

  const fork = pine ? [0,.28,0] : [.024,.28,-.011]
  if (!level) {
    limb([0,-.045,0],fork,pine ? .019 : .026,.016,5)
    limb(fork,[0,.77,0],.017,.006,4)
  }
  if (level===2) {
    pivot=0
    // Knotty flares near the ground, with most of each root below the soil.
    for(let i=0;i<6;i++) {
      const a=i*2.4, bend=offset(base,a,.031,.013)
      limb(bend,offset(base,a+r()*.36,.05+.048*r(),-.012),.013,.003,5)
      limb(bend,at(base,fork,.15+r()*.17),.014,.008,5)
    }
    // A few fern fans and young shoots share the sheltered root zone.
    // They fold into the soil with the fine root geometry.
    for(let i=0;i<3;i++) {
      const foot=offset(base,i*2.39,.043+.083*r(),-.012)
      const h=.024+r()*.036
      for(let j=0;j<9;j++)
        twig(foot,j*2.4,.018+.022*r(),.022+.054*r(),h*(.62+r()),r()-.5,.82+.42*r())
    }
    pivot=.64
  }

  if (level===2) {
    // Older limbs taper to a bare fork below the live canopy.
    pivot=.28
    const node=at(base,fork,.82)
    const end=offset(node,.92,.107,.041)
    limb(node,end,.009,.003,5)
    limb(at(node,end,.65),offset(end,2.1,.035,.038),.005,.001,4)
    pivot=.64
  }
  if (pine) {
    if (!level) {
      // Asymmetric skirts keep a recognisable fir silhouette from above.
      for(let i=0;i<4;i++) {
        const y=.32+.161*i, rim=[]
        for(let j=0;j<7;j++)
          rim.push(offset(base,j*2*PI/7+i*2.4,(.174-.035*i)*(.84+.29*r()),y+r()*.054))
        for(let j=0;j<7;j++) {
          tri(rim[j],rim[(j+1)%7],[0,Math.min(1,y+.31),0],green,.66+.15*i+r()*.18)
          tri(rim[(j+1)%7],rim[j],[0,y+.045,0],green,.49+.07*i)
        }
      }
    }
    for(let i=0;i<37 && level;i++) {
      const t=i/37, a=i*2.4+.26*sin(i), reach=(.22-.176*t)*(.93+.14*cos(i*4))
      const neck=[0,.366+.59*t,0], tip=offset(neck,a,reach,-reach*(.51+.27*sin(i*1.6)))
      const elbow=offset(neck,a+.12,reach*.49,-reach*.09)
      if(level===1) {
        const left=offset(elbow,a-1.6,reach*.5,-reach*.18)
        const right=offset(elbow,a+1.6,reach*.43,-reach*.29)
        const ridge=offset(elbow,a,0,reach*.32)
        const light=.63+t*.61
        tri(left,tip,ridge,green,light)
        tri(tip,right,ridge,green,light*1.18)
        tri(right,left,ridge,green,light*.89)
        tri(tip,left,right,green,light*.65)
        for(const side of [-1,1]) twig(elbow,a+side*.36,reach*.43,reach*.9,-reach*.51,side*.44,light+.23)
      } else if (level===2) {
        limb(neck,elbow,.007,.004,3)
        limb(elbow,tip,.004,.001,3)
        for(let k=-2;k<=2;k++)
          twig(at(elbow,tip,.46),a+k*.32,.052,.043+.033*r(),-.073+r()*.046,k*.45,.85+.48*t)
        for(let k=0;k<8;k++) {
          const s=.26+k*.089, side=k%2?1:-1
          const p=at(s<.5?neck:elbow,s<.5?elbow:tip,s<.5?s*2:s*2-1)
          spray(p,offset(p,a+side*.88,reach*(.62-.32*s),-reach*(.08+r()*.35)),reach*.14,.65+.43*t+.23*r())
        }
      } else {
        for(let k=0;k<10;k++) {
          const p=at(elbow,tip,r())
          const dir=a+1.76*(r()-.5)
          const b=offset(p,dir,.048+r()*.025,-.015-r()*.046)
          spray(p,b,.006+r()*.009,.63+.6*t+.29*r())
        }
      }
    }
  } else {
    if (!level) {
      lobe([.016,.711,-.008],.248,.274,6,.83)
      lobe([-.131,.565,.056],.169,.158,4,.86)
      lobe([.143,.606,-.063],.159,.162,4,.77)
    }
    for (let i=0;i<9 && level;i++) {
      const a=i*2.4, y=.49+i*.045+.041*cos(i*3.1)
      const reach=(.222-.012*i)*(.95+.22*sin(i*1.73))
      const origin=at(fork,[0,.77,0],i*.084)
      const bend=offset(origin,a+.31,reach*.48,(y-origin[1])*.34)
      const head=offset(base,a,reach,y)
      if(level===1) {
        limb(origin,bend,.014,.01,4)
        limb(bend,head,.01,.004,4)
        lobe(head,.092+.043*r(),.102+.022*r(),7,.72+i*.053)
        for (let j=0;j<13;j++) {
          const dir=a+j*2.4
          twig(offset(head,dir,.027,j*.016-.099),dir,.072,.135+.081*r(),.154*r()-.047,
            j*1.15,.72+.45*r())
        }
      }
      for(let k=0;k<4 && level>=2;k++) {
        const direction=a+(k-1.5)*1.12
        const tip=offset(head,direction,.105+.032*cos(i+k),.056*sin(i*4+k*2))
        if (level===2) {
          limb(at(bend,head,.67),tip,.006,.001,3)
          lobe(tip,.063+.035*r(),.065+.032*r(),5,.76+i*.06+.14*r())
          for(let j=0;j<5;j++) {
            const dir=direction+(r()-.5)*3.65
            twig(offset(tip,dir,.018,r()*.127-.062),dir,.056,.083+.054*r(),.12*r()-.05,j*1.26,
              .92+.54*r())
          }
        } else {
          for (let j=0;j<10;j++) {
            const dir=direction+(r()-.5)*3.9
            const p=offset(tip,dir,r()*.086,(r()-.46)*.125)
            spray(p,offset(p,dir,.032+r()*.044,.045*(r()-.3)),.012+.011*r(),.79+r()*.48)
          }
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('lodBand',new T.Float32BufferAttribute(lod,3))
  geo.computeVertexNormals()
  return geo
}
