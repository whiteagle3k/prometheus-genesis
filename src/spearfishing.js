// All times here are simulated seconds from contact. Nothing advances on
// pause, and a seek reconstructs the same fish, motion and running count.
import { clamp } from './island.js'

const ramp=(t,a,b)=>{
  const u=clamp((t-a)/(b-a))
  return u*u*(3-2*u)
}
export function fishingFrame(bout,second){
  if(!bout || second<(bout.arrival??0))return
  let attempts=0,caught=0,active
  for(const event of bout.passes){
    const t=second-event.second
    if(t>=0){ attempts++; if(event.hit)caught++ }
    if(t>=-4.8 && t<4)active={t,hit:event.hit,side:event.second%2?1:-1}
  }
  const onPoint=active?.hit && active.t>=0 && active.t<2.65
  const tally={attempts,caught,landed:caught-(onPoint?1:0),grayling:bout.grayling}
  if(!active)return tally
  const {t,hit}=active
  const aim=ramp(t,-3.3,-.55)*(1-ramp(t,.42,1.8))
  // Slide the shaft lengthwise. Only raise the point after contact.
  const thrust=ramp(t,-.235,.055)*(1-ramp(t,.23,hit?1.18:.86))
  const lift=hit ? ramp(t,.44,1.48)*(1-ramp(t,2.4,3.8)) : 0
  return {...tally,...active,aim,thrust,lift}
}

// A shoal is a population, not a row of available targets. Beyond the
// shallows it can be seen but only an approach in fishingFrame comes
// within reach of a point. Use the same normal as the bank stance.
export function offshore(reach,metre,j,beat){
  const dx=reach.pool.x-reach.x, dz=reach.pool.z-reach.z
  const forward=(4.5+.34*j)*metre/(Math.hypot(dx,dz)||1)
  const radius=metre*(.6+.16*j)
  return {x:reach.pool.x+dx*forward+radius*Math.cos(beat),
    z:reach.pool.z+dz*forward+radius*.82*Math.sin(beat)}
}

// The two render rigs, both hands and the impaled fish share this grip.
export function riverGrip(strike,lift=0){
  return {x:.115+.14*lift, y:1.306-.463*strike+.055*lift, z:.139+.376*strike-.088*lift}
}

export function shoalTarget(frame){
  const {t,side,hit,lift}=frame
  if(t==null)return
  const approach=ramp(t,-4.8,-.06)
  const dart=hit?0:ramp(t,-.10,.88)
  const size=ramp(t,-4.8,-3.7)*(1-ramp(t,hit?2.16:.71,hit?2.65:1.13))
  if(!size)return
  const pinned=hit && t>=0
  const hand=riverGrip(frame.thrust,lift)
  const angle=2.43-.39*lift
  const forward=hand.z+1.29*Math.sin(angle)
  return {
    u:pinned?hand.x:.115+side*(1.16*(1-approach)-dart*1.35),
    f:pinned?forward:1.35+(1-approach)*.75+.82*dart,
    y:pinned ? Math.max(0,hand.y+1.29*Math.cos(angle)) : 0,
    yaw:-side*(1.98-.48*approach-.55*dart)+lift*.32,
    roll:lift*1.17, size,
  }
}
