import { clamp, dist } from './island.js'
import { specialistUses, uses } from './magic.js'
import { yearHours } from './species.js'

export const society = () => ({
  stats: { schools: 0, successions: 0, familySuccessions: 0, mediated: 0, choices: 0, disputes: 0, fights: 0 },
  schools: [], history: [],
})

// A school requires a living specialist and at least two local pupils who
// can actually reproduce that method. Rebuild membership at each census.
export function council(w, living, log) {
  const culture = w.magic.society
  const byTeacher = new Map()
  for (const p of living) {
    if (p.died || !p.crystalMentors) continue
    for (const [effect, id] of Object.entries(p.crystalMentors)) {
      const teacher = w.people[id], k = +effect
      if (!teacher || teacher.died || teacher.tribe !== p.tribe ||
          uses(teacher, k) < specialistUses || !uses(p, k) || p.bonds[id] < 0) continue
      const key = 3 * id + k
      if (!byTeacher.has(key)) byTeacher.set(key, { id, k, camp: p.tribe, pupils: [] })
      byTeacher.get(key).pupils.push(p.id)
    }
  }
  culture.schools = [...byTeacher.values()].filter(s => s.pupils.length >= 2)
  const candidates = new Map()
  for (const s of culture.schools) {
    const teacher = w.people[s.id]
    if (w.time - teacher.born < 18 * yearHours(w)) continue
    const peers = candidates.get(s.id) ?? new Set()
    for (const id of s.pupils) peers.add(id)
    candidates.set(s.id, peers)
  }
  for (const c of w.tribes) {
    if (c.closed != null) {
      delete c.speaker
      continue
    }
    const local = culture.schools.filter(s => s.camp === c.id)
    for (const s of local) {
      const mentor = w.people[s.id]
      if (mentor.schools?.includes(s.k)) continue
      ;(mentor.schools ??= []).push(s.k)
      culture.stats.schools++
      log(w, mentor, mentor.name + ' · Founded a crystal school', 'school')
    }
    // A tie leaves the incumbent in place. A child must earn support too.
    let next = local.find(s => s.id === c.speaker && candidates.has(s.id))?.id
    for (const s of local)
      if ((candidates.get(s.id)?.size ?? 0) > (candidates.get(next)?.size ?? 0)) next = s.id
    if (next === c.speaker) continue
    if (next == null) {
      delete c.speaker
      continue
    }
    const person = w.people[next], previous = c.lastSpeaker
    c.speaker = next
    if (previous === next) continue
    c.lastSpeaker = next
    const inherited = person.parents.includes(previous)
    if (previous != null) {
      culture.stats.successions++
      if (inherited) culture.stats.familySuccessions++
    }
    culture.history.unshift({ at: w.time, camp: c.id, id: next, previous: previous ?? null, inherited })
    if (culture.history.length > 64) culture.history.pop()
    log(w, person, person.name + (inherited ? ' · Succeeded a parent' : ' · Became a mediator'), 'council')
  }
}

// The partner's ability must have been observed in a demonstration or a
// recent pulse. Nobody can inspect an unexpressed genotype.
export function observedPartner(w, p, eligible, nearest) {
  if (!nearest || !p.methods?.length || !w.magic?.society) return nearest
  let chosen = nearest, best = Infinity
  for (const q of eligible) {
    const gap = dist(p, q)
    if (gap >= 6) continue
    const known = p.methods.some(k => p.crystalMentors?.[k] === q.id ||
      (uses(q, k) > 0 && [q.ember, q.lit, q.warm][k] > w.time))
    const score = gap / (known ? 1 + 0.5 * p.genes.curious : 1)
    if (score < best) {
      chosen = q
      best = score
    }
  }
  if (chosen !== nearest) w.magic.society.stats.choices++
  return chosen
}

export function mediation(w, p, q) {
  if (!w.magic?.society || p.tribe !== q.tribe) return 0
  const m = w.people[w.tribes[p.tribe].speaker]
  if (!m || m.died || m === p || m === q || m.tribe !== p.tribe ||
      dist(p, m) > 6 || dist(q, m) > 6) return 0
  const trust = Math.min(p.bonds[m.id] || 0, q.bonds[m.id] || 0)
  return 0.25 * clamp(trust / 50)
}

// Two adults at the same deposit with only one available discharge.
export function competing(w, p, q) {
  if (!w.magic?.society || p.action !== 'study' || q.action !== 'study' || p.mineral !== q.mineral)
    return false
  return w.deposits.some(d => d.uid === p.mineral && d.available && d.charge >= 360 &&
    (d.available === 1 || d.charge < 720) && dist(p, d) < 3 && dist(q, d) < 3)
}

// A lesson alone never extends a dynasty. Parent IDs can appear after a
// child in family presets, so walk the pedigree instead of relying on order.
export function masterLine(w, person, k) {
  const memo = new Map()
  function visit(p) {
    if (!p || uses(p, k) < specialistUses) return []
    if (memo.has(p.id)) return memo.get(p.id)
    memo.set(p.id, [])
    let prior = []
    for (const id of p.parents) {
      const line = visit(w.people[id])
      if (line.length > prior.length) prior = line
    }
    const result = [...prior, p]
    memo.set(p.id, result)
    return result
  }
  return visit(person)
}
