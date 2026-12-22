// One actual encounter, drawn only for its own hour at close range. No
// simulation draws or persistent actors. Pause and rewind use the same phase.
import { ease } from './staging.js'

export function mouseStrike(t,caught,side) {
  const ramp=(start,end)=>ease((t-start)/(end-start))
  const focus=ramp(0,0.12)*(1-ramp(0.39,0.56))
  const spring=ramp(0.23,0.29)
  const land=ramp(0.29,0.33)
  const reach=spring*(1-ramp(0.36,0.49))
  const back=ramp(0.33,0.51)
  const advance=0.25*spring*(1-back)
  const startle=ramp(0.16,0.29)
  const escape=caught?0:ramp(0.28,0.49)
  return {
    focus,advance,reach,
    lift:0.31*4*spring*(1-spring)+0.085*(spring-land),
    tilt:0.10*focus+0.20*reach,
    look:-0.35*focus-0.64*reach,
    hide:caught?ramp(0.288,0.306):ramp(0.45,0.49),
    lateral:side*(-0.55+0.55*startle+1.97*escape),
    forward:1.04-0.19*startle+0.65*escape,
    beat:Math.sin(95*t)*0.5+0.5,
  }
}

export function drawMouse(pose, x, z, facing, size, side, height, model, ball, shadow) {
  if(pose.hide>=1)return
  const dx=pose.lateral*size, dz=pose.forward*size
  const u=x+Math.sin(facing)*dz+Math.cos(facing)*dx
  const v=z+Math.cos(facing)*dz-Math.sin(facing)*dx
  const floor=height(u,v)
  const facingMouse=facing+side*1.46
  const draw=model(u,floor-0.16*pose.hide,v,facingMouse,0.15)
  draw(shadow,0,0.06,0,0.64,1,1.35,0x211710)
  const bounce=0.09*pose.beat, coat=0x9f7150
  draw(ball,0,0.36+bounce,0,0.62,0.58,1.02,coat,0.12)
  draw(ball,0,0.25+bounce,0.09,0.5,0.37,0.83,0xecdcb4)
  draw(ball,0,0.42+bounce,0.44,0.49,0.46,0.56,0xb6845a)
  draw(ball,0,0.36+bounce,0.69,0.26,0.21,0.26,0xd4a177)
  draw(ball,0,0.37+bounce,0.83,0.1,0.08,0.09,0x3e2720)
  for(const sign of [-1,1]){
    draw(ball,0.17*sign,0.64+bounce,0.32,0.23,0.29,0.13,0x7d5039,0,-0.36*sign)
    draw(ball,0.17*sign,0.64+bounce,0.37,0.16,0.21,0.07,0xe5ac85)
    draw(ball,0.196*sign,0.47+bounce,0.575,0.10,0.11,0.11,0x15120f)
    for(const f of [-1,1])
      draw(ball,0.19*sign,0.09,f*0.27+0.1*sign*(pose.beat-0.5),0.11,0.12,0.25,0xd4a177)
  }
  for(let n=0;n<10;n++){
    const r=0.064-0.003*n
    draw(ball,side*Math.sin(n*0.48+pose.beat)*0.015*n,0.14+0.16*Math.exp(-n*0.5),
      -0.43-0.102*n,r,r,0.15,0x986952)
  }
}
