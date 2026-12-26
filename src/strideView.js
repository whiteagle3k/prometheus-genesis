import { clamp } from './island.js'

const {sin,cos,abs,sqrt}=Math

// A short flight over a traversable rock has its apex above the rock,
// regardless of frame rate. Larger obstacles still go through navigation.
export function flightAcross(along,side,radius,height,speed) {
  if(speed<1.6 || height<.065 || abs(side)>=radius)return 0
  const centre=height*(1-(side/radius)**2)
  const apex=centre+.066*(centre/height)
  const half=Math.max(radius*1.35,speed*sqrt(2*apex/9.81))
  return Math.max(0,apex*(1-(along/half)**2))
}

// The rig and eye share support height. Gait oscillations use the resolved
// footprint phase, never the number of frames or a wall-clock animation.
export function eyeMotion(frame,kind,scale,breath,amount=1) {
  const phase=frame.stridePhase??0
  const weight=amount*(frame.walk??0)
  const run=clamp(frame.run??0)
  const animal=kind!=null
  const spring=kind===2 ? 1.48 : kind===9 ? .22 : kind===3 || kind===8 ? .63 : 1
  const beat=cos(2*phase)
  const bounce=animal
    ? (.012+.014*run)*sin(phase)+(.014+.055*run*spring)*beat+.025*run*spring*cos(phase)
    : .019*beat*(1-2.7*run)-.004*cos(4*phase)
  const roll=(animal ? .009:.013)+run*.013
  return {
    height:scale*(bounce*weight+breath*.004*amount*(1-weight)),
    side:scale*weight*(animal ? .014:.023)*cos(phase-.24),
    pitch:weight*((animal ? .009:.005)*sin(2*phase-.42)+run*.008*sin(phase)),
    roll:weight*roll*sin(phase-.78),
    surge:scale*weight*(.013+.021*run)*sin(phase*2),
    fov:weight*run*3.1,
  }
}

// Filter the landing, not the takeoff. Upward clearance always wins.
export function landing(prev,up,dt) {
  return Math.max(up,prev*Math.exp(-dt*17))
}
