import { translate as tr } from './i18n.js'
import { recordText } from './recordText.js'
import { html } from './names.js'
import { hungerKcal } from './nutrition.js'
import { icon } from './icons.js'
import { DAY, yearHours } from './species.js'
import { records, archived, change, populationHistory, nearby, shiftMonth } from './chronicle.js'

const button = (action, label, cls = '', pressed) =>
  `<button data-a="past:${action}" class="${cls}"${pressed == null ? '' : ' aria-pressed="' + pressed + '"'}>${label}</button>`

export function describeEvent(w, e) {
  const who = (id) => w.people[id]?.name || '—'
  const camp = (id) => w.tribes[id]?.name || '—'
  if (e.text) return recordText(e.text, e.type)
  if (e.type === 'death')
    return who(e.id) + ' · ' + tr('Died') + ' · ' + recordText(w.people[e.id].reason)
  if (e.type === 'birth') {
    const [mother, father] = w.people[e.id].parents
    return tr('{0} and {1} · welcomed {2}', who(mother), who(father), who(e.id))
  }
  if (e.type === 'arrival') return tr('{0} arrived from outside', who(e.id))
  if (e.type === 'seasonal') return tr('{0} moved {1} km', camp(e.from), e.km.toFixed(1))
  if (e.type === 'abandonment') return tr('{0} is empty', camp(e.from))
  if (e.type === 'founding')
    return tr('{0} left {1} to found {2}', e.ids.length, camp(e.from), camp(e.to))
  return tr('{0} → {1} · {2} people', camp(e.from), camp(e.to), e.ids.length)
}

// One frozen reading position per investigation. Following a link to a
// participant or another camp keeps the same date, even after a replay.
export function historyPanel(date, hour) {
  let world, timeline, rows, state, trail
  const stamp = (at) => date(at) + ' · ' + hour(at)
  const initial = (scope, id) => ({ scope, id, range: 'all', filter: 'all', limit: 24 })
  function index() {
    rows = records(
      world,
      timeline.start,
      archived(timeline, world.time),
      state.scope === 'person' ? state.id : null,
    )
    rows.forEach((e, i) => {
      e.index = i
    })
  }
  function start(t, scope, id) {
    world = t.current
    timeline = t
    state = initial(scope, id)
    trail = []
    index()
  }
  function open(part, value) {
    if (part === 'back') {
      state = trail.pop()
      index()
    } else if (part === 'more') state.limit += 32
    else if (part === 'filter' || part === 'range') {
      state[part] = state[part] === value ? 'all' : value
      state.limit = 24
    } else {
      trail.push(state)
      if (part === 'event') state = { ...state, event: +value }
      else {
        state = initial(part, +value)
        index()
      }
    }
  }
  const title = () =>
    state.scope === 'camp'
      ? world.tribes[state.id].name
      : state.scope === 'person'
        ? world.people[state.id].name
        : tr('Island')
  function entry(e, camp, prefix = '') {
    const delta = change(e, camp)
    return `<div class="historyEntry">
      ${button(
        'event:' + e.index,
        `<small>${prefix}${stamp(e.at)}</small>
        <span>${delta ? '<b class="' + (delta > 0 ? 'gain' : 'loss') + '">' + (delta > 0 ? '+' : '') + delta + '</b> ' : ''}${html(describeEvent(world, e))}</span>`,
        'eventLink',
      )}
      <button class="jump" data-a="scene:${e.index}" title="${tr('Watch event')}" aria-label="${tr('Watch event')}">${icon('rewind', 18)}</button>
    </div>`
  }
  function evidence(e) {
    if (e.type !== 'death') return ''
    const p = world.people[e.id],
      parts = []
    const line = (name, value) =>
      parts.push('<div><span>' + tr(name) + '</span><strong>' + value + '</strong></div>')
    if (world.nutrition)
      line('Food deficit', Math.round(p.hunger * hungerKcal).toLocaleString() + ' kcal')
    else line('Hunger', Math.round(p.hunger))
    line('Thirst', Math.round(p.thirst))
    if (e.stocks) {
      const [before, after] = e.stocks
      parts.push(
        '<small>' +
          tr(before ? 'Camp stores · 24 h before → at event' : 'Camp stores at event') +
          '</small>',
      )
      const amount = (k) =>
        (before ? before[k].toLocaleString() + ' → ' : '') + after[k].toLocaleString()
      line('Food', amount('food') + (world.nutrition ? ' kcal' : ''))
      line('Water', amount('water'))
    }
    return '<div class="evidenceList">' + parts.join('') + '</div>'
  }
  function detail(e) {
    const people = e.ids.map((id) => button('person:' + id, html(world.people[id].name))).join('')
    const camps = e.camps
      .map((id) => button('camp:' + id, icon('camp0', 15) + html(world.tribes[id].name)))
      .join('')
    const related = nearby(rows, e)
    return (
      `<article class="incident"><small>${stamp(e.at)}</small>
      <h2>${html(describeEvent(world, e))}</h2>
      ${evidence(e)}<button class="wide playEvent" data-a="scene:${e.index}">${icon('rewind', 17)}${tr('Watch event')}</button>
      <div class="links">${camps}${people}</div></article>` +
      (related.length
        ? '<h3>' +
          tr('Related events') +
          '</h3>' +
          related
            .map((r) => {
              const same = r.ids.some((id) => e.ids.includes(id))
              const when = r.at < e.at ? 'Earlier' : r.at > e.at ? 'Later' : 'Same hour'
              return entry(
                r,
                null,
                tr(when) + ' · ' + tr(same ? 'Shared participant' : 'Same camp') + '<br>',
              )
            })
            .join('')
        : '')
    )
  }
  function chart(summary, since) {
    const { initial, steps } = summary
    const values = [initial, ...steps.map((s) => s.after)]
    const low = Math.min(...values),
      high = Math.max(...values)
    const x = (at) => 3 + (294 * (at - since)) / Math.max(1, world.time - since)
    const y = (n) => (high === low ? 27 : 47 - (39 * (n - low)) / (high - low))
    let line = 'M3 ' + y(initial)
    for (const s of steps.slice().reverse()) line += 'H' + x(s.at) + 'V' + y(s.after)
    line += 'H297'
    return `<svg class="stepsChart" viewBox="0 0 300 54" aria-hidden="true">
      <path d="${line}V54H3Z" fill="#68d9c41a"/>
      <path d="${line}" stroke="#83e1c4" stroke-width="2" fill="none"/>
      ${steps
        .filter((s) => s.before > s.after)
        .map((s) => `<circle cx="${x(s.at)}" cy="${y(s.after)}" r="3" fill="#ff9877"/>`)
        .join('')}</svg>`
  }
  function body() {
    const { scope, id, range, filter, limit, event } = state
    const camp = scope === 'camp' ? id : null
    const visible = rows.filter((e) =>
      scope === 'camp' ? e.camps.includes(id) : scope === 'person' ? e.ids.includes(id) : true,
    )
    const since = Math.max(
      timeline.start,
      range === 'day'
        ? world.time - DAY
        : range === 'month'
          ? shiftMonth(world, world.time, -1)
          : range === 'year'
            ? world.time - yearHours(world)
            : timeline.start,
    )
    let content = `<div class="historyTitle">${trail.length ? button('back', icon('back', 16) + tr('Back')) : ''}<strong>${html(title())}</strong></div>`
    if (event != null) return content + detail(rows[event])
    content +=
      '<div class="historyFilters">' +
      ['all', 'year', 'month', 'day']
        .map((k, i) =>
          button('range:' + k, tr(['All', 'Year', 'Month', 'Day'][i]), '', range === k),
        )
        .join('') +
      '</div>'
    if (scope !== 'person') {
      const size =
        camp == null ? world.people.filter((p) => !p.died).length : world.tribes[camp].size
      const summary = populationHistory(visible, camp, size, since)
      const { initial, counts, loss } = summary
      content += `<div class="balance"><small>${date(since)} → ${date(world.time)}</small>
        <div>${tr('Population')} <strong>${initial} → ${size}</strong></div>
        ${chart(summary, since)}</div>
        <div class="historyCounts">${Object.entries(counts)
          .map(([k, n], i) =>
            button(
              'filter:' + k,
              '<b class="' +
                (!n ? 'neutral' : i % 2 ? 'loss' : 'gain') +
                '">' +
                (n ? (i % 2 ? '−' : '+') : '') +
                n +
                '</b>' +
                tr(['Births', 'Deaths', 'Arrivals', 'Departures'][i]),
              '',
              filter === k,
            ),
          )
          .join('')}</div>`
      if (loss)
        content += button(
          'filter:drop',
          `${icon('people', 17)}<span>${tr('Largest drop')} · ${loss.before} → ${loss.after}<small>${stamp(loss.at)}</small></span>${icon('next', 16)}`,
          'dropLink',
          filter === 'drop',
        )
      if (scope === 'world') {
        content +=
          '<div class="links campLinks">' +
          world.tribes
            .map((c) =>
              button(
                'camp:' + c.id,
                '<i style="background:' + c.color + '"></i>' + html(c.name) + ' · ' + c.size,
              ),
            )
            .join('') +
          '</div>'
      }
      if (filter === 'drop' && loss)
        return content + loss.events.map((e) => entry(e, camp)).join('')
    } else {
      const p = world.people[id]
      content +=
        '<div class="links">' +
        button('camp:' + p.tribe, icon('camp0', 15) + html(world.tribes[p.tribe].name)) +
        '</div>'
    }
    const selected = visible.filter((e) => {
      if (e.at < since || (filter !== 'all' && e.at === since)) return false
      if (filter === 'all' || filter === 'drop') return true
      if (filter === 'in') return e.type !== 'birth' && change(e, camp) > 0
      if (filter === 'out') return e.type !== 'death' && change(e, camp) < 0
      return e.type === filter
    })
    content += '<h3>' + tr('Events') + ' · ' + selected.length + '</h3>'
    return (
      content +
      (selected
        .slice(0, limit)
        .map((e) => entry(e, camp))
        .join('') || '<p>' + tr('No observations yet') + '</p>') +
      (selected.length > limit ? button('more', tr('Earlier events'), 'wide') : '')
    )
  }
  return {
    start,
    open,
    body,
    event: (i) => rows[i],
    world: () => world,
    find(at, id, type, text) {
      const match = rows.filter(
        (e) =>
          e.at === at &&
          (id === '' || e.ids.includes(+id)) &&
          (state.scope !== 'camp' || e.camps.includes(state.id)),
      )
      return (
        match.find((e) => text && e.type === type && e.text === text) ??
        match.find((e) => e.type === type && (id === '' || e.id === +id)) ??
        match.find((e) => e.type === type) ??
        match[0]
      )
    },
    clear() {
      world = timeline = rows = state = trail = null
    },
  }
}
