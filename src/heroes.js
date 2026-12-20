import { spoil, totalKcal, dayFood } from './nutrition.js'
import { age } from './world.js'
import { dist } from './island.js'

export const fates = {
  rescue: { name: 'First aid', cost: 3 },
  spear: { name: 'Spear lesson', cost: 2 },
  gather: { name: 'Gathering lesson', cost: 2 },
  ashfall: { name: 'Volcanic ashfall', cost: 4 },
}
export const price = (id) => (Object.hasOwn(fates, id) ? fates[id].cost : 1)
export const danger = (w, p) =>
  !p.died && (p.hp < 50 || p.wound > w.time || p.ill > 0 || p.hunger > 95 || p.thirst > 95)
export function personalName(text) {
  const clean = String(text).normalize('NFC').trim().replace(/\s+/gu, ' ')
  // Plain text, with the same constraints everywhere a name is rendered.
  if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ’-]{0,23}$/u.test(clean)) return ''
  return clean
}
export function editHero(t, id, star, name) {
  const p = t.current.people[id]
  if (!p || t.reviewing || t.pending || (name !== undefined && !personalName(name))) return false
  attachHistory(t)
  const log = (t.origin.heroes ??= {})
  const edits = (log[t.current.time] ??= {})
  const edit = { star: !!star }
  if (name !== undefined) edit.name = personalName(name)
  else if (edits[id]?.name) edit.name = edits[id].name
  // Preserve the last activation even if the player toggles twice in one hour.
  if (star) edit.since = p.star ? (p.starSince ?? t.current.time) : t.current.time
  edits[id] = edit
  identify(t.current, id, edit)
  return true
}
function identify(w, id, edit) {
  const p = w.people[id]
  if (!p) return
  if (edit.name && personalName(edit.name)) {
    p.birthName ??= p.name
    p.name = personalName(edit.name)
  }
  if (edit.star) p.starSince = edit.since ?? (p.star ? p.starSince : w.time)
  p.star = edit.star
}
export function teacher(w, p, skill) {
  if (age(w, p) < 6 || p.lessons?.[skill] || p.died) return
  return w.people
    .filter(
      (q) =>
        q.tribe === p.tribe &&
        !q.died &&
        q.id !== p.id &&
        age(w, q) >= 16 &&
        q.skills[skill] > p.skills[skill] + 0.01,
    )
    .sort((a, b) => b.skills[skill] - a.skills[skill])[0]
}
export function proposal(w, id, target) {
  if (!Object.hasOwn(fates, id) || !Number.isInteger(target)) return null
  const decision = { id, target }
  if (id === 'ashfall') {
    const c = w.tribes[target]
    return c?.size && !c.ashAt ? decision : null
  }
  const p = w.people[target]
  if (!p || p.died) return null
  if (id === 'rescue') return !p.rescued && danger(w, p) ? decision : null
  const mentor = teacher(w, p, id)
  return mentor ? { ...decision, mentor: mentor.id } : null
}
function remember(p, w, title) {
  const journal = (p.journal ??= [])
  if (journal.some((e) => e.at === w.time && e.title === title)) return
  if (title === 'Caught a brown trout' || title === 'Successful hunt') {
    for (let i = journal.length - 1; i >= 0; i--) if (journal[i].title === title) journal.splice(i, 1)
  }
  journal.unshift({ at: w.time, title })
  if (journal.length > 12) journal.pop()
}
function applyFate(w, choice) {
  if (w.fateAt === w.time) return
  const { id, target, mentor } = choice
  const p = w.people[target]
  if (id === 'ashfall') {
    const c = w.tribes[target]
    c.ashAt = w.time
    if (c.diet) {
      c.ashLost = Math.ceil(totalKcal(c.diet.stock) / 2)
      spoil(c, c.ashLost / dayFood)
      c.ledger.spoiled += c.ashLost / dayFood
    } else {
      c.ashLost = Math.ceil(c.food * 0.5)
      c.food -= c.ashLost
      c.ledger.spoiled += c.ashLost
    }
    c.fire = 0
    for (const g of w.groves) if (dist(g, c) <= 9) g.take(Math.ceil(g.available / 2))
  } else {
    if (id === 'rescue') {
      p.hp = Math.max(65, p.hp)
      p.wound = w.time
      p.ill = 0
      p.energy = Math.max(p.energy, 45)
      p.hunger = Math.min(p.hunger, 65)
      p.thirst = Math.min(p.thirst, 65)
      p.fatal = null
      p.rescued = w.time
    } else {
      p.skills[id] = Math.min(p.skills[id] + 0.15, w.people[mentor].skills[id])
      ;(p.lessons ??= {})[id] = { at: w.time, mentor }
    }
    remember(p, w, fates[id].name)
  }
  w.fateAt = w.time
}
export function injuryReason(p) {
  const injury = p.memory?.find((e) =>
    /^(Clash with |Burned by a mineral$|Slip at the waterline$|Slip while fishing$|Fall while collecting wood$|Cut during butchery$|Fall while gathering$)| (strike|attack)$/.test(
      e.text,
    ),
  )
  return injury?.text ?? 'Injured'
}
function diary(w, p) {
  if (!p.star || p.starSince === w.time || (p.died && p.died !== w.time)) return
  if (p.died) return remember(p, w, 'Died')
  if (p.memory?.some((e) => e.at === w.time && e.text.startsWith('New child · ')))
    remember(p, w, 'Became a parent')
  if (p.memory?.some((e) => e.at === w.time && e.text.startsWith('Successful hunt')))
    remember(p, w, 'Successful hunt')
  if (p.memory?.some((e) => e.at === w.time && e.text === 'Caught a brown trout'))
    remember(p, w, 'Caught a brown trout')
  const hit = w.events.find((e) => e.id === p.id && e.at === w.time && e.type === 'injury')
  if (hit) {
    p.lastInjury = { until: p.wound, cause: injuryReason(p) }
    remember(p, w, 'Injured')
  }
  if (w.events.some((e) => e.id === p.id && e.at === w.time && e.type === 'sick'))
    remember(p, w, 'Fever')
  if (w.innovation?.history.some((e) => e.id === p.id && e.at === w.time))
    remember(p, w, 'New technique')
}

// Only player worlds opt into this layer. Keep headless research, hosted
// background worlds and the scored race on the original timeline rules.
const connected = new WeakSet()
export function attachHistory(t) {
  if (connected.has(t)) return t
  connected.add(t)
  const base = t.applyEdits.bind(t)
  const snapshot = t.snapshot.bind(t)
  t.snapshot = (manual = false) => {
    const data = snapshot(manual)
    if (manual && t.reviewing && t.origin.heroes)
      data.replay.heroes = Object.fromEntries(
        Object.entries(t.origin.heroes).filter(([at]) => Number(at) <= data.time),
      )
    return data
  }
  t.applyEdits = (w) => {
    const prev = w.conditions
    base(w)
    if (t.origin.heroes) for (const p of w.people) if (p.star) diary(w, p)
    const edits = t.origin.heroes?.[w.time]
    if (edits) for (const [id, edit] of Object.entries(edits)) identify(w, id, edit)
    const choice = t.origin.choices?.[w.time]
    if (choice && Object.hasOwn(fates, choice.id)) {
      // Targeted actions do not replace the year's weather modifier.
      if (prev) w.conditions = prev
      else delete w.conditions
      applyFate(w, choice)
    }
  }
  return t
}
