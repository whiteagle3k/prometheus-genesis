// Resolve shared simulation cells into walkable positions at the scale of
// the figures. Keep the simulation, its random streams and replay untouched.
import { metre as defaultMetre, spacing } from './sceneScale.js'
import { layoutFor } from './earth.js'
import { riverbank } from './riverbank.js'
import { pursuits } from './pursuit.js'
import { atBed, atHuntingBed, sleeping } from './nightRest.js'
export { atBed, sleeping }
import { clamp, dist } from './island.js'
const { cos, sin, PI } = Math
const TAU = 2 * PI
export const shelterCount = (size) => Math.max(4, Math.ceil(size / 3))
// Keep an occupied outer shelter up until the last sleeper in it leaves.
export const shelterSize = (c, scene) => Math.max(c.size, scene?.occupiedMats?.get(c) ?? 0)
export function shelters(c, height, metre = defaultMetre) {
  const campSpacing = spacing(metre)
  const huts = []
  for (let ring = 0; ring < 4; ring++) {
    const radius = (4.9 + ring * 4.25) * campSpacing,
      n = 5 + ring * 5
    for (let j = 0; j < n - 1; j++) {
      const a = 1.18 + (TAU * j) / n
      const x = c.x + radius * sin(a),
        z = c.z + radius * cos(a)
      if (
        [
          [0, 0],
          [1.5, 0],
          [-1.5, 0],
          [0, 1.5],
          [0, -1.5],
        ].some(([u, v]) => height(x + u * metre, z + v * metre) < 0.12)
      )
        continue
      if (Math.abs(height(x, z) - height(x - metre, z)) > 0.85 * metre) continue
      huts.push({ x, z, a })
    }
  }
  // On a very narrow custom coast keep at least one roof at the campsite.
  return huts.length ? huts : [{ x: c.x + 3 * campSpacing, z: c.z, a: PI / 2 }]
}
export function storeSite(c, metre = defaultMetre) {
  const campSpacing = spacing(metre)
  return { x: c.x - 0.26 * campSpacing, z: c.z + 3.45 * campSpacing }
}
export const atWork = (w, p) => p.work?.at === w.time && p.work.action === p.action
// Reserve occupied mats before placing newcomers. A death or departure
// earlier in the roster changes ranks, but should never move a sleeper.
function reserveMats(w, people, layout, previous) {
  const camps = new Map()
  for (const p of people) {
    const old = previous.get(p.id)
    if (old?.mat == null || old.infant || !(old.restUntil > w.time - 1)) continue
    const c = w.tribes[p.tribe]
    const hut = layout(c)[Math.floor(old.mat / 3)]
    if (!hut || dist(hut, old.hut) > 1e-6) continue
    if (!camps.has(c)) camps.set(c, new Map())
    camps.get(c).set(old.mat, p.id)
  }
  return camps
}
export function choreograph(w, layout, huntingPitch = ({ x, z }) => ({ x, z, a: PI }), previous, metre = defaultMetre) {
  const campSpacing = spacing(metre)
  const scene = new Map(),
    people = w.people.filter((p) => !p.died)
  const reservations = w.nightRest && previous ? reserveMats(w, people, layout, previous) : null
  const ranks = new Map(),
    animals = new Map(w.animals.map((a) => [a.uid, a]))
  const groups = new Map()
  // Keep the same stance through consecutive bouts. A new arrival earlier
  // in the roster must not slide the other fishers along the shore.
  const anglers = new Map()
  if(previous)for(const p of people){
    const old=previous.get(p.id)
    if(!old?.fishing || p.action!=='fish')continue
    const uid=atWork(w,p)?p.work.uid:p.lastFishing?.at===w.time?p.lastFishing.uid:null
    if(uid==null || old.bankId!==uid)continue
    if(!anglers.has(uid))anglers.set(uid,new Map())
    anglers.get(uid).set(old.slot,p.id)
  }
  for (const p of people) {
    const c = w.tribes[p.tribe],
      rank = ranks.get(c) || 0
    ranks.set(c, rank + 1)
    const pos = {
      x: p.x,
      z: p.z,
      action: p.action,
      load: p.load,
      cargo: p.cargo,
      store: c.relocation ? null : storeSite(c, metre),
    }
    scene.set(p.id, pos)
    const huts = layout(c)
    if (sleeping(p)) {
      pos.asleep = true
      if (w.nightRest && p.restUntil > w.time) pos.restUntil = p.restUntil
      if (atHuntingBed(p) && c.outpost?.established) {
        // The open edge doubles as the entrance for both sleeping skins.
        const site = huntingPitch(c.outpost)
        pos.hut = site
        pos.x = site.x + metre * (p.expedition.bed.x - c.outpost.x)
        pos.z = site.z + metre * (p.expedition.bed.z - c.outpost.z)
        pos.a = PI
      } else if (atBed(p) && !c.relocation) {
        let mat = rank
        const held = reservations?.get(c)
        if (held) {
          const old = previous.get(p.id)?.mat
          if (held.get(old) === p.id) mat = old
          else if (held.has(mat)) {
            mat = 0
            while (held.has(mat)) mat++
          }
          held.set(mat, p.id)
        }
        if (pos.restUntil) pos.mat = mat
        if (mat >= c.size && held) {
          scene.occupiedMats ??= new Map()
          scene.occupiedMats.set(c, Math.max(scene.occupiedMats.get(c) ?? 0, mat + 1))
        }
        const hut = huts[Math.floor(mat / 3) % huts.length]
        // Even diagonally oriented mats must fit three resting footprints.
        const lane = ((mat % 3) - 1) * (pos.restUntil ? 0.72 : 0.605) * metre
        Object.assign(pos, {
          hut,
          x: hut.x + lane * cos(hut.a),
          z: hut.z - lane * sin(hut.a),
          a: hut.a,
        })
      }
      continue
    }
    if (!c.relocation && atBed(p) && ['eat', 'drink', 'fire', 'home'].includes(p.action)) {
      if (p.action === 'home' && !p.load) {
        const store = storeSite(c, metre)
        const lane = ((rank % 4) - 1.5) * 0.8 * metre
        Object.assign(pos, { x: store.x + lane, z: store.z - 1.09 * metre, a: 0, delivery: true })
      } else {
        const a = rank * 2.399
        Object.assign(pos, { x: c.x + 1.84 * campSpacing * sin(a), z: c.z + 1.84 * campSpacing * cos(a), a: a + PI })
      }
      continue
    }
    if (!c.relocation && p.load && p.action === 'home' && dist(c, p) < 5.9 * campSpacing) {
      // Queue along the outside edge of the rack before turning in to unload.
      const depot = pos.store,
        side = p.x < depot.x ? -1 : 1
      const slot = ((rank % 4) - 1.5) * 0.8 * metre
      if (p.z > depot.z - metre) pos.x = depot.x + side * 2.17 * metre
      else pos.x = depot.x + slot
      pos.z = depot.z + (p.z > depot.z - metre ? 0.35 : -1.55) * metre
      continue
    }
    if (p.action === 'infant') continue
    if (p.action === 'study' && w.magic) {
      const d = w.deposits.find(item => item.uid === p.mineral)
      if (d && dist(p, d) < 0.1) {
        const a = p.angle ?? 0
        Object.assign(pos, { x: d.x - 1.12 * metre * sin(a), z: d.z - 1.12 * metre * cos(a), a })
      }
      continue
    }
    const working = atWork(w, p)
    const landed = p.lastFishing?.at === w.time
    if ((working || landed) && p.action === 'fish') {
      const bank = w.fish.find(a => a.uid === (working ? p.work.uid : p.lastFishing.uid))
      if (bank) {
        if(!anglers.has(bank.uid))anglers.set(bank.uid,new Map())
        const slots=anglers.get(bank.uid), old=previous?.get(p.id)
        let slot=old?.bankId===bank.uid ? old.slot : 0
        while(slots.has(slot) && slots.get(slot)!==p.id)slot++
        const stance = riverbank(layoutFor(w.setup),metre).stance(bank,slot)
        if (stance) Object.assign(pos,stance,{fishing:true,bankId:bank.uid,slot})
        slots.set(slot,p.id)
      }
      continue
    }
    if (working && p.action==='hunt' && p.work.throwRange) {
      const prey=animals.get(p.work.uid)
      if(prey)pos.a=Math.atan2(prey.x-p.x,prey.z-p.z)
      continue
    }
    let item
    if (p.action === 'hunt' && p.hunting != null && (!w.metricWildlife || working)) item = animals.get(p.hunting)
    if (p.action === 'butcher' || (p.action === 'hunt' && p.hunting == null))
      item = w.carcasses.find((a) => (working ? a.uid === p.work.uid : dist(a, p) < 0.7))
    if (item && dist(item, p) < (item.type === 'animal' ? 2.45 : 1.75)) {
      if (!groups.has(item)) groups.set(item, [])
      groups.get(item).push(p)
    } else if (working && ['wood', 'forage'].includes(p.action)) {
      const a = p.action === 'wood' ? PI / 2 : p.angle
      Object.assign(pos, { x: p.x - 0.75 * metre * sin(a), z: p.z - 0.75 * metre * cos(a), a })
    }
  }
  for (const [item, group] of groups) {
    // Stand around a single real target. Keep the side of approach stable
    // while another member is finishing work on that same animal.
    const alive = item.type === 'animal'
    const used = []
    for (const p of group) {
      const radius = metre * Math.max(group.length * 0.165, alive || p.action === 'hunt' ? 1.98 : 1.17)
      let a = 1.48 + (((p.id * 3) % 7) - 3) * 0.84
      for (let j = 0; j < 20 && used.some((b) => Math.cos(a - b) > 0.87); j++) a += 0.57
      used.push(a)
      Object.assign(scene.get(p.id), {
        x: item.x - radius * sin(a),
        z: item.z - radius * cos(a),
        a,
        item,
      })
    }
  }
  for (const p of people)
    if (p.action === 'infant') {
      const carer = scene.get(p.parents[0])
      if (carer?.asleep)
        Object.assign(scene.get(p.id), carer, {
          x: carer.x + 0.2 * metre * cos(carer.a || 0),
          infant: true,
        })
    }
  pursuits(w, scene, animals, layout, metre)
  return scene
}

export const ease = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t))
export const onMat = (body, metre = defaultMetre) => body.door && (dist(body, body.bed) <= 0.24 * metre || body.matWait >= 0.25)
// Stay on foot if a detour delayed arrival. Ease down only once the
// resolved footprint is on the mat, even when the hour has changed.
export function settleAtBed(body, previous, frame, elapsed, metre = defaultMetre) {
  if (!frame.door) return
  if (!body.bed) {
    // A short rest can end before the walker ever gets to lie down.
    if (elapsed >= 0 && elapsed <= 1.01) frame.sleep = Math.min(frame.sleep, previous?.sleep ?? 1)
  } else if (!onMat(body, metre)) {
    frame.door = body.door
    frame.inside = !!body.door
    frame.duck = body.door ? ease((2.5 - dist(body, body.door) / metre) * 2) : 0
    frame.sleep = 0
    frame.walk = 1
  } else {
    frame.sleep = Math.min(frame.sleep, (previous.sleep ?? 0) + elapsed * 4)
    frame.duck = 1 - frame.sleep
  }
  body.sleep = frame.sleep
}
// Move through the opening, crouch and settle onto a mat. Reverse that
// path on departure. A person heading home has not gone to sleep yet.
export function between(a, b, t, metre = defaultMetre) {
  // The next decision can be sleep. Finish putting the parcel down before
  // starting the walk through the doorway, even on this direct transition.
  if (a.delivery && b.hut) return between({ ...a, delivery: false }, b, clamp((t - 0.56) / 0.44), metre)
  const entering = b.hut && !a.hut,
    leaving = a.hut && !b.hut
  let u = t,
    start = a,
    end = b
  let sleep = a.asleep ? 1 : 0
  if (entering || leaving) {
    const bed = entering ? b : a,
      h = bed.hut,
      q = entering ? t : 1 - t
    const door = { x: h.x - 1.84 * metre * sin(h.a), z: h.z - 1.84 * metre * cos(h.a) }
    start = q < 0.53 ? (entering ? a : b) : door
    end = q < 0.53 ? door : bed
    u = q < 0.53 ? q / 0.53 : ease((q - 0.53) / 0.29)
    sleep = ease((q - 0.74) / 0.26)
  } else if (a.asleep !== b.asleep) sleep = a.asleep ? 1 - ease(t * 4) : ease(t * 4 - 3)
  if (!entering && !leaving && b.delivery && !a.delivery) u = Math.min(1, t / 0.77)
  if (!entering && !leaving && a.delivery && !b.delivery) u = clamp((t - 0.56) / 0.44)
  let x = start.x + (end.x - start.x) * u,
    z = start.z + (end.z - start.z) * u
  if (!a.hut && !b.hut && a.store) {
    const store = a.store
    if (Math.abs(x - store.x) < 2.06 * metre && Math.abs(z - store.z) < 1.02 * metre) {
      // Ease around the rack instead of cutting through the horizontal rail.
      const side = (a.x + b.x) * 0.5 < store.x ? -1 : 1
      const skirt = 1 - ease(Math.abs(z - store.z) / (1.02 * metre))
      x += side * Math.max(0, 2.06 * metre - side * (x - store.x)) * skirt
    }
  }
  const walk = Math.min(1, dist(start, end) / metre) * (1 - sleep) * (u >= 1 || u <= 0 ? 0 : 1)
  const angle = Math.atan2(end.x - start.x, end.z - start.z) + (leaving ? PI : 0)
  const turn = (from, to, p) => from + Math.atan2(sin(to - from), cos(to - from)) * p
  let facing = a.a ?? angle
  if (walk > 0.01) facing = turn(facing, angle, ease(t * 6))
  if (b.a != null) facing = turn(facing, b.a, ease(t * 4 - 2))
  if (entering && t > 0.49) facing = b.a
  if (a.item?.type === 'animal' && b.item?.source === a.item.uid) facing = a.a
  if (a.delivery && t < 0.56) facing = 0
  if (b.delivery && t > 0.75) facing = 0
  if (leaving && t < 0.28) facing = a.a
  const duck = entering || leaving ? ease(((entering ? t : 1 - t) - 0.32) * 5) * (1 - sleep) : 0
  return {
    x,
    z,
    walk,
    facing,
    sleep,
    duck,
    inside: (entering && t > 0.42) || (leaving && t < 0.58) || !!(a.hut && b.hut),
  }
}
