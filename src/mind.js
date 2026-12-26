import { exchangeSignal, syllableBank as syllables } from './signals.js'
import { attention } from './entities.js'
import { deliberate } from './living.js'
import { clamp, rand } from './island.js'
// Portable subset of Prometheus core/affect/mood_state.py. One simulation hour per tick.
export function mood(p) {
  const m = p.mood
  m.valence = clamp(m.valence * 0.95 + (p.hp < 60 ? -0.03 : 0), -1, 1)
  for (const [key, base] of [
    ['arousal', 0.5],
    ['focus', 0.5],
    ['cognitive_noise', 0.3],
    ['confidence', 0.7],
  ])
    m[key] = clamp(base + (m[key] - base) * 0.9)
  m.arousal = clamp(m.arousal + (p.hunger > 75 ? 0.08 : 0))
  m.focus = clamp(m.focus - (p.energy < 30 ? 0.04 : 0))
}
export function remember(w, p, text, v = 0) {
  p.memory.unshift({ at: w.time, text })
  p.memory.length = Math.min(8, p.memory.length)
  p.mood.valence = clamp(p.mood.valence + v, -1, 1)
  p.mood.confidence = clamp(p.mood.confidence + v * 0.45)
}
// IntentionEngine's focus selection on bounded actions. Keep a little inertia.
export function decide(w, p, options) {
  const m = p.mood
  const choices = w.audit || w.living ? [] : null
  let best = -Infinity,
    chosen
  for (const option of options) {
    let [goal, score] = option
    if (goal === 'hunt' || goal === 'invent') score *= 0.45 + 0.5 * m.confidence + 0.4 * m.focus
    if (goal === 'eat' || goal === 'drink') score *= 0.85 + 0.3 * m.arousal
    if (goal === p.action) score += p.body ? 0.08 + 0.16 * p.genes.persistence : 0.16
    score += rand(w) * (0.13 + 0.28 * m.cognitive_noise)
    if(w.agency)score+=attention(p,goal)
    if (choices) choices.push({ goal, score, reason: option[2], option })
    if (score > best) {
      best = score
      chosen = option
    }
  }
  choices?.sort((a,b)=>b.score-a.score)
  if (w.living) {
    const result=deliberate(w,p,choices)
    if (result) chosen=result.chosen.option
  }
  if (w.audit)
    p.decision = {
      at: w.time,
      ...(w.living ? {selected:choices.findIndex(x=>x.option===chosen)} : {}),
      target: chosen[3] ? { x: chosen[3].x, z: chosen[3].z } : null,
      options: choices.slice(0,w.living ? Math.max(3,choices.findIndex(x=>x.option===chosen)+1) : 3).map(({goal,score,reason})=>({goal,score,reason})),
    }
  p.action = chosen[0]
  p.reason = chosen[2]
  return chosen[3]
}
const sound = (w) => syllables[Math.floor(rand(w) * syllables.length)]
// A renderer can listen to its own world. Forecast clones, batch jobs and
// checkpoints never inherit this channel or duplicate a spoken signal.
const channels = new WeakMap()
export function listenToSignals(w) {
  if (!channels.has(w)) channels.set(w, new WeakMap())
  return channels.get(w)
}
export function speak(w, p, peer, context, log) {
  // No globally assigned signal, dictionary or automatic sharing.
  const signal = w.openCulture && exchangeSignal(w, p, peer)
  if (w.openCulture && !signal) return
  if (signal) context = signal.key
  let word = p.words[context]
  if (!word || signal?.coined) {
    if (!signal) {
      if (rand(w) > 0.11 * p.genes.learn) return
      const form = sound(w) + (rand(w) < 0.6 ? sound(w) : '')
      word = p.words[context] = { form, count: 1 }
    }
    const { form } = word
    if (w.innovation && !w.innovation.signal && !w.firstSound.some(Boolean))
      w.innovation.signal = { at: w.time, id: p.id, tribe: p.tribe, context, form }
    if (!w.firstSound[p.tribe]) {
      log(w, p, 'First signal “' + form + '” at camp · ' + context, 'voice')
      w.firstSound[p.tribe] = true
    }
    remember(w, p, 'New sound “' + form + '” · ' + context)
  }
  channels.get(w)?.set(p, { at: w.time, form: word.form })
  const heard = peer.words[context]
  if (signal ? signal.understood : heard?.form === word.form) {
    heard.count++
    word.count++
    const before = peer.bonds[p.id] || 0
    peer.bonds[p.id] = Math.min(100, before + 2)
    const lab = w.innovation
    if (
      lab?.shared &&
      !lab.recognition &&
      // Pick a daytime interaction to illustrate recognition in the viewer.
      w.time > lab.shared.at &&
      w.time % 24 >= 7 &&
      w.time % 24 < 21 &&
      p.action !== 'sleep' &&
      peer.action !== 'sleep' &&
      lab.shared.context === context &&
      lab.shared.form === word.form &&
      before < 100
    ) {
      lab.recognition = {
        at: w.time,
        id: p.id,
        tribe: p.tribe,
        listener: peer.id,
        context,
        form: word.form,
        before,
        after: peer.bonds[p.id],
      }
    }
    if ((signal ? context === 'forage' : context === 'prey') && p.patch) peer.patch = p.patch
    if (w.adaptiveCulture && context.endsWith(' + danger') && p.alarm &&
        (!peer.alarm || p.alarm.at>peer.alarm.at)) peer.alarm={...p.alarm}
  } else if (signal ? signal.learned : !heard || rand(w) < 0.45 / (1 + heard.count)) {
    if (!signal) peer.words[context] = { form: word.form, count: 1 }
    const lab = w.innovation
    if (lab?.signal && !lab.shared && lab.signal.context === context && lab.signal.form === word.form) {
      const speakers = w.people.filter(
        (q) => !q.died && q.tribe === p.tribe && q.words[context]?.form === word.form,
      )
      if (speakers.length >= 3)
        lab.shared = {
          at: w.time,
          id: peer.id,
          teacher: p.id,
          tribe: p.tribe,
          context,
          form: word.form,
        }
    }
    remember(w, peer, p.name + ' · “' + word.form + '” (' + context + ')', 0.04)
  }
}
