import { techniqueName, effect as describe, gloss } from './cultureLabels.js'
import { catalog } from './innovation.js'
import { translate as tr } from './i18n.js'
import { html } from './names.js'

// Derive scenes only from events which have already occurred in this world.
export function moments(w) {
  const lab = w.innovation,
    list = []
  if (lab?.signal) list.push({ ...lab.signal, type: 'signal' })
  if (lab?.shared) list.push({ ...lab.shared, type: 'shared' })
  if (lab?.recognition) list.push({ ...lab.recognition, type: 'recognition' })
  for (const [tech, first] of Object.entries(lab?.first ?? {})) {
    list.push({ ...first, type: 'invent' })
    const { firstUse, firstLesson } = lab.stats[tech]
    if (firstUse) list.push({ ...firstUse, type: 'use' })
    if (firstLesson) list.push({ ...firstLesson, type: 'teach' })
  }
  return list.sort((a, b) => a.at - b.at)
}

export function preview(w, event) {
  const actor = w.people[event.id],
    teacher = w.people[event.teacher]
  const speakers = event.form
    ? w.people.filter(
        (p) => !p.died && p.tribe === event.tribe && p.words[event.context]?.form === event.form,
      )
    : []
  const technique = catalog(w)[event.tech]
  const subject = technique ? techniqueName(w,event.tech) : '“' + event.form + '” · ' + (w.openCulture ? gloss(event.context) : tr(event.context))
  const detail = {
    signal: () => tr('{0} tries a new sound.', actor.name),
    shared: () => tr('{0} picks it up from {1}.', actor.name, teacher.name),
    recognition: () =>
      tr(
        '{0} recognizes the sound from {1}. Bond {2} → {3}.',
        w.people[event.listener].name,
        actor.name,
        event.before,
        event.after,
      ),
    invent: () => tr('{0} makes it for the first time.', actor.name),
    use: () => tr('{0} puts it to work.', actor.name),
    teach: () =>
      teacher.id !== w.innovation.first[event.tech].id && teacher.know?.[event.tech]?.teacher === null
        ? tr('{0} discovered it independently and teaches {1}.', teacher.name, actor.name)
        : tr('{0} learns it from {1}.', actor.name, teacher.name),
  }[event.type]()
  const effect =
    event.type === 'use' && event.tech === 'cord' && w.time === event.at && actor.cargo === 'wood'
      ? tr('Capacity 5 → 6 branches. Collected {0}.', actor.load)
      : technique
        ? describe(technique)
        : tr('{0} speakers in {1}', speakers.length, w.tribes[event.tribe].name)
  return { subject, detail, effect, actor }
}

export function ideaPanel(hud) {
  const label = document.createElement('button')
  label.id = 'ideas'
  label.dataset.a = 'ideas'
  hud.querySelector('#liveJobs').prepend(label)
  const card = document.createElement('section')
  card.id = 'ideaCard'
  card.hidden = true
  card.setAttribute('aria-live', 'polite')
  const balloon = document.createElement('div')
  balloon.id = 'ideaTag'
  balloon.hidden = true
  hud.append(card, balloon)
  let current = null
  const titles = {
    signal: 'First signal',
    shared: 'A shared signal',
    recognition: 'Understood',
    invent: 'New invention',
    use: 'First use',
    teach: 'First lesson',
  }
  function show(w, event, busy, stamp, firstHour) {
    const lab = w.innovation
    label.hidden = !lab && location.protocol !== 'file:'
    if (!lab) {
      label.textContent = tr('Ideas') + ' ↗'
      label.title = tr('Watch ideas spread')
    }
    if (lab) {
      const n = Object.keys(lab.first).length
      label.textContent =
        tr('Ideas') + ' · ' + (n ? n + (w.openCulture ? '' : '/8') : lab.signal ? '“' + lab.signal.form + '”' : '▶')
      label.title = tr('Watch ideas spread')
    }
    card.hidden = !busy && !event
    current = event
    if (!current?.form) balloon.hidden = true
    if (card.hidden) return
    const close = '<button data-a="endIdeas" aria-label="' + tr('Close') + '">×</button>'
    if (busy) {
      const message = tr('Watching for a breakthrough…') + ' · ' + stamp
      if (card.dataset.stage !== 'waiting') {
        card.innerHTML =
          close + '<strong></strong><button data-a="endIdeas">' + tr('Stop') + '</button>'
        card.dataset.stage = 'waiting'
      }
      card.querySelector('strong').textContent = message
      return
    }
    const { subject, detail, effect } = preview(w, event)
    const previous = moments(w)
      .filter((e) => e.at < event.at && e.at >= firstHour)
      .at(-1)
    const taught = lab.stats[event.tech]?.firstLesson
    const lesson = event.type === 'use' && !taught
    const completed =
      !w.openCulture && Object.keys(lab.first).length === 8 &&
      Object.values(lab.stats).every((s) => s.firstLesson && s.uses)
    const next = completed ? 'inventions' : lesson ? 'ideaLesson' : 'nextIdea'
    const title = completed ? 'Inventions' : lesson ? 'Find the first lesson' : 'Next event'
    card.dataset.stage = event.type
    card.innerHTML =
      close +
      '<small>' +
      html(tr(titles[event.type])) +
      ' · ' +
      stamp +
      '</small>' +
      '<strong>' +
      html(subject) +
      '</strong><div>' +
      html(detail) +
      ' ' +
      html(effect) +
      '</div><footer>' +
      (previous
        ? '<button data-a="pastIdea:' +
          previous.at +
          '" aria-label="' +
          tr('Previous event') +
          '">←</button>'
        : '') +
      '<button data-a="' +
      next +
      '">' +
      tr(title) +
      ' →</button>' +
      (lesson ? '<button data-a="nextIdea">' + tr('Next event') + '</button>' : '') +
      (event.form
        ? '<button data-a="vocabulary:' + event.tribe + '">' + tr('Culture') + '</button>'
        : '') +
      '</footer>'
    balloon.textContent = event.form ? '“' + event.form + '”' : techniqueName(w,event.tech)
  }
  function position(w, v) {
    if (!current?.form || card.hidden) return
    const [x, y, visible] = v.locate(w.people[current.id], 0, 2.1)
    const top = card.getBoundingClientRect().bottom
    balloon.hidden = !visible || x < 20 || x > innerWidth - 20 || y < 0 || y > innerHeight - 100
    if (balloon.hidden) return
    const half = balloon.offsetWidth / 2 + 6
    const offset = y < top + 40 ? (x < innerWidth / 2 ? 1 : -1) * (half + 28) : 0
    balloon.style.left = Math.max(half, Math.min(innerWidth - half, x + offset)) + 'px'
    balloon.style.top = Math.max(top + 37, y - 6) + 'px'
  }
  return { show, position }
}
