import { wolfEncounter } from './fieldNotes.js'
import { followJob, prepareJob, followResult } from './storyline.js'
import { atBed, atWork, sleeping } from './staging.js'
import { clearPath, dist } from './island.js'

// Scores are editorial priorities only. Evidence (work, ownership of a load,
// the wolf's current quarry) comes from an already observed simulation hour.
function scenes(w) {
  const options = []
  const animals = new Map(w.animals.filter(a => !a.dead).map(a => [a.uid, a]))
  const cells = w.natureDynamics?.fire?.cells
  if (cells?.length) options.push({kind:'fire', subject:cells[0], id:'fire', score:200})
  for (const p of w.people) {
    if (p.died) continue
    const camp = w.tribes[p.tribe]
    const base = { subject:p, id:p.id, camp }
    const work = atWork(w,p)
    // Only the first lesson of each technique is guaranteed to be in the
    // public history. The learner's own knowledge also records later lessons.
    const lesson = p.know && Object.keys(p.know).find(k =>
      p.know[k].at === w.time && p.know[k].teacher != null)
    const teacher = lesson && w.people[p.know[lesson].teacher]
    if (teacher && !teacher.died && dist(teacher,p) < 8) {
      options.push({...base, kind:'teach', partner:teacher, tech:lesson, score:134})
    } else if (p.load) {
      const score = p.cargo === 'meat' ? 77 : p.cargo === 'fish' ? 71 : 58
      options.push({...base, kind:'carry', cargo:p.cargo, load:p.load, score})
    } else if (p.action === 'hunt' && animals.has(p.hunting)) {
      const prey = animals.get(p.hunting)
      if (dist(p,prey) < 16 && clearPath(p,prey))
        options.push({...base, kind:'hunt', partner:prey, score:work ? 117 : 83})
      else options.push({...base, kind:'person', score:22})
    } else if (work && p.action === 'butcher') {
      const carcass = w.carcasses.find(c => c.uid === p.work.uid)
      options.push(carcass ? {...base, kind:'cut', partner:carcass, score:85}
        : {...base, kind:'person', score:16})
    } else if (work && p.action === 'fish') {
      options.push({...base, kind:'fish', score:91})
    } else if (sleeping(p) && atBed(p)) {
      options.push({...base, kind:'shelter', score:52})
    } else if (work || ['invent','fire','care','study'].includes(p.action)) {
      options.push({...base, kind:'work', score:p.action === 'invent' ? 110 : 73})
    } else {
      options.push({...base, kind:'person', score:p.action === 'flee' ? 93 : 16})
    }
  }
  for (const a of animals.values()) {
    const target = a.kind === 7 && a.pursuit && w.people[a.pursuit.id]
    const prey = target && !target.died && w.time <= a.pursuit.until && dist(target,a)<17
      ? target : wolfEncounter(w,a)
    const id = 'wild:' + a.uid
    options.push(prey
      ? {id, kind:'wolf', subject:a, partner:prey, score:120}
      : {id, kind:'wild', subject:a, score:a.flee > w.time ? 78 : a.migrating ? 54 : 31})
  }
  for (const c of w.tribes) {
    if (c.size || !options.length)
      options.push({id:'camp:'+c.id, kind:'camp', subject:c, camp:c, score:c.size ? 38 : 0})
  }
  return options
}

function topic(s) {
  if (s.kind === 'work') return s.subject.action
  if (s.kind === 'carry') return 'carry:' + s.cargo
  return s.kind
}

// Remember both faces at handoff. A different butcher of the very same
// carcass, or a pack mate chasing the same animal, is still the same story.
function choose(options, current, recent, preferred) {
  let best, highest = -Infinity
  for (const s of options) {
    const theme = topic(s)
    let score = s.score
    // A named subject from a profile takes precedence even during a fire.
    if (s.id === preferred) {
      if (pinnable(s)) return s
      score += 155
    }
    if (s.kind === 'wild' && recent.some(r => r.species === s.subject.kind)) score -= 21
    if (current) {
      if (current.ids.has(s.id)) score -= 500
      if (current.themes.has(theme)) score -= 110
      if (s.camp && current.camp === s.camp.id) score -= 24
      if (s.partner?.uid != null && current.targets.has(s.partner.uid)) score -= 220
    }
    for (let i=0; i<recent.length; i++) {
      const r = recent[i]
      if (r.ids.has(s.id)) score -= 86
      if (r.themes.has(theme)) score -= 66 - 18*i
      if (s.camp && r.camp === s.camp.id) score -= 9
      if (s.partner?.uid != null && r.targets.has(s.partner.uid)) score -= 90
    }
    if (score > highest) {
      highest = score
      best = s
    }
  }
  return best
}

function pinnable(scene) {
  return Number.isInteger(scene?.id) || scene?.subject.type === 'animal'
}

function evidence(w,s) {
  if (!Number.isInteger(s.id) || !['hunt','cut','carry'].includes(s.kind)) return null
  return followJob(w,s.subject)
}

function nextStage(w,job,options) {
  const next = followResult(w,job)
  if (!next) return
  const scene = options.find(s => s.id === next.actor)
  if (!scene) return
  const {subject,camp,id} = scene
  const partner = next.stage === 'hunt' ? scene.partner :
    next.stage === 'cut' ? w.carcasses.find(c => c.uid === next.carcass) : undefined
  if (next.stage === 'hunt' && scene.kind !== 'hunt') return
  if (next.stage === 'cut' && !partner) return
  return {
    job:next,
    shot:{id, subject, camp, partner, kind:next.stage, cargo:next.cargo, load:next.load},
  }
}

// Call after each tick, including intermediate hours when rendering falls
// behind. Time spent watching determines pacing. A pause can pass dt=0.
// The only mutable objects here belong to this director, never to the world.
export function filmStories() {
  let world, hour, options, arc, shot, job, serial = 0, skip = false
  let target = null, lost = false
  const recent = []
  const newKey = () => 'story:' + (++serial)
  function reset() {
    world = hour = options = arc = shot = job = target = null
    recent.length = 0
    skip = lost = false
  }
  function pin(on) {
    if (!!on === !!target) return !!target
    if (on && !pinnable(shot)) return false
    if (on) {
      const { born, sex, kind } = shot.subject
      target = {id:shot.id, born, sex, kind, plan:0}
      arc.elapsed = 0
      if (arc.hunter !== shot.id) arc.hunter = null
    } else target = null
    // Keep the current composition on both transitions. A subsequent
    // camera change, not the button press, gets a fresh key.
    arc.duration = 11
    skip = false
    show(world,shot)
    return !!target
  }
  function show(w,s) {
    arc.ids.add(s.id)
    arc.themes.add(topic(s))
    if (s.partner?.uid != null) arc.targets.add(s.partner.uid)
    arc.camp = s.camp?.id
    if (s.kind === 'hunt') arc.hunter = s.id
    if (s.kind === 'wild') arc.species = s.subject.kind
    if (job?.stage === 'cut') {
      // The annual model varies work duration. Remember everyone working
      // this exact site and require an actual meat load on the next tick.
      if (w.fieldwork?.logistics) {
        job.cutters = w.people.filter(p => !p.died && p.action === 'butcher' &&
          atWork(w,p) && p.work.uid === job.carcass).map(p=>p.id)
      } else prepareJob(w,job)
    }
    shot = {...s, key:arc.key, elapsed:arc.elapsed, pinned:!!target, plan:target?.plan ?? 0,
      hunter:arc.hunter != null ? w.people[arc.hunter] : undefined}
    return shot
  }
  function update(w,dt=0,preferred=null) {
    lost = false
    // Both replay engines replace the world object on reaching the live
    // frontier. Only a contiguous tick of the same world can retain a pin.
    const rejoin = target && w.time === hour+1 && w.origin === world.origin &&
      w.initialSize === world.initialSize
    if (world && ((w !== world && !rejoin) || w.time < hour || w.time > hour+1)) reset()
    const changed = w.time !== hour || w !== world
    if (changed) {
      options = scenes(w)
      world = w
      hour = w.time
    }
    if (!options.length) {
      const wasPinned = !!target
      reset()
      lost = wasPinned
      return null
    }
    const same = changed && shot && options.find(s => s.id === shot.id)
    if (target && changed) {
      const actor = same?.subject
      if (!actor || actor.born !== target.born || actor.sex !== target.sex || actor.kind !== target.kind) {
        target = null
        lost = skip = true
      }
    }
    if (arc && (!skip || target)) {
      arc.elapsed += Math.max(0,dt)
      if (target && (skip || arc.elapsed >= 10)) {
        skip = false
        arc.key = newKey()
        arc.elapsed = 0
        target.plan++
        if (!changed) return show(w,shot)
      }
      if (!changed && arc.elapsed < arc.duration) {
        shot.elapsed = arc.elapsed
        return shot
      }
      if (changed && job) {
        const stage = nextStage(w,job,options)
        // A handoff is a cue to follow the carrier only in automatic mode.
        if (stage && (!target || stage.shot.id === target.id) && arc.elapsed < 36) {
          job = stage.job
          arc.duration = Math.min(36,Math.max(arc.duration,arc.elapsed+5))
          return show(w,stage.shot)
        }
      }
      if (job) arc.hunter = null
      // After a miss give the camera a beat to settle on the hunter. Keep
      // the person on screen, but do not claim a catch or stay on old prey.
      const stillChasing = shot.kind === 'wolf' && same?.partner === shot.partner
      const hold = shot.kind !== 'done' && (arc.elapsed < 5 ||
        (arc.elapsed < arc.duration && !job &&
          (stillChasing || !['wolf','teach'].includes(shot.kind))))
      if (same && (target || hold)) {
        if (same.kind === 'fire' && w.natureDynamics.fire.cells.includes(shot.subject))
          same.subject = shot.subject
        job = evidence(w,same)
        return show(w,same)
      }
    }
    const candidate = choose(options,arc,recent,arc ? null : preferred)
    skip = false
    if (arc) {
      recent.unshift(arc)
      if (recent.length > 3) recent.pop()
    }
    arc = {key:newKey(), elapsed:0, duration:11, ids:new Set(), themes:new Set(), targets:new Set()}
    job = evidence(w,candidate)
    return show(w,candidate)
  }
  return {
    update, reset, pin, next() { skip = true },
    get canPin() { return pinnable(shot) },
    get pinned() { return !!target },
    get lost() { return lost },
  }
}
