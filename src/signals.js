import { rand } from './island.js'

// Glosses are observer labels for visible situations, never a vocabulary
// supplied to the residents. The same referent may have rival local names.
export function cues(w, p) {
  const demo = p.demonstration
  const tool = demo && w.time - demo.at <= 1 && w.innovation?.designs[demo.id]
  if (tool) return [tool.task, tool.steps.join(' → ')]
  const object = p.load && p.cargo
  return object && object !== p.action ? [p.action, object] : [p.action]
}
// The voice bank constrains articulation only. Any pairing can name any cue.
export const syllableBank = 'ka ru shi va um to e ni li ma ar ha u yo ta sa'.split(' ')
function coin(stream, p) {
  const part = () => syllableBank[Math.floor(rand(stream) * syllableBank.length)]
  let form = part() + part()
  const taken = new Set(Object.values(p.words).map(w => w.form))
  while (taken.has(form)) form += '-' + part()
  return form
}

// A learner keeps one challenger per context. Contradictory observations
// erode the evidence for it. Never teach from an island-wide dictionary.
function observe(p, key, form) {
  const evidence = p.hearing ??= {}
  let candidate = evidence[key]
  if (candidate && candidate.form !== form && --candidate.count > 0) return false
  if (!candidate || candidate.form !== form) candidate = evidence[key] = {form, count:0}
  const known = p.words[key]
  const resistance = known ? Math.min(6, Math.floor(Math.log2(known.count))) : 0
  if (++candidate.count < 2 + resistance) return false
  p.words[key] = {form, count:candidate.count}
  delete evidence[key]
  return true
}

export function exchangeSignal(w, p, peer) {
  if (peer.action === 'sleep' || p.action === 'sleep' || p.action === 'infant' || peer.action === 'infant') return
  const parts = cues(w, p)
  const stream = w.openCulture
  // Name one visible component at a time. Only combine known forms.
  const key = parts.find(k => !p.words[k]) ?? parts.join(' + ')
  let word = p.words[key]
  let coined = false
  if (!word) {
    const seen = p.encounters ??= {}
    seen[key] = (seen[key] ?? 0) + 1
    if (seen[key] < 2) return
    const form = key === parts.join(' + ') && parts.length > 1
      ? parts.map(k => p.words[k].form).join(' ')
      : coin(stream, p)
    word = p.words[key] = {form, count:1}
    coined = true
    delete seen[key]
  }
  const understood = peer.words[key]?.form === word.form
  const learned = !understood && observe(peer, key, word.form)
  stream.utterances++
  if (understood) stream.understood++
  if (learned) stream.adoptions++
  if (coined) stream.coinages++
  if (word.form.includes(' ')) stream.compounds++
  return {key, word, coined, learned, understood}
}
