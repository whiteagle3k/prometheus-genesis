import { clamp } from './island.js'

const { sin, cos, atan2, PI } = Math
const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t))

// Resolve one stride in the same model-space units as the skeleton. At
// full stride the sole moves backwards by exactly the travel of the root
// during support. The swing rejoins that line with matching velocity.
export function gait(p, g, step, spear, loaded, width = 1, ground) {
  const { bend, walk, pass, run, tired, rest } = g
  const phase = p.frame?.stridePhase ?? atan2(step, pass)
  const stride = (p.frame?.stride || 1.32) / width
  const moving = smooth(walk / .28) * (1 - rest)
  const pace = run * (loaded ? .72 : 1)
  // Narrower rigs reach their extension limit sooner. Lift off earlier
  // instead of shortening the planted foot's path and sliding it.
  const support = Math.min(.56 - .24 * pace + (loaded ? .025 : 0), (.86 + .07 * pace) / stride)
  const half = support / 2
  const weight = loaded ? .68 : 1

  function foot(side) {
    // At right midstance the cosine is -1. Left is half a cycle later.
    const u = phase / (2 * PI) + (side > 0 ? 0 : .5)
    const cycle = u - Math.floor(u) - .5
    const t = (cycle < 0 ? cycle + 1 : cycle) - half
    const swing = clamp(t / (1 - support))
    const airborne = Math.abs(cycle) > half
    const sweep = airborne ? smooth(swing) - t - half : -cycle
    const lift = airborne ? sin(PI*swing) ** 2 : 0
    const push = airborne ? 1 - smooth(swing / .64) : smooth((cycle / half - .46) / .54)
    const strike = airborne ? smooth((swing - .62) / .38) : 1 - smooth((cycle / half + 1) / .33)
    const open = spear ? 1 - moving : 0
    const x = side * (.133 - .041 * moving + .07 * bend + .039 * open)
    const z = .022 + sweep * stride * moving - .178 * open * side
    const yaw = side * (.12 - .064 * moving)
    // Fit heel and ball to the terrain. Positive pitch rolls onto the toe.
    const heel = -.035, toe = .177
    const surface = d => ground ? ground(x + d*sin(yaw), z + d*cos(yaw)) * (1-rest) : 0
    const a = surface(heel), b = surface(toe)
    const slope = clamp(atan2(a-b, toe-heel), -.44, .44)
    const roll = push * (.39 + .32 * pace) - strike * (.164 - .085 * pace)
    const pitch = slope * (1 - moving * lift) + moving * (roll + lift * (.07 + .24 * pace))
    const height = Math.max(a + heel*sin(pitch), b + toe*sin(pitch))
    const clearance = moving * lift * (.102 + pace * (.25 - .15 * sin(PI*(swing-.5)))) *
      (1 - .2*tired) * (loaded ? .83 : 1)
    return {
      x, z, yaw, pitch,
      y: height + clearance + pace*Math.min(.135,(p.frame?.hop || 0)*.62) + rest * (side > 0 ? .093 : .038),
    }
  }

  return {
    right: foot(1),
    left: foot(-1),
    sway: -pass * (.044 - .02 * pace) * (loaded ? 1.15 : 1),
    twist: (.125 + .063 * pace) * step * weight,
    roll: -.047 * pass * weight,
    // Walking vaults over a supporting leg. Running compresses it on
    // contact, then extends it as both feet leave the ground.
    drop: .016 + .047 * step*step + (loaded ? .022 : 0) + tired * .018 +
      pace * (.076 - .134 * step*step),
  }
}
