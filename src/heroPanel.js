import { translate as tr } from './i18n.js'
import { html } from './names.js'
import { personalName, editHero, fates, proposal, danger, injuryReason } from './heroes.js'
import { commitDecision, balance, restriction } from './experiments.js'
import { localForm } from './localForm.js'
import { face } from './icons.js'
import { recordText } from './recordText.js'
import { age } from './world.js'
const action = (a, text) => '<button data-a="' + a + '">' + html(text) + '</button>'
export function fateActions(t, id, camp = false) {
  if (!t.origin.gameId || t.reviewing || t.pending) return ''
  const w = t.current
  const ids = camp ? ['ashfall'] : ['rescue', 'spear', 'gather']
  const p = camp ? null : w.people[id]
  const urgent = p && danger(w, p)
  const cause = urgent
    ? p.wound > w.time
      ? recordText(p.lastInjury?.until === p.wound ? p.lastInjury.cause : injuryReason(p))
      : p.ill
        ? tr('Fever')
        : tr('Needs help')
    : ''
  const available = ids.filter((k) => proposal(w, k, id))
  return (
    '<div class="fateBox"><b>' +
    tr('Fate crystals') +
    ' · ◆ ' +
    balance(t) +
    ' / 20</b>' +
    (urgent
      ? '<span class="hurt">' +
        html(cause) +
        ' · ' +
        tr('Health') +
        ' ' +
        Math.round(Math.max(0, p.hp)) +
        '%</span>'
      : '') +
    (urgent && p.rescued
      ? '<small>' + tr('First aid has already been used for this person.') + '</small>'
      : '') +
    (!urgent && !camp && w.people[id]?.star
      ? '<small>' + tr('Hunt or bring food home · ◆ +1 each season') + '</small>'
      : '') +
    (!urgent && !camp
      ? '<small>' +
        tr('A lesson costs ◆ 2. First aid costs ◆ 3 when hurt or ill. Both are optional.') +
        '</small>'
      : '') +
    '<div class="heroActions">' +
    available
      .map((k) => action('fate:' + k + ':' + id, tr(fates[k].name) + ' · ◆ ' + fates[k].cost))
      .join('') +
    '</div></div>'
  )
}
export function heroActions(t, p, stamp) {
  const editable = !t.reviewing && !t.pending
  const name =
    p.birthName && p.name !== p.birthName
      ? '<small>' + tr('Original name') + ' · ' + html(p.birthName) + '</small>'
      : ''
  const buttons = editable
    ? '<div class="heroActions">' +
      action('nameHero', tr('Name this person')) +
      action('star', (p.star ? '★ ' : '☆ ') + tr(p.star ? 'Remove from favourites' : 'Remember them')) +
      '</div>'
    : ''
  const entries = [
    ...(p.journal ?? []),
    ...Object.values(t.origin.income ?? {})
      .filter((e) => e.id === 'meal' && e.person === p.id && e.at <= t.current.time)
      .map((e) => ({ at: e.at, title: 'Bring food home', amount: e.amount })),
  ]
    .sort((a, b) => b.at - a.at)
    .slice(0, 12)
  const story = entries
    .map((e) =>
      action(
        'before:' + e.at + ':' + p.id,
        '↶ ' + tr(e.title) + (e.amount ? ' ◆ +' + e.amount : '') + ' · ' + stamp(e.at),
      ),
    )
    .join('')
  const urgent = danger(t.current, p)
  const fate = p.died ? '' : fateActions(t, p.id)
  return (
    (urgent ? fate : '') +
    name +
    buttons +
    (!urgent ? fate : '') +
    (story
      ? '<details class="diary"><summary>' +
        tr('Life story') +
        ' · ' +
        entries.length +
        '</summary>' +
        story +
        '</details>'
      : '')
  )
}
export function heroPanel(done) {
  const el = document.body.appendChild(document.createElement('dialog'))
  el.id = 'heroBox'
  el.setAttribute('aria-labelledby', 'heroTitle')
  function form(title, body, ok) {
    el.innerHTML =
      '<form><h2 id="heroTitle">' +
      html(title) +
      '</h2>' +
      body +
      '<p role="alert"></p><div class="setupFoot"><button type="button">' +
      tr('Cancel') +
      '</button><button type="submit">' +
      html(ok) +
      '</button></div></form>'
    el.querySelector('button').onclick = () => el.close()
    el.showModal()
    return el.querySelector('form')
  }
  return {
    get open() {
      return el.open
    },
    name(t, p) {
      if (!p || t.reviewing || t.pending) return
      const f = form(
        tr('Name and follow'),
        '<input dir="auto" autocomplete="off" maxlength="24" required aria-label="' +
          tr('Name this person') +
          '"><p>' +
          tr('A name adds them to My people. Time pauses if they fall ill, get hurt or die.') +
          '</p>',
        tr('Save'),
      )
      const input = f.querySelector('input')
      input.value = p.name
      input.select()
      localForm(f, () => {
        if (!personalName(input.value) || !editHero(t, p.id, true, input.value)) {
          f.querySelector('[role=alert]').textContent = tr(
            'Use up to 24 letters, numbers, spaces or hyphens.',
          )
          return
        }
        el.close()
        done('★ ' + p.name)
      })
    },
    spend(t, key, id) {
      const w = t.current,
        item = proposal(w, key, id)
      if (!item || !t.origin.gameId) return
      const { cost, name } = fates[key]
      const camp = key === 'ashfall'
      const p = camp ? w.tribes[id] : w.people[id]
      const summary = camp
        ? tr(
            'Extinguish this fire and spoil half the stored food. All camps lose access to half the fruit within nine cells. Once per camp.',
          )
        : key === 'rescue'
          ? tr(
              'Once per life. Stop the fever and treat wounds. Restore health to at least 65%. Future injuries are still possible.',
            )
          : tr(
              'Teacher · {0}. Gain up to 15 skill points, capped at the teacher’s level. Once per skill.',
              w.people[item.mentor].name,
            )
      const f = form(
        tr(name) + ' · ' + p.name,
        (camp ? '' : face(p, age(w, p))) +
          '<p>' +
          html(summary) +
          '</p><b>◆ ' +
          balance(t) +
          ' → ' +
          Math.max(0, balance(t) - cost) +
          '</b>',
        tr('Spend ◆ {0}', cost),
      )
      const warn = restriction(t) || (balance(t) < cost ? 'Not enough crystals.' : '')
      if (warn) {
        f.querySelector('[role=alert]').textContent = tr(warn)
        f.querySelector('[type=submit]').disabled = true
      }
      localForm(f, () => {
        try {
          commitDecision(t, key, localStorage, id)
        } catch (error) {
          f.querySelector('[role=alert]').textContent = tr(error.message)
          return
        }
        el.close()
        done(tr(name) + ' · ' + p.name + ' · −' + cost + ' ◆', true)
      })
    },
  }
}
export function watched(w) {
  return w.people
    .filter((p) => p.star)
    .sort((a, b) => Number(!!a.died) - Number(!!b.died) || Number(danger(w, b)) - Number(danger(w, a)))
}
