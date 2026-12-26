import { clamp } from './island.js'
import { nearestAngle, terrainPitch } from './camera.js'
import { metre as defaultMetre, spacing } from './sceneScale.js'
import { animalSize } from './collisions.js'

const { sin, cos, atan2, hypot } = Math
const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x))
const blend = (from, to, gain) => from + (to - from) * gain
const follow = (rate, dt) => 1 - Math.exp(-rate * dt)

// Three-quarter tracking, a closer view of the hands and face, a high
// reverse revealing the route, then a low profile. Each plan begins on
// a dissolve. A turn by the actor never flips the camera across the path.
const plans = [
  { side: 1, spread:1.04, pitch:.28, distance:7.45, pull:.18, arc:.34 },
  { side:-1, spread: .62, pitch:.14, distance:4.08, pull:.15, arc:-.28 },
  { side:-1, spread:2.47, pitch:.64, distance:12.4, pull:-.19, arc:.34 },
  { side: 1, spread:1.62, pitch:.21, distance:5.86, pull:.16, arc:-.30 },
]

function pinnedPlan(shot, hero, chase) {
  const plan = plans[(shot.plan ?? 0) % plans.length]
  const close = plan === plans[1]
  const sleep = shot.kind === 'shelter'
  const fish = shot.kind === 'fish'
  const work = shot.kind === 'work' || shot.kind === 'cut' || shot.kind === 'done'
  // Look back through the door at a sleeper. For a chase stay on
  // the hunter's side of the prey, particularly for very large animals.
  const spread = sleep ? plan.spread * .32 :
    chase ? 1.82 + (plan.spread - 1) * .32 : fish ? 1.2 + plan.spread * .27 : plan.spread
  const size = Math.max(.68, hero.size)
  const pitch = plan.pitch + (sleep ? .24 : work ? .20 : fish ? .12 : 0)
  const distance = plan.distance + (chase ? 1.94 : fish ? 1.29 : work ? .68 : 0)
  return {
    ...plan, spread, pitch, distance:distance * size,
    arc:plan.arc * (chase || fish || sleep ? .38 : 1),
    lift: (close && !sleep && !work && !fish && !chase ? .18 : work ? -.11 : 0) * size,
    lead: shot.reduced || sleep ? 0 : (chase ? .82 : fish ? .56 : work ? .29 : close ? .11 : .32) * size,
  }
}

// At the start of a scene pick a clear side of the action. Hold that side
// through the catch even when the hunter and quarry exchange positions.
function bearing(height, x, y, z, axis, side, spread, pitch, range, last, metre) {
  let best, low = Infinity
  for (const sign of [side, -side]) {
    const angle = axis + sign * spread
    const yaw = last == null ? angle : nearestAngle(last, angle)
    const bank = terrainPitch(height, x, y, z, angle, pitch, Math.min(16, range), metre)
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
function locate(actor, positions, height, time, metre) {
  const pose = positions.get(actor)
  const x = pose?.[0] ?? actor.x, z = pose?.[1] ?? actor.z
  const size = actor.type === 'animal' ? animalSize(actor,time) :
    actor.body?.height ? clamp(actor.body.height / 163,.48,1.28) : 1
  const facing = pose?.[3]?.door ? pose[3].door.a + Math.PI : pose?.[3]?.facing ?? actor.angle ?? 0
  const eye = pose?.[3]?.sleep > .52 ? .36 : size * .96
  return { x, z, facing, size, y: Math.max(0,height(x,z)) + eye * metre }
}

// A shot is tied to a story, never to the world RNG. The camera dolly runs
// in seconds. Position and scale continue to respond to the staged action.
export function movieCamera(height, metre = defaultMetre) {
  const campSpacing = spacing(metre)
  let frame, key, stage, start, side, bearing0, pinned = false
  return function compose(shot, positions, aspect, dt, time) {
    const { subject, partner, kind, elapsed, reduced } = shot
    const hero = locate(subject,positions,height,time,metre)
    const other = partner && locate(partner,positions,height,time,metre)
    const dx = other ? other.x - hero.x : 0
    const dz = other ? other.z - hero.z : 0
    const separation = hypot(dx,dz)
    const pair = other ? 1 - smooth((separation / metre - 24) / 18) : 0
    const chase = kind === 'hunt' || kind === 'wolf'
    const plan = shot.pinned && pinnedPlan(shot,hero,chase)
    const fire = kind === 'fire'
    const establishing = fire || kind === 'camp' || kind === 'island'
    const cut = !frame || key !== shot.key
    const pitch = plan ? plan.pitch : establishing ? .56 : kind === 'work' || kind === 'cut' ? .48 :
      kind === 'shelter' || kind === 'done' ? .42 : chase ? .305 : .264
    const base = establishing ? (fire ? 21 : 18) : kind === 'fish' ? 7.7 :
      chase ? 8.3 : kind === 'cut' ? 7.6 : 6.7
    const portrait = Math.max(1, .84 / aspect)
    const size = Math.max(hero.size, (other?.size || 0) * pair)
    const range = (plan ? plan.distance : base * Math.max(.94, size * .91)) * Math.sqrt(portrait) *
      (establishing && !plan ? fire || kind === 'island' ? 1 : campSpacing : metre)
    if (cut || stage !== kind || pinned !== !!plan) {
      pinned = !!plan
      if (cut) {
        key = shot.key
        let n = 0
        for (const c of String(key)) n = Math.imul(n,31) + c.charCodeAt(0)
        side = n & 1 ? 1 : -1
      }
      stage = kind
      start = cut || plan ? 0 : elapsed
      const axis = pair && separation > .45 * metre ? atan2(dx,dz) : hero.facing
      if (plan) side = plan.side
      const spread = plan ? plan.spread : chase || pair ? 1.49 : kind === 'fish' ? 1.19 : kind === 'shelter' ? .46 : .91
      bearing0 = bearing(height,hero.x,hero.y,hero.z,axis,side,spread,pitch,range,cut ? null : frame.angle,metre)
    }
    const age = Math.max(0,elapsed-start)
    const approach = reduced ? 1 : smooth(age / (establishing ? 11 : 7.5))
    const arc = reduced ? 0 : smooth(age / 11) * (plan ? plan.arc : chase ? .23 : .54)
    const yaw = bearing0 + side * arc
    const step = clamp(dt,0,.2)
    const turn = reduced ? 0 : clamp((yaw-(frame?.angle ?? yaw))*follow(2.4,step),-.35*step,.35*step)
    const angle = cut ? yaw : frame.angle + turn
    // Let the quarry lead the eye, but keep the lens on the actor. A
    // distant partner must not pull a pinned subject out to the edge.
    // At 36 degrees the half-width is .325 * range * aspect. Allow
    // roughly a third of that for lead room, including on narrow screens.
    const lead = plan ? Math.min(plan.lead * metre,range*aspect*.104) :
      metre * (kind === 'fish' ? .62 : establishing || pair || kind === 'shelter' ? 0 : .32)
    const weight = plan ? Math.min(.5,lead / Math.max(separation,.01*metre))*pair : .5*pair
    const ahead = plan ? lead * (1-pair) : lead
    const x = hero.x + weight * dx + ahead * sin(hero.facing)
    const z = hero.z + weight * dz + ahead * cos(hero.facing)
    const y = plan ? hero.y + plan.lift * metre : fire ? hero.y + 1.16 : pair ? blend(hero.y,other.y,.5*pair) : hero.y
    const elevation = pitch + (1-approach) * (plan ? .06 : establishing ? .14 : .12)
    // Fit the projected width and depth of both subjects into a 36° lens.
    // Turning to run toward the camera should not cause an abrupt zoom.
    const width = Math.abs(dx*cos(angle)-dz*sin(angle))
    const depth = Math.abs(dx*sin(angle)+dz*cos(angle))
    const vertical = Math.abs((other?.y ?? hero.y)-hero.y) + depth*sin(elevation)
    const fit = plan ? 0 : pair * (.5*depth + Math.max((width+2.55*size*metre)/aspect,vertical+2.4*size*metre)*1.95)
    const pull = plan ? plan.pull : (cut || start === 0) ? (establishing ? .51 : .43) : .15
    const distance = Math.max(fit,range*(1+pull*(1-approach)))
    if (cut) frame = { x, y, z, angle, pitch:elevation, distance }
    else {
      const normal = follow(chase ? 11 : fire ? 2 : 8,step)
      // A receding subject must stay inside the frame even if it travelled
      // hundreds of metres in one model hour. Keep small moves damped.
      const offset = hypot(x-frame.x, y-frame.y, z-frame.z)
      const track = establishing || !offset ? normal :
        Math.max(normal, 1 - distance * Math.min(aspect,1) * .075 / offset)
      frame = {
        x: blend(frame.x,x,track),
        y: blend(frame.y,y,track === 1 ? 1 : follow(fire ? 2 : 6,step)),
        z: blend(frame.z,z,track),
        angle,
        pitch: blend(frame.pitch,elevation,follow(2.7,step)),
        distance: blend(frame.distance,distance,follow(frame.distance < distance ? 5 : 2.3,step)),
      }
    }
    return { ...frame, cut, span:plan ? Math.min(range*.38,pair*width) : pair*width }
  }
}
