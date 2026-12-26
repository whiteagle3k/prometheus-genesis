import { translate as tr, language, bindLabels } from './i18n.js'
import {
  choices,
  gameChoices,
  durationsFor,
  census,
  restriction,
  commitDecision,
  balance,
} from './experiments.js'
import { rewards, rewardPeriod, cycle, capacity } from './rewards.js'
import { fates, price } from './heroes.js'
import { html } from './names.js'
import { study, csv, pairCounts, pairedStats } from './study.js'
import { DAY, YEAR, yearHours, season } from './species.js'
import { zoneFor } from './scenarios.js'
import {trials,policies,eligible,interventions} from './inventionTrial.js'
const technologyMetrics={attempts:'Workshop attempts',prototypes:'Prototypes acquired',applications:'Uses of the prototype'}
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
  hungryDays: 'Camp-days with severe hunger',
  campDays: 'Camp-days observed',
  meat: 'Meat delivered',
}
const period = (w, i) =>
  ['One day', w.yearDays ? 'One quarter' : 'One season', 'One year', 'Five years'][i]
const number = (n) => n.toLocaleString(language)
const metricName = (k, w) =>
  tr(metrics[k]??technologyMetrics[k]) + (w.nutrition && ['food', 'meat'].includes(k) ? ' · kcal' : '')
function graph(pair, duration, metric, w) {
  const rows = pair.samples.map((row) => row.values),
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
    tr('{0} over time', metricName(metric, w)) +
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
    tr(period(w, durationsFor(w).indexOf(duration))) +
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
      const hit = t.origin.income?.[cycle(id, w.time, w)]
      const got = hit && hit.at <= w.time
      return (
        '<div class="payout"><span>' +
        tr(r.name) +
        '<small>' +
        (got
          ? tr(
              'Available again · {0}',
              stamp(hit.at - (hit.at % rewardPeriod(id, w)) + rewardPeriod(id, w)),
            )
          : tr(r.period === YEAR ? 'Each year' : w.yearDays ? 'Each quarter' : 'Each season')) +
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
  let source, trial, game, batch, example
  const btn = (id, label, cls = '') =>
    '<button data-fork="' + id + '" class="' + cls + '">' + label + '</button>'
  const footer = (buttons) => '<div class="forkActions">' + buttons + '</div>'
  const heading = (title) =>
    '<div class="forkTop"><strong>' +
    (game ? tr('Challenge') + ' · ◆ ' + balance(source) + ' / ' + capacity : tr('Sandbox · A/B')) +
    '</strong><span>' +
    stamp(source.current.time) +
    '</span>' +
    '<button data-fork="close" aria-label="' +
    tr('Close') +
    '">×</button>' +
    '</div><h2 id="forkTitle">' +
    title +
    '</h2>'
  function setup() {
    const w = source.current,
      c = census(w),
      active = w.conditions
    const locked = game ? restriction(source) : ''
    el.innerHTML =
      heading(
        game
          ? tr('Make a decision')
          : example
            ? tr('Can better storage reduce hunger?')
            : tr('Try two futures'),
      ) +
      (example
        ? '<p class="studyQuestion">' +
          tr(
            'Six camps · Seed 1131. Halve spoilage at the cost of 20% less spring water. Count camp-days with severe hunger and compare the first pair with all five.',
          ) +
          '</p>'
        : '') +
      '<div class="forkStats">' +
      ['people', 'hungry', 'food', 'water']
        .map((k) => '<div><b>' + number(c[k]) + '</b><small>' + metricName(k, w) + '</small></div>')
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
              ['lean', 'rich', ...gameChoices, 'storage', 'refill', 'identical',...trials.map(r=>r.id+'-supplied')]
                .map((id) => '<option value="' + id + '">' + choices[id].name + '</option>')
                .join('') +
              '</select></label><label id="policyField" hidden>'+tr('Invention rule')+
              '<select id="inventionPolicy">'+Object.entries(policies).map(([v,n])=>'<option value="'+v+'">'+tr(n)+'</option>').join('')+
              '</select></label><div id="effects"></div>') +
          (game
            ? '<small>Committing spends one crystal. The decision stays with this game even if you reload an earlier save.</small>'
            : '<label>Compare after<select id="duration">' +
              durationsFor(w)
                .map(
                  (v, i) =>
                    '<option value="' +
                    v +
                    '" ' +
                    (v === yearHours(w) ? 'selected' : '') +
                    '>' +
                    period(w, i) +
                    '</option>',
                )
                .join('') +
              '</select></label><label>' +
              tr('Matched pairs') +
              '<select id="pairs">' +
              pairCounts.map((n) => '<option>' + n + '</option>').join('') +
              '</select></label>' +
              '<small>' +
              tr(
                'Pair 1 continues the current world. Extra pairs vary future random draws from the same starting state.',
              ) +
              '</small>')) +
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
      const duration = q('#duration')
      const policy=q('#inventionPolicy')
      policy.value='supplied'
      duration.onchange = select.onchange = policy.onchange = () => {
        const choice = choices[select.value]
        const notices = [tr(choice.text)]
        q('#policyField').hidden=!choice.technology
        if(choice.technology){
          const row=trials.find(r=>r.id===choice.technology)
          if(policy.value==='supplied')notices.push(tr('Imagined trial. Each occupied camp gets one working prototype for a year.'))
          else if(!eligible(w,row,policy.value))notices.push(tr('Too early on this island. The date rule blocks trials for now.'))
          else notices.push(tr('Local craft skills, wood and a successful trial are required.')+' '+row.trial.map(s=>tr(s)).join(' + '))
        }
        if (choice.water && !w.springs.length)
          notices.push(tr('No springs here. Changing refill has no effect.'))
        if (choice.growth) {
          let grows = false
          const end = w.time + Math.min(+duration.value, yearHours(w))
          for (let time = w.time + DAY - (w.time % DAY); time <= end; time += DAY)
            if (zoneFor(w).growth[season({ time, yearDays: w.yearDays })]) grows = true
          if (!grows)
            notices.push(
              tr('Plants do not grow during this interval. A growth multiplier has no effect.'),
            )
        }
        if (example) {
          const sample =
            select.value === 'dry' &&
            Number(duration.value) === yearHours(w) &&
            q('#pairs').value === '5'
          q('.studyQuestion').hidden = !sample
          q('#forkTitle').textContent = tr(
            sample ? 'Can better storage reduce hunger?' : 'Try two futures',
          )
        }
        q('#effects').textContent = notices.join(' ')
      }
      if (example) {
        q('#pairs').onchange = select.onchange
        select.value = 'dry'
        q('#pairs').value = '5'
      }
      select.onchange()
    }
  }
  function results() {
    const { branches, id } = trial
    const keys=Object.keys(metrics)
    if(interventions[id])keys.push(...Object.keys(technologyMetrics))
    let selected = 0
    const row = (k) => {
      const [a, b] = batch.pairs[selected].samples.at(-1).values.map((v) => v[k])
      return (
        '<tr><td>' +
        metricName(k, source.current) +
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
      '<label><span><b data-pair-label></b>' +
      ' · ' +
      tr('Trend') +
      '</span><select id="metric">' +
      keys
        .map((k) => '<option value="' + k + '">' + metricName(k, source.current) + '</option>')
        .join('') +
      '</select></label><div id="trend"></div>' +
      '<div id="pairSummary"></div>' +
      '<div class="studyTools"><b><span data-pair-label></span>' +
      ' · ' +
      tr('World seed') +
      ' ' +
      source.current.origin +
      '</b>' +
      btn('csv', '↓ CSV') +
      btn('json', '↓ JSON') +
      '</div>' +
      '<table><thead><tr><th>' +
      stamp(branches[0].current.time) +
      '</th><th>A</th><th>B</th><th>B − A</th></tr></thead><tbody>' +
      '</tbody></table>' +
      '<small>' +
      tr(
        'Births through meat delivered are interval totals. Other values show the final hour. Each occupied camp counts once per day.',
      ) +
      ' ' +
      tr('Only pair 1 can be kept. These outcomes apply to this starting state.') +
      ' ' +
      tr('JSON includes the full world and names.') +
      ' ' +
      tr(
        source.current.climate
          ? 'All pairs use the same weather sequence.'
          : 'Weather can diverge after decisions change.',
      ) +
      '</small>' +
      '<p>Keeping a branch replaces the future after the fork. Return to keep your entire original timeline.</p>' +
      footer(
        btn('cancel', tr('Return to fork')) +
          btn('a', tr('Keep A'), 'pathA') +
          btn('b', tr('Keep B'), 'pathB') +
          btn('primary', tr('Back to pair 1')),
      )
    bindLabels(el)
    const metric = q('#metric')
    metric.onchange = () => {
      const pair = batch.pairs[selected]
      const [a, b] = pair.samples.at(-1).values
      for (const label of el.querySelectorAll('[data-pair-label]'))
        label.textContent = tr('Pair {0}', selected + 1)
      q('tbody').innerHTML = keys.map(row).join('')
      for (const id of ['a', 'b']) q('[data-fork=' + id + ']').hidden = selected !== 0
      q('[data-fork=primary]').hidden = selected === 0
      q('#trend').innerHTML =
        (interventions[id]?'<p>'+tr(policies[interventions[id].policy])+' · '+
          (b.applications?tr('Uses of the prototype')+' '+number(b.applications):
            tr('No uses recorded. Try a longer run or check the invention rule.'))+'</p>':'')+
        graph(pair, trial.duration, metric.value, source.current) +
        '<div class="studyReading"><b class="pathA">A　' +
        number(a[metric.value]) +
        '</b><b class="pathB">B　' +
        number(b[metric.value]) +
        '</b></div>'
      const r = pairedStats(batch.pairs, metric.value)
      const signed = (v) => (v > 0 ? '+' : '') + number(v)
      q('#pairSummary').innerHTML =
        batch.count === 1
          ? ''
          : `<section class="pairSpread">
        <b>${batch.count} × A/B · ${tr('Median B − A')} · ${signed(r.median)}</b>
        <span>${tr('Range')} ${signed(r.low)} … ${signed(r.high)}</span>
        <div class="studyMarks">${batch.pairs
          .map((pair, i) => {
            const [a, b] = pair.samples.at(-1).values
            const d = b[metric.value] - a[metric.value]
            return (
              '<button data-pair="' +
              i +
              '" aria-pressed="' +
              (i === selected) +
              '" class="' +
              (d < 0 ? 'negative' : d > 0 ? 'positive' : 'equal') +
              '"><small>#' +
              (i + 1) +
              '</small>' +
              signed(d) +
              '</button>'
            )
          })
          .join('')}</div>
        <small>${tr('B lower {0} · Equal {1} · Higher {2}', r.lower, r.same, r.higher)} · ${tr('Select a pair to inspect it.')}</small>
        </section>`
    }
    function selectPair(i) {
      selected = i
      metric.onchange()
      q('[data-pair="' + selected + '"]').focus({ preventScroll: true })
    }
    q('#pairSummary').onclick = (e) => {
      const mark = e.target.closest('button[data-pair]')
      if (mark) selectPair(Number(mark.dataset.pair))
    }
    q('[data-fork=primary]').onclick = () => selectPair(0)
    if(interventions[id])metric.value='applications'
    if (example && ['dry', 'storage', 'refill'].includes(trial.id)) metric.value = 'hungryDays'
    metric.onchange()
    el.scrollTop = 0
    q('[data-fork=cancel]').focus({ preventScroll: true })
  }
  function run() {
    const selection = q(game ? 'input:checked' : '#intervention').value
    const id=interventions[selection]?interventions[selection].technology+'-'+q('#inventionPolicy').value:selection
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
    const duration=+q('#duration').value,count=+q('#pairs').value
    batch=source.study?source.study(id,duration,count):study(source,id,duration,count)
    trial = batch.primary
    el.innerHTML =
      heading(tr('Running both branches')) +
      '<progress max="' +
      trial.duration * batch.count +
      '" value="0"></progress><p role="status"></p>' +
      footer(btn('cancel', tr('Stop and return')))
    const current = batch
    async function advance() {
      if (!el.open || batch !== current) return
      if(source.study)await current.step()
      else current.step(18)
      if (!el.open || batch !== current) return
      if (current.done) return results()
      q('progress').value = current.elapsed
      q('[role=status]').textContent =
        tr('Pair {0} of {1}', Math.min(current.count, current.pairs.length + 1), current.count) +
        ' · ' +
        number(current.elapsed) +
        ' / ' +
        number(trial.duration * current.count) +
        ' ' +
        tr('hours in each branch')
      requestAnimationFrame(advance)
    }
    advance()
  }
  function dismiss() {
    batch = trial = source = null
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
  el.onclick = async (e) => {
    // Close first so the shared replay handler can focus the earner.
    if (e.target.closest('button.credit')) return dismiss()
    const id = e.target.closest('button')?.dataset.fork
    if (id === 'cancel' || id === 'close') dismiss()
    if (id === 'start') run()
    if ((id === 'csv' || id === 'json') && batch?.done) {
      const record = batch.record(),
        link = document.createElement('a')
      const data = id === 'csv' ? csv(record) : JSON.stringify(record)
      link.href = URL.createObjectURL(
        new Blob([data], { type: id === 'csv' ? 'text/csv' : 'application/json' }),
      )
      link.download =
        'evosim-' +
        record.world.origin +
        '-' +
        trial.start +
        '-' +
        trial.id +
        '-' +
        trial.duration +
        'h-' +
        record.count +
        '.' +
        id
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 10000)
    }
    if ((id === 'a' || id === 'b') && batch?.done){
      const index=id==='a'?0:1
      if(batch.keep){
        for(const button of el.querySelectorAll('button'))button.disabled=true
        el.oncancel=e=>e.preventDefault()
      }
      const next=batch.keep?await batch.keep(index):trial.branches[index]
      el.oncancel=e=>{e.preventDefault();dismiss()}
      accept(next,tr('Continuing branch')+' '+id.toUpperCase())
    }
  }
  return {
    get open() {
      return el.open
    },
    show(t, preset = false, intervention) {
      example = preset && !t.origin.gameId
      source = t
      game = !!t.origin.gameId
      setup()
      if(!game && Object.hasOwn(interventions,intervention)){
        const {technology,policy}=interventions[intervention]
        q('#intervention').value=technology+'-supplied'
        q('#inventionPolicy').value=policy
        q('#duration').value=DAY
        q('#intervention').onchange()
        // Story links start with a single day. Keep the full lab one tap away.
        const stats=q('.forkStats')
        const more=document.createElement('details')
        more.innerHTML='<summary>'+tr('Starting supplies and extra pairs')+'</summary>'
        const pairs=q('#pairs').closest('label')
        q('.forkActions').after(more)
        more.append(stats,pairs,pairs.nextElementSibling)
        q('#forkTitle').textContent=tr('What will change in one day?')
        const duration=q('#duration')
        duration.addEventListener('change',()=>{
          q('#forkTitle').textContent=tr(duration.value==DAY?'What will change in one day?':'Try two futures')
        })
      }
      el.showModal()
      el.scrollTop = 0
    },
  }
}
