import { transmit } from './adaptation.js'
import { project, prototype, equip, bill, supply } from './craft.js'
import { rand, dist } from './island.js'
import { remember } from './mind.js'
import { DAY, yearHours } from './species.js'

// Possible techniques and their physical effects are authored hypotheses.
// A culture is the set of living practitioners, never an island-wide unlock.
export const techniques = {
  cord: {
    name: 'Twisted bark cord',
    task: 'wood',
    practice: 3,
    needs: [],
    effect: 'Bind one more branch per trip.',
  },
  ash: {
    name: 'Banked embers',
    task: 'fire',
    practice: 6,
    needs: [],
    effect: 'Keep a hearth burning three hours longer per log.',
  },
  sling: {
    name: 'Carrying sling',
    task: 'forage',
    practice: 10,
    needs: ['cord'],
    effect: 'Bring back up to two extra plant portions per trip.',
  },
  tine: {
    name: 'Fire-shaped digging stick',
    task: 'forage',
    practice: 12,
    needs: ['ash'],
    effect: 'Spend one less energy per hour of gathering.',
  },
  barb: {
    name: 'Bound spear point',
    task: 'hunt',
    practice: 2,
    needs: ['cord'],
    effect: 'Improve the hunting party’s chance of a hit.',
  },
  line: {
    name: 'Baited line',
    task: 'fish',
    practice: 3,
    needs: ['cord'],
    effect: 'Improve catch chances while fishing.',
  },
  rack: {
    name: 'Raised drying rack',
    task: 'forage',
    practice: 20,
    needs: ['sling', 'ash'],
    effect: 'Spend one wood when enough food is stored to reduce daily spoilage.',
  },
  carrier: {
    name: 'Frame pack',
    task: 'wood',
    practice: 8,
    needs: ['sling', 'tine'],
    effect: 'Reduce fatigue when carrying a load.',
  },
}
export const catalog = w => w.innovation?.designs ?? techniques
const keys = Object.keys(techniques)
export const workshop = (seed) => ({
  seed: seed ^ 0x7d3bcd,
  attempts: 0,
  failures: 0,
  discoveries: 0,
  lessons: 0,
  uses: 0,
  history: [],
  first: {},
  stats: {},
  crossings: 0,
})
export function practice(w, p, task) {
  // A recent experience can fade. Cumulative practice for inventions cannot.
  if (w.living) p.recentPractice = { task, at:w.time }
  if (!w.innovation) return
  const work = (p.practice ??= {})
  work[task] = (work[task] ?? 0) + 1
}
function eligible(p, id) {
  const r = techniques[id]
  return !p.know?.[id] && r.needs.every((k) => p.know?.[k])
}
function conditions(w, p, c) {
  return (
    p.practice &&
    p.energy >= 40 &&
    p.hunger < 53 &&
    p.thirst < 52 &&
    !p.ill &&
    !p.load &&
    p.wound <= w.time &&
    c.wood >= 2 &&
    c.fire > 0 &&
    (!p.nextTrial || p.nextTrial <= w.time)
  )
}
// A few hours after a successful trip there may be time to try another
// approach. Competes with sleep, gathering, care and other utility goals.
export function propose(w, p, c, options) {
  if (!conditions(w, p, c) || (w.time + p.id) % 13 !== 0) return
  if (w.openCulture) {
    const idea = project(p,w,c)
    if (idea) options.push(['invent', 0.4 + 0.38 * p.genes.curious + 0.1 * p.genes.learn,
      'Trying a new technique · ' + idea.name, {x:p.x, z:p.z, idea}])
    return
  }
  const ids = keys.filter(
    (id) => eligible(p, id) && p.practice[techniques[id].task] >= techniques[id].practice,
  )
  if (!ids.length) return
  const stream = w.innovation
  if (rand(stream) > 0.15 + 0.36 * p.genes.curious) return
  const id = ids[Math.floor(rand(stream) * ids.length)]
  options.push([
    'invent',
    0.48 + 0.38 * p.genes.curious + 0.1 * p.genes.learn,
    'Trying a new technique · ' + techniques[id].name,
    { x: p.x, z: p.z, idea: id },
  ])
}
function acquire(w, p, id, log, teacher) {
  const lab = w.innovation
  const event = { at: w.time, id: p.id, tribe: p.tribe, tech: id, teacher: teacher?.id ?? null }
  const stats = (lab.stats[id] ??= { discoveries: 0, lessons: 0, uses: 0 })
  const known = (p.know ??= {})
  known[id] = { at: w.time, teacher: event.teacher, uses: 0 }
  const field = teacher ? 'lessons' : 'discoveries'
  lab[field]++
  stats[field]++
  if (teacher && teacher.tribe !== p.tribe) lab.crossings++
  const first = !lab.first[id]
  if (first) lab.first[id] = event
  if (!teacher || !stats.firstLesson) {
    if (teacher) stats.firstLesson = event
    lab.history.unshift(event)
    if (lab.history.length > 60) lab.history.pop()
  }
  if (w.openCulture) equip(p, lab.designs[id])
  if(w.adaptiveCulture){
    const d=lab.designs[id]
    if (w.weekly?.craft?.rules || bill(d.steps).length) (p.wear??={})[d.task]=teacher ? 0 : 96
    else delete p.wear?.[d.task]
  }
  const text = (teacher ? 'Learned from ' + teacher.name : 'Invented') + ' · ' + catalog(w)[id].name
  remember(w, p, text, 0.52)
  if (first || stats.firstLesson === event)
    log(w, p, p.name + ' · ' + text, first ? 'invention-' + id : 'teaching-' + id)
}
export function tryIdea(w, p, c, id, log) {
  if (w.openCulture) {
    if (!conditions(w,p,c) || dist(p,c) >= 5) return
    const idea = project(p,w,c)
    if (!idea || idea.id !== id?.id) return
    const lab = w.innovation
    if(w.adaptiveCulture && !supply(w,c,bill(idea.steps)))return
    lab.attempts++
    c.wood--
    p.energy -= 7
    p.nextTrial = w.time + DAY * 3
    if (prototype(w,p,idea)) acquire(w,p,idea.id,log)
    else {
      lab.failures++
      remember(w,p,'A trial failed · ' + idea.name,-0.08)
    }
    return
  }
  const r = techniques[id]
  if (
    !r ||
    !conditions(w, p, c) ||
    !eligible(p, id) ||
    !(p.practice[r.task] >= r.practice) ||
    dist(p, c) >= 5
  )
    return
  const lab = w.innovation
  lab.attempts++
  c.wood--
  p.energy -= 7
  p.nextTrial = w.time + DAY * 3
  const ability =
    0.04 +
    0.14 * p.genes.learn +
    0.13 * p.genes.dexterity +
    0.036 * Math.min(3, p.practice[r.task] / r.practice)
  if (rand(lab) < ability / (9 + 36 * r.needs.length)) {
    acquire(w, p, id, log)
  } else {
    lab.failures++
    remember(w, p, 'A trial failed · ' + r.name, -0.08)
  }
}
export function performanceOf(w, p, task) {
  const design = p.tools?.[task]
  if (!design) return 0
  if(w.adaptiveCulture && p.wear?.[task]!=null) {
    if(!p.wear[task]){
      w.adaptiveCulture.shortages++
      return 0
    }
    p.wear[task]--
    w.adaptiveCulture.compoundUses++
  }
  if(!use(w,p,design.id))return 0
  return design.merit
}
export function use(w, p, id) {
  const k = p.know?.[id]
  if (!w.innovation || !k) return false
  if(w.adaptiveCulture)k.last=w.time
  k.uses++
  const stats = w.innovation.stats[id]
  if (!stats.uses) stats.firstUse = { at: w.time, id: p.id, tribe: p.tribe, tech: id }
  stats.uses++
  w.innovation.uses++
  p.demonstration = { id, at: w.time }
  return true
}
// Contact is already checked by the social routine. Copy a recent demonstration,
// or practice together at a hearth. A learner must know the prerequisite steps.
export function teach(w, p, other, log) {
  if (w.openCulture) {
    const demo = other.demonstration
    if (!demo || p.know?.[demo.id] || w.time - demo.at >= DAY || w.time - p.born < 6 * yearHours(w)) return
    const design = w.innovation.designs[demo.id]
    if (p.tools?.[design.task]?.merit >= design.merit) return
    const observed = p.observed ??= {}
    const sample = observed[demo.id] ??= {count:0}
    if (sample.at === demo.at && sample.teacher === other.id) return
    if(w.weekly?.craft?.rules && w.time-sample.at>yearHours(w))sample.count=0
    sample.at = demo.at
    sample.teacher = other.id
    if (w.adaptiveCulture ? transmit(w,p,other,design,sample) : ++sample.count >= 1 + design.steps.length) {
      acquire(w,p,demo.id,log,other)
      delete observed[demo.id]
    }
    return
  }
  if (!other.know || w.time - p.born < 6 * yearHours(w) || rand(w.innovation) > 0.025) return
  const aroundFire = dist(p, w.tribes[p.tribe]) < 5 && w.tribes[p.tribe].fire > 0
  const keys = Object.keys(other.know).filter(
    (id) =>
      eligible(p, id) &&
      other.know[id].uses &&
      (aroundFire || (other.demonstration?.id === id && w.time - other.demonstration.at < DAY)),
  )
  if (keys.length) acquire(w, p, keys[Math.floor(rand(w.innovation) * keys.length)], log, other)
}
export function refit(w,c,p,only) {
  if (!p.wear || c.wood<2 || p.energy<35 || dist(p,c)>5)return
  for(const [task,left] of Object.entries(p.wear)) {
    if((only && task!==only) || left || !supply(w,c,bill(p.tools[task].steps)))continue
    c.wood--
    p.energy-=3
    p.wear[task]=96
    w.adaptiveCulture.repairs++
    break
  }
}
export function protectFood(w, c, alive, spoil) {
  if (!w.innovation || spoil < 2 || c.wood < 2 || c.fire <= 0) return spoil
  const keeper = alive.find((p) => p.tribe === c.id && p.know?.rack && p.energy >= 10 && dist(p, c) < 5)
  if (!keeper) return spoil
  c.wood--
  keeper.energy -= 3
  use(w, keeper, 'rack')
  return Math.ceil(spoil * 0.65)
}
