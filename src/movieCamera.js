import { clamp } from './island.js'
import { nearestAngle, terrainPitch } from './camera.js'
import { animalSize } from './collisions.js'

const { sin, cos, atan2, hypot } = Math
const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x))
const blend = (from, to, gain) => from + (to - from) * gain
const follow = (rate, dt) => 1 - Math.exp(-rate * dt)

// At the start of a scene pick a clear side of the action. Hold that side
// through the catch even when the hunter and quarry exchange positions.
function bearing(height, x, y, z, axis, side, spread, pitch, range, last) {
  let best, low = Infinity
  for (const sign of [side, -side]) {
    const angle = axis + sign * spread
    const yaw = last == null ? angle : nearestAngle(last, angle)
    const bank = terrainPitch(height, x, y, z, angle, pitch, Math.min(16, range))
    const turn = last == null ? 0 : Math.abs(last - yaw)
    const cost = bank * 4 + turn * .35 + (sign === side ? 0 : .04)
    if (cost < low) {
      best = yaw
      low = cost
    }
  }
  return best
}

// The pose map belongs to this render frame, after collision resolution.
// A carcass, campsite or burning cell has only a world-space position.
function locate(actor, positions, height, time) {
  const pose = positions.get(actor)
  const x = pose?.[0] ?? actor.x, z = pose?.[1] ?? actor.z
  const size = actor.type === 'animal' ? animalSize(actor,time) :
    actor.body?.height ? clamp(actor.body.height / 163,.48,1.28) : 1
  const facing = pose?.[3]?.door ? pose[3].door.a + Math.PI : pose?.[3]?.facing ?? actor.angle ?? 0
  const eye = pose?.[3]?.sleep > .52 ? .36 : size * .96
  return { x, z, facing, size, y: Math.max(0,height(x,z)) + eye }
}

// A shot is tied to a story, never to the world RNG. The camera dolly runs
// in seconds. Position and scale continue to respond to the staged action.
export function movieCamera(height) {
  let frame, key, stage, start, side, bearing0
  return function compose(shot, positions, aspect, dt, time) {
    const { subject, partner, kind, elapsed, reduced } = shot
    const hero = locate(subject,positions,height,time)
    const other = partner && locate(partner,positions,height,time)
    const dx = other ? other.x - hero.x : 0
    const dz = other ? other.z - hero.z : 0
    const separation = hypot(dx,dz)
    const pair = other ? 1 - smooth((separation-12)/6) : 0
    const chase = kind === 'hunt' || kind === 'wolf'
    const fire = kind === 'fire'
    const establishing = fire || kind === 'camp' || kind === 'island'
    const cut = !frame || key !== shot.key
    const pitch = establishing ? .56 : kind === 'work' || kind === 'cut' ? .48 :
      kind === 'shelter' || kind === 'done' ? .42 : chase ? .305 : .264
    const base = establishing ? (fire ? 21 : 18) : kind === 'fish' ? 7.7 :
      chase ? 8.3 : kind === 'cut' ? 7.6 : 6.7
    const portrait = Math.max(1, .84 / aspect)
    const size = Math.max(hero.size, (other?.size || 0) * pair)
    const range = base * Math.max(.94, size * .91) * Math.sqrt(portrait)
    if (cut || stage !== kind) {
      if (cut) {
        key = shot.key
        let n = 0
        for (const c of String(key)) n = Math.imul(n,31) + c.charCodeAt(0)
        side = n & 1 ? 1 : -1
      }
      stage = kind
      start = cut ? 0 : elapsed
      const axis = pair && separation > .45 ? atan2(dx,dz) : hero.facing
      const spread = chase || pair ? 1.49 : kind === 'fish' ? 1.19 : kind === 'shelter' ? .46 : .91
      bearing0 = bearing(height,hero.x,hero.y,hero.z,axis,side,spread,pitch,range,cut ? null : frame.angle)
    }
    const age = Math.max(0,elapsed-start)
    const approach = reduced ? 1 : smooth(age / (establishing ? 11 : 7.5))
    const arc = reduced ? 0 : smooth(age / 11) * (chase ? .23 : .54)
    const yaw = bearing0 + side * arc
    const step = clamp(dt,0,.2)
    const turn = reduced ? 0 : clamp((yaw-(frame?.angle ?? yaw))*follow(2.4,step),-.35*step,.35*step)
    const angle = cut ? yaw : frame.angle + turn
    const lead = kind === 'fish' ? .62 : establishing || pair || kind === 'shelter' ? 0 : .32
    const x = hero.x + .5 * pair * dx + lead * sin(hero.facing)
    const z = hero.z + .5 * pair * dz + lead * cos(hero.facing)
    const y = fire ? hero.y + 1.16 : pair ? blend(hero.y,other.y,.5*pair) : hero.y
    const elevation = pitch + (1-approach) * (establishing ? .14 : .12)
    // Fit the projected width and depth of both subjects into a 36° lens.
    // Turning to run toward the camera should not cause an abrupt zoom.
    const width = Math.abs(dx*cos(angle)-dz*sin(angle))
    const depth = Math.abs(dx*sin(angle)+dz*cos(angle))
    const vertical = Math.abs((other?.y ?? hero.y)-hero.y) + depth*sin(elevation)
    const fit = pair * (.5*depth + Math.max((width+2.55*size)/aspect,vertical+2.4*size)*1.95)
    const pull = (cut || start === 0) ? (establishing ? .51 : .43) : .15
    const distance = Math.max(fit,range*(1+pull*(1-approach)))
    if (cut) frame = { x, y, z, angle, pitch:elevation, distance }
    else {
      const track = follow(chase ? 11 : fire ? 2 : 8,step)
      frame = {
        x: blend(frame.x,x,track),
        y: blend(frame.y,y,follow(fire ? 2 : 6,step)),
        z: blend(frame.z,z,track),
        angle,
        pitch: blend(frame.pitch,elevation,follow(2.7,step)),
        distance: blend(frame.distance,distance,follow(frame.distance < distance ? 5 : 2.3,step)),
      }
    }
    return { ...frame, cut, span:pair*width }
  }
}
