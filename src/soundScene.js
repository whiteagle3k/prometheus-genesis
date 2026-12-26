import { yearHours } from './species.js'
import { listenToSignals } from './mind.js'
import { cues } from './audio/cues.js'

const clamp = x => Math.max(0, Math.min(1, x))
const smooth = x => clamp(x)**2 * (3 - 2*clamp(x))

// Listen from the focus point, so rotating about a resident leaves them
// centred. Use actual lens distance, including interpolated cinema shots.
export function perspective(distance) {
  const high = smooth(Math.log(Math.max(12,distance)/12) / Math.log(9))
  return { music:.06 + .50*high, world:.94 - .79*high, detail:1-smooth((distance-24)/54) }
}

export function spatial(camera, x, z, radius) {
  // Source coordinates are in map cells. Listening radii and lens distance are metres.
  const unit = camera.metre ?? 1
  const dx = (x-camera.x)/unit, dz = (z-camera.z)/unit
  const gap = Math.hypot(dx,dz)
  const right = dx*Math.cos(camera.angle)-dz*Math.sin(camera.angle)
  return { gain:1-smooth(gap/radius), pan:.88 * right/Math.max(3, gap) }
}

function closest(camera, sources, radius, enabled) {
  let nearest, limit = (radius * (camera.metre ?? 1))**2
  for (const point of sources) {
    if (enabled && !enabled(point)) continue
    const d = (point.x-camera.x)**2 + (point.z-camera.z)**2
    if (d < limit) { limit=d; nearest=point }
  }
  return nearest ? spatial(camera,nearest.x,nearest.z,radius) : {gain:0,pan:0}
}

export function landscape(w, camera, banks, day, rain, quiet) {
  const mix = perspective(camera.distance)
  const river = closest(camera,banks,16)
  let fire = closest(camera,w.tribes,11,c=>c.size && !c.relocation && c.fire>0)
  const blaze = closest(camera,w.natureDynamics?.fire?.cells ?? [],18,c=>c.heat>0)
  if (blaze.gain>fire.gain) fire=blaze
  // Accelerated weather must not switch the ambience every few frames.
  const air = quiet ? .34 : rain ? .28 : 1
  return {
    ...mix, beds:{
      valley:[mix.music,0],
      day:[.32*air*(quiet ? 1 : day),0],
      night:[quiet ? 0 : .29*air*(1-day),0],
      rain:[!quiet && rain ? .46 : 0,0],
      fire:[quiet ? 0 : .48*fire.gain,fire.pan],
      river:[.49*river.gain,river.pan],
    }
  }
}

// Match a complete word. A greedy prefix would turn u + ma into um + a.
const voiced = new Set(Object.keys(cues).filter(k=>k.startsWith('low_')).map(k=>k.slice(4)))
export function syllables(form) {
  if (/[ -]/.test(form)) {
    const parts = form.split(/[ -]/).map(syllables)
    return parts.every(p => p.length) ? parts.flat() : []
  }
  if (voiced.has(form)) return [form]
  for (const first of voiced) {
    if (!form.startsWith(first)) continue
    const second = form.slice(first.length)
    if (voiced.has(second)) return [first,second]
  }
  return []
}

// Cooldowns use the audio clock. A long jump never queues the intervening
// actions. Positions and foot plants come from collision-resolved poses.
export function activitySounds() {
  let previous = new WeakMap(), lastWorld, lastHour
  const next = new Map()
  return function listen(w, positions, camera, now, day, moving) {
    if (lastWorld!==w || w.time<lastHour || w.time>lastHour+1) {
      previous = new WeakMap()
      next.clear()
    }
    const advanced = w===lastWorld && w.time===lastHour+1
    lastWorld=w
    lastHour=w.time
    const signals = listenToSignals(w)
    if (!moving || camera.distance>=78) return []
    const choices = new Map()
    const children = []
    const unit = camera.metre ?? 1
    function offer(key, at, level, delay, group=key, pitch=1, parts) {
      if (!at.gain || next.get(group)>now) return
      const gain = at.gain*level
      if (gain>.012 && !(choices.get(group)?.gain>=gain))
        choices.set(group,{key,group,delay,gain,pan:at.pan,pitch,parts})
    }
    for (const [p,[x,z,walk,pose]] of positions) {
      const animal = p.type==='animal'
      const wolf = animal && p.kind===7
      if ((x-camera.x)**2+(z-camera.z)**2 > ((wolf ? 42 : 13) * unit)**2) continue
      const at = spatial(camera,x,z,13)
      const id = animal ? p.uid : p.id
      const running = pose?.run>.26 && walk>.15
      const step = Math.floor((pose?.stridePhase ?? 0)/Math.PI)
      const old = previous.get(p)
      const strike = pose?.thrust>.46
      previous.set(p,{step, strike, running, thirst:p.thirst})
      const pitch = .93 + (id%9)*.018
      if (animal) {
        if (wolf && day<.12 && !running && (w.time+id)%11===0)
          offer('howl',spatial(camera,x,z,42),.34,48)
        if (!running || ![0,1,3,4,5].includes(p.kind)) continue
        if (!old?.running && p.kind===1) offer('boar',at,.58,4)
        if (!old?.running || old.step!==step) offer('hooves',at,.39, .64,'hooves',pitch)
        continue
      }
      if (pose?.sleep>.6) {
        if (at.gain>.78) offer('sleep',at,.13,7,'sleep',pitch)
        continue
      }
      const age = (w.time-p.born)/yearHours(w)
      const signal = signals.get(p)
      if (advanced && signal?.at===w.time) {
        const register = p.sex || age<13 ? 'high_' : 'low_'
        const parts = syllables(signal.form).map(s=>register+s)
        if (parts.length) offer('call',at,.36,2.4,'voice',pitch*(age<13?1.13:1),parts)
      }
      if (p.ill && (w.time+id)%7===0) offer('cough',at,.24,16,'voice',pitch)
      if (age>=3 && age<12 && !p.ill && day>.6 && !running && p.hunger<70 && p.thirst<70)
        children.push({x,z,at})
      if (running) offer('pant',at,.17,2.3,'pant',pitch)
      if (strike && !old?.strike) offer('spear',at,.58,1.3)
      if (walk>.18 && old && old.step!==step) {
        const key = running ? 'run' : 'step'
        offer(key+(step%2?'2':''),at,running ? .31 : .21,running ? .19 : .33,'foot',pitch)
      }
      if (pose?.drop?.cargo==='wood') offer('wood',at,.46,3)
      if (p.action==='drink' && p.thirst===0 && old && old.thirst!==0) offer('drink',at,.38,3)
      if (p.work?.at===w.time) {
        if (p.action==='wood') offer('snap',at,.35,4)
        if (p.action==='forage') offer('brush',at,.24,4)
      }
      if (p.action==='invent' && !walk && /spear|stone|flint/i.test(p.reason))
        offer('stone',at,.39,5)
    }
    for (const kid of children)
      if (children.some(other=>other!==kid && Math.hypot(kid.x-other.x,kid.z-other.z)<2.8*unit))
        offer('laugh',kid.at,.18,29,'voice')
    const audible = [...choices.values()].sort((a,b)=>b.gain-a.gain).slice(0,3)
    for (const cue of audible) next.set(cue.group,now+cue.delay)
    return audible
  }
}
