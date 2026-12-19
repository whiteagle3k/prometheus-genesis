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
const number = (n) => n.toLocaleString('en-US')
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
    metrics[metric] +
    ' over time"><path d="M8 11H552 M8 55H552 M8 99H552" stroke="#ffffff1e"/>' +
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
    '</svg><small>Range ' +
    number(min) +
    ' – ' +
    number(max) +
    ' · ' +
    period[durations.indexOf(trial.duration)] +
    ' from left to right</small>'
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
    (game ? 'Challenge · ◆ ' + balance(source) + ' / 10' : 'Sandbox · A/B') +
    '</strong><span>' +
    stamp(source.current.time) +
    '</span></div><h2 id="forkTitle">' +
    title +
    '</h2>'
  function setup() {
    const w = source.current,
      c = census(w),
      active = w.conditions
    const locked = game ? restriction(source) : ''
    el.innerHTML =
      heading(game ? 'Make a decision' : 'Try two futures') +
      '<div class="forkStats">' +
      ['people', 'hungry', 'food', 'water']
        .map((k) => '<div><b>' + number(c[k]) + '</b><small>' + metrics[k] + '</small></div>')
        .join('') +
      '</div>' +
      (active && active.until > w.time
        ? '<p>Active · ' +
          choices[active.id].name +
          ' until ' +
          stamp(active.until) +
          '. A new condition replaces this one.</p>'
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
        btn('cancel', game ? 'Keep current conditions' : 'Cancel') +
          (locked ? '' : btn('start', game ? 'Commit · 1 crystal' : 'Run comparison', 'primary')),
      ) +
      (game
        ? '<details><summary>Decision history</summary>' +
          (Object.entries(source.origin.choices ?? {})
            .filter(([at]) => +at <= w.time)
            .map(([at, item]) => '<p>' + stamp(+at) + ' · ' + choices[item.id].name + '</p>')
            .join('') || '<p>No decisions yet.</p>') +
          '</details>'
        : '')
    if (!locked && !game) {
      const select = q('#intervention')
      select.onchange = () => {
        q('#effects').textContent = choices[select.value].text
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
      heading('Compare outcomes') +
      '<div class="forkTop"><b class="pathA">A · Unchanged</b><b class="pathB">B · ' +
      choices[id].name +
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
      '<small>Births, deaths and hunts cover this interval. Other counts show the final hour. One pair cannot establish a general effect.' +
      (!source.current.climate ? ' Weather can diverge after decisions change.' : '') +
      '</small>' +
      '<p>Keeping a branch replaces the future after the fork. Return to keep your entire original timeline.</p>' +
      footer(
        btn('cancel', 'Return to fork') + btn('a', 'Keep A', 'pathA') + btn('b', 'Keep B', 'pathB'),
      )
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
        q('[role=alert]').textContent = e.message
        return
      }
      accept(source, choices[id].name + ' · 1 crystal spent')
      return
    }
    trial = compare(source, id, +q('#duration').value)
    el.innerHTML =
      heading('Running both branches') +
      '<progress max="' +
      trial.duration +
      '" value="0"></progress><p role="status"></p>' +
      footer(btn('cancel', 'Stop and return'))
    const current = trial
    function advance() {
      if (!el.open || trial !== current) return
      current.step(18)
      if (current.done) return results()
      q('progress').value = current.elapsed
      q('[role=status]').textContent =
        number(current.elapsed) + ' / ' + number(current.duration) + ' hours in each branch'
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
    const id = e.target.closest('button')?.dataset.fork
    if (id === 'cancel') dismiss()
    if (id === 'start') run()
    if ((id === 'a' || id === 'b') && trial?.done)
      accept(trial.branches[id === 'a' ? 0 : 1], 'Continuing branch ' + id.toUpperCase())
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
