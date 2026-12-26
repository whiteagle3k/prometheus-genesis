import { translate as tr, bindLabels } from './i18n.js'
import { DAY, yearHours } from './species.js'
import { shiftMonth } from './chronicle.js'
import { clamp } from './island.js'

// Internal speed 1 advances a model hour in three seconds.
const rates = (w) => [1 / 3600, 1 / 60, 1, DAY, yearHours(w), 5 * yearHours(w)]
export const realTime = 3 * rates()[0]
// Keep saved playback rates in model hours. UI multipliers always refer
// to one simulated second per second on the wall clock.
export const quickRates = [1,5,60,1200,120000,1200000]
export const playbackFor = multiplier => multiplier * realTime
export const shortRate = multiplier => (multiplier >= 1e6 ? multiplier/1e6 + 'M' :
  multiplier >= 10000 ? multiplier/1000 + 'k' : multiplier) + '×'
export function speedAt(value, w) {
  const stops = rates(w)
  const pos = clamp(value, 0, 500) / 100,
    i = Math.min(4, Math.floor(pos))
  return 3 * stops[i] * (stops[i + 1] / stops[i]) ** (pos - i)
}
export function knobAt(speed, w) {
  const stops = rates(w)
  const h = clamp(speed / 3, stops[0], stops[5])
  const i = stops.findIndex((v) => v >= h)
  if (i === 0) return 0
  return Math.round(100 * (i - 1 + Math.log(h / stops[i - 1]) / Math.log(stops[i] / stops[i - 1])))
}
export function rate(hours, w) {
  const YEAR = yearHours(w)
  const [u, label] =
    hours >= YEAR
      ? [YEAR, 'yr']
      : hours >= DAY
        ? [DAY, 'd']
        : hours >= 1
          ? [1, 'h']
          : hours >= 1 / 60
            ? [1 / 60, 'min']
            : [1 / 3600, 's']
  return Number((hours / u).toFixed(2)) + ' ' + tr(label + '/s')
}
export function findActivity(w, action) {
  return w.people.find(
    (p) =>
      !p.died &&
      (action === 'cargo'
        ? p.load && p.action === 'home'
        : p.action === action && p.work?.at === w.time && p.work.action === action),
  )
}
export function interval(start, end, at, span) {
  const size = Math.min(end - start, span)
  const left = clamp(Math.round(at - size / 2), start, end - size)
  return [left, left + size]
}
// Birth and death times form an exact, small index. Scanning the plot never
// touches live state, the RNG or the latest autosave.
export function census(w) {
  const events = []
  for (const p of w.people) {
    events.push([p.born, 1])
    if (p.died != null) events.push([p.died, -1])
  }
  events.sort((a, b) => a[0] - b[0])
  let n = 0
  for (const e of events) e[1] = n += e[1]
  return (hour) => {
    let lo = 0,
      hi = events.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (events[mid][0] <= hour) lo = mid + 1
      else hi = mid
    }
    return lo ? events[lo - 1][1] : 0
  }
}
export function timeZoom(el, api) {
  const q = (s) => el.querySelector(s)
  el.innerHTML = `<div class="zoomHead"><b>Time zoom</b><output id="actual"></output><button aria-label="Close time zoom" data-zoom="close">×</button></div>
  <div class="zoomRow calendarSteps"><span>Jump</span>
    <button data-a="month:-12">−1 yr</button><button data-a="month:-3">−3 mo</button>
    <button data-a="month:3">+3 mo</button><button data-a="month:12">+1 yr</button></div>
  <div class="zoomHead"><span>Target speed</span><strong id="rate"></strong></div>
  <input id="rateKnob" type="range" min="0" max="500" step="1" aria-label="Playback speed">
  <div class="zoomRow">${['Real time', '1 min', '1 hour', '1 day', '1 year', '5 years'].map((s, i) => '<button data-zoom="rate" value="' + i * 100 + '">' + s + '</button>').join('')}</div>
  <div class="zoomRow activity"><span>Follow next</span><button data-zoom="hunt">Hunt</button><button data-zoom="wood">Firewood</button><button data-zoom="cargo">Delivery</button></div>
  <label class="showTasks"><input type="checkbox" id="showTasks"> Show activities on the map</label>
  <div class="zoomHead"><b>Recorded population</b><output id="populationAt"></output></div>
  <div id="trace"><svg viewBox="0 0 400 48" preserveAspectRatio="none"><path fill="#66d1b51c" stroke="#76d1b7" stroke-width="1.5"/><path stroke="#ffcd87" stroke-width="1.6"/></svg><input aria-label="Preview recorded hour" id="previewHour" type="range" step="1"></div>
  <div class="zoomHead"><span id="fromDate"></span><strong id="traceDate"></strong><span id="toDate"></span></div>
  <div class="zoomRow"><button data-zoom="scan">Scan</button><button data-zoom="all">All</button><button data-zoom="year">Year</button><button data-zoom="month">Month</button><button data-zoom="day">Day</button><button data-zoom="inspect">Open hour</button></div>`
  const labelZoom = bindLabels(el)
  const knob = q('#rateKnob'),
    slider = q('#previewHour')
  let timeline,
    at = null,
    span = Infinity,
    scanning = false,
    left,
    right,
    lastKey,
    headcount,
    cache,
    stamp,
    base
  function reset() {
    timeline = api.timeline()
    at = null
    scanning = false
    span = Infinity
    lastKey = cache = null
    stamp = performance.now()
    base = api.now()
    q('#actual').textContent = ''
  }
  const monthSpan = () => timeline.latest.time - shiftMonth(timeline.latest,timeline.latest.time,-1)
  function chart() {
    const world = timeline.latest,
      YEAR = yearHours(world),
      start = timeline.start,
      end = world.time
    const hour = at == null ? timeline.target : clamp(Math.round(at), start, end)
    if (cache !== end) {
      headcount = census(world)
      cache = end
    }
    const size = Math.min(end - start, span)
    if (
      lastKey == null ||
      hour < left ||
      hour > right ||
      right - left !== size ||
      (at == null && hour === end)
    ) {
      ;[left, right] = interval(start, end, hour, span)
    }
    const key = [left, right, end].join()
    if (lastKey !== key) {
      lastKey = key
      const samples = Array.from({ length: 201 }, (_, i) =>
        headcount(left + Math.round(((right - left) * i) / 200)),
      )
      const scale = 38 / Math.max(1, ...samples)
      const graph = samples.map((n, i) => [i * 2, 44 - n * scale].join(',')).join(' ')
      q('#trace path').setAttribute('d', 'M0,50 L' + graph + ' L400,50')
      const marks = world.movements.filter(
        (m) => m.kind === 'founding' && m.at >= left && m.at <= right,
      )
      q('#trace path+path').setAttribute(
        'd',
        marks.map((m) => 'M' + (400 * (m.at - left)) / Math.max(1, right - left) + ',0v9').join(' '),
      )
      slider.min = left
      slider.max = right
      slider.disabled = end === start
      const short = (t) =>
        span === DAY
          ? api.hour(t)
          : end - start < YEAR || span <= YEAR
            ? tr('Day {0}', (Math.floor(t / DAY) % (YEAR / DAY)) + 1)
            : tr('Year {0}', Math.floor(t / YEAR) + 1)
      q('#fromDate').textContent = short(left)
      q('#toDate').textContent = short(right)
      for (const b of el.querySelectorAll('[data-zoom="day"],[data-zoom="month"],[data-zoom="year"],[data-zoom="all"]'))
        b.setAttribute(
          'aria-pressed',
          String({ day: DAY, month: monthSpan(), year: YEAR, all: Infinity }[b.dataset.zoom] === span),
        )
    }
    slider.value = hour
    slider.style.setProperty('--pos', (100 * (hour - left)) / Math.max(1, right - left) + '%')
    q('#populationAt').textContent = tr('{0} people', headcount(hour))
    q('#traceDate').textContent = api.date(hour) + ' · ' + api.hour(hour)
    q('[data-zoom=scan]').disabled = start === end
    q('[data-zoom=scan]').textContent = tr(scanning ? 'Stop' : 'Scan')
    q('[data-zoom=inspect]').disabled = !!timeline.pending
  }
  function sync() {
    if (el.hidden) return
    if (timeline !== api.timeline()) reset()
    const speed = api.speed()
    knob.value = knobAt(speed, timeline.latest)
    q('#rate').textContent =
      speed === realTime ? tr('Real time · 1 s/s') : rate(speed / 3, timeline.latest)
    knob.setAttribute('aria-valuetext', q('#rate').textContent)
    chart()
  }
  function choose(n) {
    scanning = false
    at = null
    api.set(speedAt(n, timeline.latest))
    stamp = performance.now()
    base = api.now()
    q('#actual').textContent = ''
    sync()
  }
  function close() {
    el.hidden = true
    scanning = false
    api.button.setAttribute('aria-expanded', 'false')
  }
  slider.oninput = () => {
    scanning = false
    at = slider.valueAsNumber
    api.pause()
    chart()
  }
  knob.oninput = () => choose(knob.valueAsNumber)
  knob.onwheel = (e) => {
    e.preventDefault()
    choose(knob.valueAsNumber + (e.deltaY < 0 ? 8 : -8))
  }
  el.onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    const k = b.dataset.zoom
    if (!k) return
    if (k === 'close') return close()
    if (k === 'rate') return choose(+b.value)
    if (['hunt', 'wood', 'cargo'].includes(k)) {
      close()
      api.watch(k)
      return
    }
    if (k === 'inspect') {
      const hour = slider.valueAsNumber
      close()
      api.inspect(hour)
      return
    }
    if (k === 'scan') {
      api.pause()
      scanning = !scanning
      if (scanning) at = slider.valueAsNumber >= right ? left : slider.valueAsNumber
    } else {
      scanning = false
      span = { all: Infinity, year: yearHours(timeline.latest), month: monthSpan(), day: DAY }[k]
      lastKey = null
    }
    chart()
  }
  return {
    close,
    relabel() {
      labelZoom()
      lastKey = null
      q('#actual').textContent = ''
      sync()
    },
    toggle() {
      if (!el.hidden) return close()
      el.hidden = false
      api.button.setAttribute('aria-expanded', 'true')
      reset()
      sync()
    },
    sync,
    update(now, dt) {
      if (el.hidden) return
      if (timeline !== api.timeline()) reset()
      if (scanning) {
        const YEAR = yearHours(timeline.latest)
        const scanRate = span === DAY ? 2 : span === YEAR ? YEAR / 8 : 5 * YEAR
        at = Math.min(right, at + dt * Math.min(scanRate, Math.max(1, (right - left) / 2)))
        if (at >= right) scanning = false
        chart()
      }
      if (now - stamp >= 600) {
        const h = api.now()
        q('#actual').textContent = api.paused()
          ? tr('Paused')
          : tr('Actual') + ' · ' + rate((Math.abs(h - base) * 1000) / (now - stamp), timeline.latest)
        base = h
        stamp = now
        chart()
      }
    },
  }
}
