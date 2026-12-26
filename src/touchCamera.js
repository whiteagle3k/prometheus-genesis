// Pointer events arrive one finger at a time. Sample both together at
// render time so a parallel drag doesn't alternately pinch in and out.
function sample(a,b) {
  const x=b.clientX-a.clientX, y=b.clientY-a.clientY
  return {
    x:(a.clientX+b.clientX)/2, y:(a.clientY+b.clientY)/2,
    span:Math.hypot(x,y), angle:Math.atan2(y,x),
  }
}

export function twoFingerCamera(a,b) {
  let prev=sample(a,b)
  let dx=0, dy=0, twist=0, zoom=0
  let sliding=false, tilting=false, turning=false, scaling=false
  return (a,b) => {
    const next=sample(a,b)
    dx+=next.x-prev.x
    dy+=next.y-prev.y
    // Close or crossed fingers have no reliable heading or scale.
    if (Math.min(prev.span,next.span)>=28) {
      const turn=next.angle-prev.angle
      if(Math.abs(turn)<Math.PI/2 || Math.abs(turn)>Math.PI*1.5)
        twist+=Math.atan2(Math.sin(turn),Math.cos(turn))
      zoom+=Math.log(prev.span/next.span)
    } else {
      twist=zoom=0
      turning=scaling=false
    }
    prev=next
    // Allow a pure pinch to stay on the automatic follow camera. Accumulate
    // small changes until each channel independently leaves its dead zone.
    sliding ||= Math.abs(dx)>6
    tilting ||= Math.abs(dy)>6
    turning ||= Math.abs(twist)>.045
    scaling ||= Math.abs(zoom)>.025
    const yaw=(sliding ? -dx*.008 : 0)+(turning ? twist : 0)
    const pitch=tilting ? dy*.0055 : 0
    const factor=scaling ? Math.exp(zoom) : 1
    if(sliding)dx=0
    if(tilting)dy=0
    if(turning)twist=0
    if(scaling)zoom=0
    return {yaw,pitch,factor}
  }
}
