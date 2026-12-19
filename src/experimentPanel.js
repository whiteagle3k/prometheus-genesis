import { translate as tr, language, bindLabels } from './i18n.js'
import {
  choices,
  gameChoices,
  durations,
  compare,
  census,
  restriction,
  commitDecision,
  balance,
} from './experiments.js'
import { rewards, cycle, capacity } from './rewards.js'
import { fates, price } from './heroes.js'
import { html } from './names.js'
import { YEAR } from './species.js'
const metrics = {
  people: 'People',
  hungry: 'Severely hungry',
  food: 'Stored food',
  water: 'Stored water',
  camps: 'Occupied camps',
  animals: 'Land animals',
  births: 'Births',
  deaths: 'Deaths',
  hunts: 'Successful hunts',
}
const period = ['One day', 'One season', 'One year', 'Five years']
const delta = ['births', 'deaths', 'hunts']
const number = (n) => n.toLocaleString(language)
function graph(trial, metric) {
  const rows = trial.samples,
    values = rows.flatMap((row) => row.map((c) => c[metric]))
  const min = Math.min(...values),
    max = Math.max(...values)
  const line = (i) =>
    rows
      .map((row, j) =>
        [
          8 + (544 * j) / (rows.length - 1),
          max === min ? 55 : 99 - (88 * (row[i][metric] - min)) / (max - min),
        ].join(','),
      )
      .join(' ')
  return (
    '<svg viewBox="0 0 560 110" role="img" aria-label="' +
    tr('{0} over time', tr(metrics[metric])) +
    '"><path d="M8 11H552 M8 55H552 M8 99H552" stroke="#ffffff1e"/>' +
    [1, 0]
      .map(
        (i) =>
          '<polyline stroke="' +
          (i ? '#86e7d8' : '#ffce87') +
          '" stroke-width="' +
          (i ? 4 : 2.5) +
          '" stroke-linejoin="round" fill="none" ' +
          (i ? '' : 'stroke-dasharray="6 4"') +
          ' points="' +
          line(i) +
          '"/>',
      )
      .join('') +
    '</svg><small>' +
    tr('Range') +
    ' ' +
    number(min) +
    ' – ' +
    number(max) +
    ' · ' +
    tr(period[durations.indexOf(trial.duration)]) +
    ' ' +
    tr('from left to right') +
    '</small>'
  )
}
function goals(t, stamp) {
  const w = t.current
  const log = Object.values(t.origin.income ?? {}).filter((e) => e.at <= w.time)
  const recent = log
    .slice(-6)
    .reverse()
    .map(({ at, id, person, amount }) => {
      const name = html(w.people[person]?.name ?? '')
      return `<button class="credit" data-a="before:${at}:${person}">
      <span>↶ ${name} · ${tr(rewards[id].name)}<small>${stamp(at)}</small></span>
      <b>◆ +${amount}</b></button>`
    })
    .join('')
  const rows = Object.entries(rewards)
    .filter(([id]) => id !== 'lesson' || w.innovation)
    .map(([id, r]) => {
      const hit = t.origin.income?.[cycle(id, w.time)]
      const got = hit && hit.at <= w.time
      return (
        '<div class="payout"><span>' +
        tr(r.name) +
        '<small>' +
        (got
          ? tr('Available again · {0}', stamp(hit.at - (hit.at % r.period) + r.period))
          : tr(r.period === YEAR ? 'Each year' : 'Each season')) +
        '</small></span><b>' +
        (got
          ? '✓ ' + html(w.people[hit.person]?.name ?? '') + '<br>◆&nbsp;+' + hit.amount
          : '◆&nbsp;+' + r.amount) +
        '</b></div>'
      )
    })
    .join('')
  return (
    '<details class="pouch" ' +
    (!log.length ? 'open' : '') +
    '><summary>' +
    tr('Earn crystals') +
    ' · ' +
    tr('Crystals earned') +
    ' ' +
    log.reduce((n, e) => n + e.amount, 0) +
    '</summary>' +
    (balance(t) === capacity
      ? '<p class="fullPouch">' +
        tr('Full pouch. Spend crystals to make room for new rewards.') +
        '</p>'
      : '') +
    rows +
    '<p>' +
    tr(
      'Choose ☆ beside a person’s story. Each goal pays once per period across all favourites. Only the free space in your pouch can be filled.',
    ) +
    '</p>' +
    (recent
      ? '<strong>' +
        tr('Recent earnings') +
        '</strong><small>' +
        tr('Replay from one hour before this event') +
        '</small>' +
        recent
      : '') +
    '</details>'
  )
}
export function experimentPanel(stamp, onKeep) {
  const el = document.body.appendChild(document.createElement('dialog'))
  el.id = 'fork'
  el.setAttribute('aria-labelledby', 'forkTitle')
  const q = (s) => el.querySelector(s)
  let source, trial, game
  const btn = (id, label, cls = '') =>
    '<button data-fork="' + id + '" class="' + cls + '">' + label + '</button>'
  const footer = (buttons) => '<div class="forkActions">' + buttons + '</div>'
  const heading = (title) =>
    '<div class="forkTop"><strong>' +
    (game ? tr('Challenge') + ' · ◆ ' + balance(source) + ' / ' + capacity : tr('Sandbox · A/B')) +
    '</strong><span>' +
    stamp(source.current.time) +
    '</span>' +
    (game ? '<button data-fork="close" aria-label="' + tr('Close') + '">×</button>' : '') +
    '</div><h2 id="forkTitle">' +
    title +
    '</h2>'
  function setup() {
    const w = source.current,
      c = census(w),
      active = w.conditions
    const locked = game ? restriction(source) : ''
    el.innerHTML =
      heading(game ? tr('Make a decision') : tr('Try two futures')) +
      '<div class="forkStats">' +
      ['people', 'hungry', 'food', 'water']
        .map((k) => '<div><b>' + number(c[k]) + '</b><small>' + metrics[k] + '</small></div>')
        .join('') +
      '</div>' +
      (active && active.until > w.time
        ? '<p>' +
          tr(
            'Active · {0} until {1}. A new condition replaces this one.',
            tr(choices[active.id].name),
            stamp(active.until),
          ) +
          '</p>'
        : '') +
      (game
        ? goals(source, stamp) +
          '<p>' +
          tr(
            location.pathname === '/view/demo'
              ? 'Temporary game. Leaving or reloading resets your crystals. Open a person for a lesson or first aid and a camp for ashfall.'
              : 'Start with ◆ 10 and save up to ◆ 20. Open a person for a lesson or first aid and a camp for ashfall. Decisions survive reloads.',
          ) +
          '</p>'
        : '') +
      (locked
        ? '<p>' + locked + '</p>'
        : (game
            ? '<p>Choose one trade-off for the next year. The outcome will unfold as you play. Keeping current conditions is free.</p>'
            : '<p><b class="pathA">A</b> keeps current conditions. <b class="pathB">B</b> tests one change for a year. Both start at this hour with the same people, supplies and random state.</p>') +
          (game
            ? '<fieldset><legend>Choose a condition</legend>' +
              gameChoices
                .map(
                  (id, i) =>
                    '<label><input type="radio" name="effect" value="' +
                    id +
                    '" ' +
                    (i === 0 ? 'checked' : '') +
                    '><span><b>' +
                    choices[id].name +
                    '</b><small>' +
                    choices[id].text +
                    '</small></span></label>',
                )
                .join('') +
              '</fieldset>'
            : '<label>Branch B<select id="intervention">' +
              ['lean', 'rich', ...gameChoices, 'identical']
                .map((id) => '<option value="' + id + '">' + choices[id].name + '</option>')
                .join('') +
              '</select></label><div id="effects"></div>') +
          (game
            ? '<small>Committing spends one crystal. The decision stays with this game even if you reload an earlier save.</small>'
            : '<label>Compare after<select id="duration">' +
              durations
                .map(
                  (v, i) =>
                    '<option value="' +
                    v +
                    '" ' +
                    (v === YEAR ? 'selected' : '') +
                    '>' +
                    period[i] +
                    '</option>',
                )
                .join('') +
              '</select></label>')) +
      '<p role="alert"></p>' +
      footer(
        btn('cancel', game ? tr('Keep current conditions') : tr('Cancel')) +
          (locked
            ? ''
            : btn('start', game ? tr('Commit · 1 crystal') : tr('Run comparison'), 'primary')),
      ) +
      (game
        ? '<details><summary>Decision history</summary>' +
          (Object.entries(source.origin.choices ?? {})
            .filter(([at]) => +at <= w.time)
            .map(([at, item]) => {
              const subject =
                item.target == null
                  ? ''
                  : (item.id === 'ashfall' ? w.tribes[item.target] : w.people[item.target])?.name
              return (
                '<p>' +
                stamp(+at) +
                ' · ' +
                tr((choices[item.id] ?? fates[item.id]).name) +
                (subject ? ' · ' + html(subject) : '') +
                ' · ◆ ' +
                price(item.id) +
                '</p>'
              )
            })
            .join('') || '<p>No decisions yet.</p>') +
          '</details>'
        : '')
    bindLabels(el)
    if (!locked && !game) {
      const select = q('#intervention')
      select.onchange = () => {
        q('#effects').textContent = tr(choices[select.value].text)
      }
      select.onchange()
    }
  }
  function results() {
    const { initial, branches, id } = trial
    const final = branches.map((t) => census(t.current))
    const row = (k) => {
      const [a, b] = final.map((c) => c[k] - (delta.includes(k) ? initial[k] : 0))
      return (
        '<tr><td>' +
        metrics[k] +
        '</td><td>' +
        number(a) +
        '</td><td>' +
        number(b) +
        '</td><td>' +
        (b > a ? '+' : '') +
        number(b - a) +
        '</td></tr>'
      )
    }
    el.innerHTML =
      heading(tr('Compare outcomes')) +
      '<div class="forkTop"><b class="pathA">A · Unchanged</b><b class="pathB">B · ' +
      tr(choices[id].name) +
      '</b></div>' +
      '<label>Trend<select id="metric">' +
      Object.entries(metrics)
        .filter(([k]) => !delta.includes(k))
        .map(([k, v]) => '<option value="' + k + '">' + v + '</option>')
        .join('') +
      '</select></label><div id="trend"></div>' +
      '<table><thead><tr><th>' +
      stamp(branches[0].current.time) +
      '</th><th>A</th><th>B</th><th>B − A</th></tr></thead><tbody>' +
      Object.keys(metrics).map(row).join('') +
      '</tbody></table>' +
      '<small>' +
      tr(
        'Births, deaths and hunts cover this interval. Other counts show the final hour. One pair cannot establish a general effect.',
      ) +
      (!source.current.climate ? ' ' + tr('Weather can diverge after decisions change.') : '') +
      '</small>' +
      '<p>Keeping a branch replaces the future after the fork. Return to keep your entire original timeline.</p>' +
      footer(
        btn('cancel', tr('Return to fork')) +
          btn('a', tr('Keep A'), 'pathA') +
          btn('b', tr('Keep B'), 'pathB'),
      )
    bindLabels(el)
    const metric = q('#metric')
    metric.onchange = () => {
      q('#trend').innerHTML = graph(trial, metric.value)
    }
    metric.onchange()
    el.scrollTop = 0
    q('[data-fork=cancel]').focus({ preventScroll: true })
  }
  function run() {
    const id = q(game ? 'input:checked' : '#intervention').value
    if (game) {
      try {
        commitDecision(source, id, localStorage)
      } catch (e) {
        q('[role=alert]').textContent = tr(e.message)
        return
      }
      accept(source, tr(choices[id].name) + ' · ' + tr('1 crystal spent'))
      return
    }
    trial = compare(source, id, +q('#duration').value)
    el.innerHTML =
      heading(tr('Running both branches')) +
      '<progress max="' +
      trial.duration +
      '" value="0"></progress><p role="status"></p>' +
      footer(btn('cancel', tr('Stop and return')))
    const current = trial
    function advance() {
      if (!el.open || trial !== current) return
      current.step(18)
      if (current.done) return results()
      q('progress').value = current.elapsed
      q('[role=status]').textContent =
        number(current.elapsed) + ' / ' + number(current.duration) + ' ' + tr('hours in each branch')
      requestAnimationFrame(advance)
    }
    advance()
  }
  function dismiss() {
    trial = source = null
    el.close()
  }
  function accept(t, message) {
    dismiss()
    onKeep(t, message)
  }
  el.oncancel = (e) => {
    e.preventDefault()
    dismiss()
  }
  el.onclick = (e) => {
    // Close first so the shared replay handler can focus the earner.
    if (e.target.closest('button.credit')) return dismiss()
    const id = e.target.closest('button')?.dataset.fork
    if (id === 'cancel' || id === 'close') dismiss()
    if (id === 'start') run()
    if ((id === 'a' || id === 'b') && trial?.done)
      accept(trial.branches[id === 'a' ? 0 : 1], tr('Continuing branch') + ' ' + id.toUpperCase())
  }
  return {
    get open() {
      return el.open
    },
    show(t) {
      source = t
      game = !!t.origin.gameId
      setup()
      el.showModal()
      el.scrollTop = 0
    },
  }
}
