import { relations, grievance } from './encounters.js'
import { Timeline } from './timeline.js'
import { ecologyPanels } from './ecologyPanel.js'
import { regionalRun, regionalPanel, scenarios } from './region.js'
let regionIndex = 0,
  localNetwork = false,
  regionSeed,
  curves
function region() {
  if (regionSeed !== w.origin) {
    regionSeed = w.origin
    curves = scenarios.map((s) => regionalRun(regionSeed, { ...s, local: localNetwork }))
  }
  return regionalPanel(curves[regionIndex], regionIndex, regionSeed, localNetwork, {
    tabs,
    line,
    sub,
    para,
    pack,
  })
}
let pauseOnAttack = false,
  pauseOnPredator = false
let ecoTab = 0,
  animalId = null,
  kind = 0
import { create, familyStats, DAY, YEAR, age, actions, seasons, season, beasts } from './world.js'
import { view } from './view.js'
import { camps, clamp, dist } from './island.js'
import { icon, logo, face } from './icons.js'
const $ = (s) => document.querySelector(s),
  hud = $('#hud'),
  panel = $('#panel')
const speeds = [0.25, 1, 5, 25, 100, 1000]
let bookTab = 0,
  campTab = 0
let timeline = Timeline.fresh(create()),
  w = timeline.current,
  reverse = false,
  jumpPerson = null,
  speed = 1,
  paused = false,
  mode = '',
  selected = null,
  tribe = 0,
  tab = 0,
  acc = 0,
  clock = 0,
  toastTimer,
  confirm = ''
const btn = (a, t, content, cls = '') =>
  `<button class="${cls}" data-a="${a}" title="${t}" aria-label="${t}">${content}</button>`
const tool = (a, t, i = a) => btn(a, t, icon(i), 'tool')
const two = (n) => String(n).padStart(2, '0')
const date = (n) => 'Year ' + (1 + Math.floor(n / YEAR)) + ' · Day ' + (1 + Math.floor((n % YEAR) / 24))
const hour = (n) => two(Math.floor(n % 24)) + ':' + two(Math.floor((n % 1) * 60))
const line = (t, n) => '<div class="line"><span>' + t + '</span><b>' + n + '</b></div>'
const sub = (t) => '<h3>' + t + '</h3>'
const para = (t) => '<p>' + t + '</p>'
const empty = para('No observations yet')
const color = (i) => camps[i]?.color || '#e3c88a'
function note(t) {
  const el = $('#notice')
  el.textContent = t
  el.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800)
}
hud.innerHTML = `
<header><button id="brand" data-a="home" title="Island view">${logo}<span>GENESIS<small>LATE PLEISTOCENE</small></span></button>
<div id="calendar" class="glass"></div>
<nav class="glass">${tool('people', 'Island population')}${tool('ecology', 'Resources and wildlife', 'paw')}${tool('book', 'Island chronicle')}${tool('save', 'World snapshots')}${tool('help', 'Field guide')}</nav></header>
${camps.map((c, i) => `<button class="marker" id="camp${i}" style="--c:${c.color}" data-a="camp:${i}"><strong>${icon('camp' + i, 25)}</strong><span>${c.name}</span><b>15</b></button>`).join('')}
<div id="chronicle"><button class="caption" data-a="book">${icon('book', 17)} Chronicle ${icon('next', 13)}</button><div id="recent"></div></div>
<div id="playback" class="glass">
<div id="timeline">
${btn('yesterday', 'Back one day · Shift + ←', '−1d')}
<input id="seek" type="range" min="8" max="8" step="1" value="8" aria-label="Island timeline">
${btn('tomorrow', 'Forward one day · Shift + →', '+1d')}
${btn('latest', 'Return to the latest hour · End', 'Latest')}
</div>
<output id="replay" hidden></output>
<div id="transport">${tool('previous', 'Back one hour · ←')}${tool('reverse', 'Play backwards · R')}<button data-a="pause" id="pause"></button>${speeds.map((s) => btn('speed:' + s, 'Speed ×' + s, (s === 0.25 ? '¼' : s) + '×')).join('')}${tool('step', 'Advance one hour · →')}</div></div>
<div id="tools">
<button id="compass" data-a="north" title="Face north"><svg width="60" height="60" viewBox="0 0 64 64"><circle cx="32" cy="32" r="23" fill="#101b25a6" stroke="#fff1c574" stroke-dasharray="1 3"/><path fill="#f3d9a1" d="M32 12l6 23-6-4-6 4Z"/><path fill="#c6d1d1" d="M32 52l6-17-6 4-6-4Z"/><text x="32" y="9" font-size="10" text-anchor="middle" fill="#fff1c5">N</text></svg></button>
<div class="glass">${tool('region', 'Regional history · 5,000 years', 'layer')}${tool('home', 'Island view · Esc')}${tool('plus', 'Zoom in')}${tool('minus', 'Zoom out')}</div></div>
<div id="follow"></div>`
let v
try {
  v = view($('#world'), select, () => {})
} catch (e) {
  hud.innerHTML =
    '<div class="error">Genesis requires WebGL 2. Try Chrome with hardware acceleration enabled.</div>'
  throw e
}
const slider = $('#seek')
const transport = (name) => $('#playback [data-a="' + name + '"]')
function updateTimeline() {
  const target = timeline.target,
    end = timeline.latest.time,
    start = timeline.start
  slider.min = start
  slider.max = end
  slider.value = target
  slider.disabled = start === end
  const percent = end === start ? 100 : (100 * (target - start)) / (end - start)
  slider.style.setProperty('--pos', percent + '%')
  const stamp = date(target) + ' · ' + hour(target)
  slider.setAttribute('aria-valuetext', stamp)
  transport('yesterday').disabled = transport('previous').disabled = target <= start
  transport('reverse').disabled = target <= start && !reverse
  transport('tomorrow').disabled = target >= end
  transport('latest').disabled = !timeline.reviewing && !timeline.pending
  transport('reverse').setAttribute('aria-pressed', String(reverse))
  const status = $('#replay')
  status.hidden = !reverse && !timeline.reviewing && !timeline.pending
  if (status.hidden) status.textContent = ''
  const pending = timeline.pending
  if (pending && !reverse) {
    const percent = Math.floor(
      (100 * (pending.world.time - pending.from)) / Math.max(1, pending.target - pending.from),
    )
    status.textContent = 'Seeking ' + percent + '% · ' + stamp
  } else if (!status.hidden) {
    const hours = end - target
    status.textContent =
      (reverse ? 'Rewinding' : 'Replay') +
      ' · ' +
      (hours >= DAY ? Math.floor(hours / DAY) + 'd ' : '') +
      (hours % DAY) +
      'h behind'
  }
}
function seek(time, id = null) {
  paused = true
  reverse = false
  jumpPerson = id
  acc = 0
  timeline.seek(time)
  finishSeek()
}
function finishSeek() {
  if (!timeline.rebuild()) {
    controls()
    return
  }
  w = timeline.current
  v.before(w)
  if (w.time === timeline.start) {
    paused = true
    reverse = false
    acc = 0
  }
  if (jumpPerson != null) {
    const actor = w.people[jumpPerson] || w.people[timeline.latest.people[jumpPerson]?.parents[0]]
    if (actor) select(actor.id)
  }
  jumpPerson = null
  confirm = ''
  controls()
  update(true)
  refresh()
}
slider.addEventListener('input', () => seek(Number(slider.value)))
function controls() {
  updateTimeline()
  const pause = $('#pause')
  pause.innerHTML =
    paused && !timeline.pending
      ? '<svg width="20" height="20" viewBox="0 0 24 24"><path fill="currentColor" d="M6 3l14 9-14 9Z"/></svg>'
      : '<svg width="20" height="20" viewBox="0 0 24 24"><path fill="currentColor" d="M5 4h5v16H5zm9 0h5v16h-5z"/></svg>'
  pause.title = timeline.pending ? 'Cancel seek · Space' : paused ? 'Resume · Space' : 'Pause · Space'
  pause.setAttribute('aria-label', pause.title)
  document
    .querySelectorAll('#playback button,nav button,#tools button')
    .forEach((b) =>
      b.classList.toggle(
        'active',
        (b.dataset.a === 'reverse' && reverse) ||
          b.dataset.a === 'speed:' + speed ||
          b.dataset.a === mode,
      ),
    )
}
function observeAnimal(animal, k) {
  kind = k
  animalId = animal?.uid
  openPanel('animal')
  if (animal) v.focus(animal, true)
  else v.home()
}
function select(id) {
  if (typeof id === 'string') {
    const animal = w.animals.find((b) => !b.dead && 'wild:' + b.uid === id)
    if (animal) observeAnimal(animal, animal.kind)
    return
  }
  const p = w.people[id]
  if (!p) return
  selected = id
  tribe = p.tribe
  tab = 0
  v.focus(p, !p.died)
  openPanel('person')
}
function openPanel(next) {
  if (next !== 'person') {
    v.release()
    selected = null
  }
  mode = next
  confirm = ''
  panel.hidden = !mode
  panel.scrollTop = 0
  document.body.classList.toggle('open', !!mode)
  controls()
  refresh()
}
function events(list, full) {
  return list
    .map((e) => {
      const jump = full && e.at > timeline.start
      const row = `<button class="event" data-a="${e.id != null ? 'person:' + e.id : e.tribe != null ? 'camp:' + e.tribe : 'book'}" style="--c:${color(e.tribe)}"><i></i><time>${full ? date(e.at) + ' · ' : ''}${hour(e.at)}</time><span>${e.text}</span></button>`
      return jump
        ? '<div class="logged">' +
            row +
            btn(
              'before:' + e.at + ':' + (e.id ?? ''),
              'Replay from one hour before this event',
              icon('rewind', 17),
              'jump',
            ) +
            '</div>'
        : row
    })
    .join('')
}
const personRow = (p, label = '') =>
  `<button class="person" data-a="person:${p.id}" style="--c:${color(p.tribe)}">${face(p, age(w, p))}<span>${p.name}<small>${label || actions[p.action]}</small></span><em>${age(w, p)} yr</em>${icon('next', 16)}</button>`
const tabs = (items, pos, key) =>
  '<div class="tabs">' +
  items.map((t, i) => btn(key + ':' + i, t, t, pos === i ? 'active' : '')).join('') +
  '</div>'
function gauge(t, value, col) {
  return (
    line(t, Math.round(value) + '%') +
    `<div class="bar"><i style="width:${clamp(value, 0, 100)}%;background:${col}"></i></div>`
  )
}
function pack(entries) {
  return (
    '<div class="pack">' +
    entries.map(([a, b]) => '<div><b>' + b + '</b><small>' + a + '</small></div>').join('') +
    '</div>'
  )
}
function person() {
  const p = w.people[selected]
  if (!p)
    return (
      para('This person has not been born yet.') +
      btn('latest', 'Return to the latest hour', 'Return to latest', 'wide')
    )
  const m = p.mood
  const mood = p.ill
    ? 'Fever'
    : m.arousal > 0.8
      ? 'Anxious'
      : m.valence < -0.18
        ? 'Distressed'
        : m.valence > 0.22
          ? 'Happy'
          : 'Calm'
  const clash = w.relations?.history.find(
    (e) =>
      e.at === w.time &&
      (e.type === 'external' || e.type === 'internal') &&
      (e.id === p.id || e.peer === p.id),
  )
  const opponent = clash ? w.people[clash.id === p.id ? clash.peer : clash.id] : null
  const top =
    `<div class="profile" style="--c:${color(p.tribe)}">${face(p, age(w, p))}<div><h2>${p.name}</h2><small>${camps[p.tribe].name} · ${age(w, p)} yr · ${p.sex ? 'F' : 'M'}</small></div></div>` +
    '<div class="focus">' +
    actions[p.action] +
    (p.died ? '' : ' · ' + mood) +
    '<small>' +
    p.reason +
    '</small></div>' +
    (opponent ? personRow(opponent, 'Other participant · ' + camps[opponent.tribe].name) : '') +
    tabs(['Vitals', 'Memory', 'Kinship'], tab, 'tab')
  if (tab === 1)
    return (
      top +
      sub('Emotional state') +
      gauge('Anger', 100 * (p.anger || 0), '#e79878') +
      gauge('Fear', 100 * (p.fear || 0), '#b6a3dd') +
      sub('Remembered harm') +
      (Object.keys(p.grudges || {})
        .filter((id) => grievance(w, p, w.people[id]) > 0)
        .map((id) =>
          personRow(
            w.people[id],
            'Resentment · ' + Math.round(100 * grievance(w, p, w.people[id])) + '%',
          ),
        )
        .join('') || para('No active grievances.')) +
      sub('Learned signals') +
      (Object.entries(p.words)
        .map(([k, v]) => line('“' + v.form + '”', k + ' · ' + v.count))
        .join('') || empty) +
      sub('Recent memories') +
      (p.memory
        .map((e) => '<p><small>' + date(e.at) + ' · ' + hour(e.at) + '</small>' + e.text + '</p>')
        .join('') || empty)
    )
  if (tab === 2) {
    const kids = w.people.filter((a) => a.parents.includes(p.id))
    return (
      top +
      line('Generation', p.generation) +
      sub('Parents') +
      (p.parents.map((i) => personRow(w.people[i])).join('') ||
        para('The founders have no recorded parents.')) +
      sub('Children') +
      (kids.map((k) => personRow(k)).join('') || empty) +
      sub('Closest bonds') +
      (Object.entries(p.bonds)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([id, n]) => personRow(w.people[id], 'Bond strength · ' + Math.min(100, n)))
        .join('') || empty)
    )
  }
  return (
    top +
    gauge('Health', p.hp, '#7fc893') +
    gauge('Fullness', Math.max(0, 100 - p.hunger), '#f1b572') +
    gauge('Hydration', Math.max(0, 100 - p.thirst), '#7cbce0') +
    gauge('Energy', p.energy, '#b6a3dd') +
    (p.due ? para('Expecting a child') : '') +
    sub('Skills') +
    Object.entries({ spear: 'Spear hunting', fire: 'Fire making', gather: 'Foraging' })
      .map(([k, v]) => line(v, Math.round(p.skills[k] * 100) + '%'))
      .join('') +
    line('Neanderthal ancestry', (100 * p.ancestry).toFixed(1) + '%') +
    sub('Personal traits') +
    Object.entries({
      strength: 'Strength',
      learn: 'Learning',
      curious: 'Curiosity',
      empathy: 'Empathy',
      immune: 'Resilience',
      dexterity: 'Dexterity',
    })
      .map(([k, v]) => line(v, Math.round(p.genes[k] * 100)))
      .join('')
  )
}
function culture(members) {
  const usage = new Map()
  for (const p of members)
    for (const [context, word] of Object.entries(p.words)) {
      const key = context + ' · “' + word.form + '”'
      usage.set(key, (usage.get(key) || 0) + 1)
    }
  const rows = Array.from(usage).sort((a, b) => b[1] - a[1])
  return (
    sub('Subsistence skills') +
    line('Spear users', members.filter((p) => p.skills.spear > 0.08).length) +
    line('Fire keepers', members.filter((p) => p.skills.fire > 0.1).length) +
    sub('Signals and speakers') +
    (rows.map(([t, n]) => line(t, n + ' / ' + members.length)).join('') || empty)
  )
}
function tribeView() {
  const family = familyStats(w, tribe)
  const c = w.tribes[tribe],
    members = w.people.filter((p) => p.tribe === tribe && !p.died)
  return (
    tabs(
      camps.map((a) => a.name),
      tribe,
      'camp',
    ) +
    pack([
      ['People', members.length],
      ['Food', Math.floor(c.food)],
      ['Water', Math.floor(c.water)],
    ]) +
    line('Hearth', c.fire > 0 ? 'Burning' : 'Out') +
    line('Firewood', c.wood) +
    line('Living generations', new Set(members.map((p) => p.generation)).size) +
    line('Potential pairs in camp', family.pairs) +
    line(c.lastBirth ? 'Years since last birth' : 'Years without births', family.years.toFixed(1)) +
    tabs(['People', 'Culture'], campTab, 'culture') +
    (campTab
      ? culture(members)
      : sub('Follow a person') +
        (members.map((p) => personRow(p)).join('') || para('The camp is empty.')))
  )
}
function population() {
  const alive = w.people.filter((p) => !p.died)
  const all = w.series.concat([{ n: camps.map((_, i) => alive.filter((p) => p.tribe === i).length) }])
  const max = Math.max(20, ...all.flatMap((a) => a.n))
  return (
    pack([
      ['People', alive.length],
      ['Births', w.counts.births],
      ['Deaths', w.counts.deaths],
    ]) +
    sub('Population by year') +
    `<svg width="100%" viewBox="0 0 300 94" class="chart"><path d="M0 30H300M0 60H300M0 90H300" stroke="#ffffff22"/>${camps.map((c, i) => '<polyline points="' + all.map((a, j) => [(j * 300) / (all.length - 1), 90 - (a.n[i] * 85) / max].join(',')).join(' ') + '" stroke="' + c.color + '" stroke-width="2.5" fill="none"/>').join('')}</svg>` +
    line('Year ' + (1 + Math.floor(w.series[0].at / YEAR)), 'Year ' + (1 + Math.floor(w.time / YEAR))) +
    camps
      .map(
        (c, i) =>
          `<button class="person" style="--c:${c.color}" data-a="camp:${i}">${icon('camp' + i, 25)}<span>${c.name}</span>${all.at(-1).n[i]}${icon('next', 16)}</button>`,
      )
      .join('') +
    btn('region', 'Regional history · 5,000 years', 'Regional history · 5,000 years', 'wide') +
    line('Mixed ancestry', alive.filter((p) => p.ancestry > 0 && p.ancestry < 1).length) +
    sub('Shared knowledge') +
    line('First contact', w.contact ? 'Yes' : 'Not yet') +
    line('Using signals', alive.filter((p) => Object.keys(p.words).length).length) +
    btn('ecology', 'Resources and wildlife', 'Resources and wildlife', 'wide')
  )
}
const prefix = 'genesis-en-v3-'
// Larger manual snapshots go into IndexedDB. Slot 0 remains synchronous on pagehide.
const manual = new Map()
let database,
  ready = false
function prepareSlots() {
  try {
    const open = indexedDB.open('genesis-observer-en-v3', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('snapshots')
    open.onsuccess = () => {
      database = open.result
      const tx = database.transaction('snapshots')
      for (const i of [1, 2, 3]) {
        const get = tx.objectStore('snapshots').get(i)
        get.onsuccess = () => {
          if (get.result) manual.set(i, get.result)
        }
      }
      tx.oncomplete = () => {
        ready = true
        if (mode === 'save') refresh()
      }
      tx.onabort = () => {
        database = null
        ready = true
      }
    }
    open.onerror = () => {
      ready = true
    }
  } catch {
    ready = true
  }
}
prepareSlots()
function save(slot) {
  const snapshot = timeline.snapshot(!!slot)
  if (slot && database) {
    const copy = structuredClone(snapshot)
    const tx = database.transaction('snapshots', 'readwrite')
    tx.objectStore('snapshots').put(copy, slot)
    tx.oncomplete = () => {
      manual.set(slot, copy)
      note('Snapshot saved')
      if (mode === 'save') refresh()
    }
    tx.onabort = () => note('Snapshot failed')
    return false
  }
  try {
    try {
      localStorage.setItem(prefix + slot, JSON.stringify(snapshot))
    } catch (error) {
      if (!snapshot.replayPoint) throw error
      delete snapshot.replayPoint
      localStorage.setItem(prefix + slot, JSON.stringify(snapshot))
    }
    return true
  } catch {
    note('Unable to save. Check the available storage in your browser.')
    return false
  }
}
function read(slot) {
  if (manual.has(slot)) return manual.get(slot)
  try {
    return JSON.parse(localStorage.getItem(prefix + slot))
  } catch {
    return null
  }
}
function saves() {
  if (!ready) return para('Loading snapshots…')
  return (
    para(
      'Snapshots keep the world and its memories in this browser. Load one to resume, or branch to explore another possible future.',
    ) +
    (timeline.reviewing
      ? para('Saving or exporting captures the hour on screen. Autosave keeps the latest hour.')
      : '') +
    btn('export', 'Save world data to a file', 'Export JSON for Prometheus', 'wide') +
    [0, 1, 2, 3]
      .map((i) => {
        const a = read(i)
        return (
          sub(i ? 'Snapshot ' + i : 'Autosave') +
          line(a ? date(a.time) + ' · ' + hour(a.time) : 'Empty', a ? 'Seed ' + a.origin : '') +
          '<div class="tabs">' +
          (a
            ? btn('load:' + i, 'Load', 'Load') +
              btn('branch:' + i, 'Change future random events', 'Branch')
            : '') +
          (i ? btn('store:' + i, 'Save', a ? 'Overwrite' : 'Save') : '') +
          '</div>'
        )
      })
      .join('') +
    sub('New island') +
    para('Keep the terrain and start with new people and resources. Each camp begins with 15 people.') +
    btn('reset', 'New world', 'Random seed', 'wide') +
    '<div class="tabs">' +
    btn('reset:731', 'Default island', 'Seed 731') +
    btn('reset:331', 'Second island', 'Seed 331') +
    '</div>' +
    (confirm
      ? '<div class="confirm">' +
        para('Replace the ' + (confirm.startsWith('store') ? 'snapshot' : 'current world') + '?') +
        btn('yes', 'Yes', 'Confirm') +
        btn('no', 'No', 'Cancel') +
        '</div>'
      : '')
  )
}
function help() {
  return (
    sub('Camera') +
    para(
      'Select a camp banner and choose a person to follow. You can also click a figure directly on the island.',
    ) +
    line('Zoom', 'Scroll or pinch') +
    line('Pan', 'Drag') +
    line('Orbit', 'Right drag or Shift + drag') +
    line('While following', 'Drag to orbit') +
    line('Island view', 'Esc') +
    sub('Time') +
    line('Pause or resume', 'Space') +
    line('Step back or forward', '← / →') +
    line('Jump one day', 'Shift + ← / →') +
    line('Play backwards', 'R') +
    line('Return to latest', 'End') +
    para(
      'Drag the timeline to inspect an earlier hour. Use the clock beside a chronicle entry to stop one hour before it. Replay stops at the latest hour. Press play again to continue the simulation.',
    ) +
    para(
      'At 1×, an hour lasts three seconds. A year has 48 simulated days. Maximum speed depends on your device.',
    ) +
    sub('Wildlife') +
    para(
      'Open the paw menu to follow an animal, inspect its breeding cycle or check remaining food, water and wood. The simulation year starts in March.',
    ) +
    sub('Experiment design') +
    para(
      'The island models two camps during the Late Pleistocene. Both groups have fire, shelters, spears and shared supplies.',
    ) +
    para(
      'Names are observer labels. In this experiment, people begin without a shared vocabulary. They associate sounds with situations through experience.',
    ) +
    para(
      'Open Population → Regional history to compare migration scenarios across 5,000 years. The island is a separate local experiment.',
    ) +
    para(
      'Use the paw to track wildlife, stocks and injuries. Open Encounters in the chronicle to review aid, attacks and raids. Select a person and open Memory to see their fear, anger and grievances.',
    ) +
    para(
      'Your observations stay on this device. This is a simplified simulation. See the README for assumptions and sources.',
    )
  )
}
function encounters() {
  const r = relations(w)
  return (
    btn(
      'alert',
      'Toggle automatic pause on an attack between camps',
      pauseOnAttack ? 'Pause on intergroup attack · On' : 'Pause on intergroup attack · Off',
      'wide',
    ) +
    btn(
      'danger',
      'Pause on a predator pursuit',
      'Pause on predator pursuit · ' + (pauseOnPredator ? 'On' : 'Off'),
      'wide',
    ) +
    sub('Predators') +
    line(
      'Pursuits',
      w.tribes.reduce((n, c) => n + c.ledger.pursuits, 0),
    ) +
    line(
      'Attacks on people',
      w.tribes.reduce((n, c) => n + c.ledger.attacks, 0),
    ) +
    sub('Between camps') +
    pack([
      ['Contacts', r.meetings],
      ['Aid given', r.aid],
      ['Attacks', r.external],
    ]) +
    line('Successful raids', r.raids) +
    line('Food taken', r.taken) +
    sub('Across the island') +
    line('Attacks within camps', r.internal) +
    line('Withdrawals', r.retreats) +
    para(
      'Contacts count nearby exchanges, including repeated meetings. A raid counts when food changes hands. An attack counts even if the defender wins.',
    ) +
    sub('Recent encounters') +
    (events(r.history, true) || empty)
  )
}
function refresh() {
  if (!mode) return
  const eco = ecologyPanels(w, { tabs, sub, pack, line, para, btn, gauge, date })
  const title = {
    ecology: 'Ecosystem',
    animal: 'Wildlife',
    camp: 'Camp',
    people: 'Population',
    region: 'Regional history',
    book: 'Island chronicle',
    save: 'World snapshots',
    person: 'Following',
    help: 'Field guide',
  }[mode]
  const body = {
    ecology: () => eco.overview(ecoTab),
    animal: () => eco.detail(kind, animalId),
    camp: tribeView,
    people: population,
    region,
    book: () =>
      tabs(['Events', 'Milestones', 'Encounters'], bookTab, 'history') +
      (bookTab === 2
        ? encounters()
        : events(bookTab ? w.milestones.slice().reverse() : w.events, true)),
    person,
    help,
    save: saves,
  }[mode]()
  const scroll = panel.scrollTop
  panel.innerHTML =
    '<div class="ptop">' +
    (mode === 'animal'
      ? tool('ecology', 'All species', 'back')
      : mode === 'person'
        ? tool('camp:' + tribe, 'Back to camp', 'back')
        : '') +
    '<h2>' +
    title +
    '</h2>' +
    tool('close', 'Close') +
    '</div><div class="inner">' +
    body +
    '</div>'
  panel.scrollTop = scroll
}
function action(a, yes = false) {
  const [k, n, personId] = a.split(':'),
    i = Number(n)
  switch (k) {
    case 'network':
      localNetwork = Boolean(i)
      regionSeed = undefined
      refresh()
      break
    case 'influx':
      regionIndex = i
      refresh()
      break
    case 'danger':
      pauseOnPredator = !pauseOnPredator
      refresh()
      break
    case 'alert':
      pauseOnAttack = !pauseOnAttack
      refresh()
      break
    case 'eco':
      ecoTab = i
      panel.scrollTop = 0
      refresh()
      break
    case 'species': {
      const group = w.animals.filter((a) => a.kind === i && !a.dead)
      const best =
        group.find((a) => a.pregnancy) ||
        group.find(
          (a) => a.adult(w.time) && !group.some((b) => a !== b && dist(a, b) < a.profile.scale * 2.35),
        ) ||
        group[0]
      observeAnimal(best, i)
      break
    }
    case 'animal': {
      const a = w.animals.find((a) => a.uid === i && !a.dead)
      if (a) observeAnimal(a, a.kind)
      break
    }
    case 'ecology':
      ecoTab = 0
      v.home()
      openPanel(mode === 'ecology' ? '' : 'ecology')
      break
    case 'person':
      select(i)
      break
    case 'tab':
      tab = i
      panel.scrollTop = 0
      refresh()
      break
    case 'history':
      bookTab = i
      panel.scrollTop = 0
      refresh()
      break
    case 'culture':
      campTab = i
      panel.scrollTop = 0
      refresh()
      break
    case 'camp':
      tribe = i
      campTab = 0
      v.focus(camps[i])
      openPanel('camp')
      break
    case 'home':
      v.home()
      openPanel('')
      break
    case 'close':
      if (mode === 'person' || mode === 'camp' || mode === 'animal') v.home()
      openPanel('')
      break
    case 'region':
    case 'people':
    case 'book':
    case 'save':
    case 'help':
      if (mode === 'person' || mode === 'camp' || mode === 'animal') v.home()
      openPanel(mode === k ? '' : k)
      break
    case 'north':
      v.north()
      break
    case 'plus':
      v.scale(0.69)
      break
    case 'minus':
      v.scale(1.45)
      break
    case 'speed':
      speed = i
      reverse = false
      paused = false
      break
    case 'pause':
      if (timeline.pending) {
        seek(w.time)
        return
      }
      paused = !paused
      reverse = false
      break
    case 'reverse':
      if (reverse) {
        seek(w.time)
        return
      }
      if (w.time <= timeline.start) return
      jumpPerson = null
      reverse = true
      paused = false
      acc = 0
      timeline.seek(w.time - 1)
      finishSeek()
      return
    case 'latest':
      seek(timeline.latest.time)
      return
    case 'yesterday':
      seek(timeline.target - DAY)
      return
    case 'tomorrow':
      seek(timeline.target + DAY)
      return
    case 'previous':
      seek(timeline.target - 1)
      return
    case 'before':
      speed = 1
      seek(i - 1, personId === '' ? null : Number(personId))
      return
    case 'step':
      if (timeline.pending) {
        seek(timeline.target + 1)
        return
      }
      paused = true
      reverse = false
      timeline.advance()
      w = timeline.current
      v.before(w)
      acc = 0
      refresh()
      break
    case 'export': {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([JSON.stringify(w)], { type: 'application/json' }))
      a.download = 'genesis-' + w.origin + '-' + w.time + '.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 2000)
      break
    }
    case 'no':
      confirm = ''
      refresh()
      break
    case 'yes': {
      const c = confirm
      confirm = ''
      action(c, true)
      break
    }
    case 'load':
    case 'branch':
    case 'reset':
    case 'store':
      if (!yes && (k !== 'store' || read(i))) {
        confirm = a
        refresh()
        panel.scrollTop = panel.scrollHeight
        break
      }
      if (k === 'store') {
        if (save(i)) note('Snapshot saved')
        refresh()
        break
      }
      if (k === 'reset') timeline = Timeline.fresh(create(i || Math.floor(Math.random() * 999999)))
      else {
        const stored = read(i)
        if (!stored) {
          note('Snapshot unavailable')
          return
        }
        const branchSeed =
          k === 'branch' ? (stored.seed + Math.floor(1 + Math.random() * 1e8)) >>> 0 : undefined
        timeline = Timeline.restore(stored, branchSeed)
      }
      w = timeline.current
      jumpPerson = null
      reverse = false
      v.before(w)
      paused = true
      acc = 0
      save(0)
      action('home')
      note(k === 'branch' ? 'New branch created' : 'World loaded')
      break
  }
  controls()
  update(true)
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-a]')
  if (b) action(b.dataset.a)
})
addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  if (
    e.target === $('#seek') &&
    ['ArrowUp', 'ArrowDown', 'Home', 'PageUp', 'PageDown'].includes(e.code)
  )
    return
  const a = {
    Space: 'pause',
    Escape: 'home',
    ArrowRight: e.shiftKey ? 'tomorrow' : 'step',
    ArrowLeft: e.shiftKey ? 'yesterday' : 'previous',
    KeyR: 'reverse',
    End: 'latest',
    Equal: 'plus',
    Minus: 'minus',
  }[e.code]
  if (a) {
    e.preventDefault()
    action(a)
  }
})
let lastTime = -1,
  lastMinute = -1
function update(force = false) {
  const n = w.time + (reverse ? 0 : Math.min(acc, 0.9999))
  if (force || Math.floor(n * 60) !== lastMinute) {
    lastMinute = Math.floor(n * 60)
    $('#calendar').innerHTML =
      icon(w.weather ? 'rain' : w.time % 24 < 6 || w.time % 24 >= 21 ? 'moon' : 'sun', 24) +
      '<b>' +
      hour(n) +
      '</b><span>' +
      date(w.time) +
      '</span><em>' +
      seasons[season(w)] +
      '</em>'
  }
  if (!force && lastTime === w.time) return
  lastTime = w.time
  updateTimeline()
  $('#recent').innerHTML = events(w.events.slice(0, 3))
  for (let i = 0; i < 2; i++)
    $('#camp' + i + ' b').textContent = w.people.filter((p) => !p.died && p.tribe === i).length
  if (mode && mode !== 'save' && mode !== 'help' && !force && !panel.matches(':active')) refresh()
  if (mode === 'person') {
    const p = w.people[selected]
    v.track(p && !p.died ? p.id : null)
  }
  if (mode === 'animal')
    v.track(w.animals.some((a) => a.uid === animalId && !a.dead) ? 'wild:' + animalId : null)
}
function markers() {
  for (const [i, c] of camps.entries()) {
    const el = $('#camp' + i),
      [x, y, visible] = v.project(c.x, 4, c.z)
    el.hidden =
      x < 0 || x > innerWidth || !visible || v.distance < 48 || y < 130 || y > innerHeight - 35
    if (el.hidden) continue
    el.style.left = clamp(x, el.offsetWidth / 2 + 6, innerWidth - el.offsetWidth / 2 - 6) + 'px'
    el.style.top = y - 8 - (innerWidth < 510 && i === 1 ? 52 : 0) + 'px'
  }
  $('#compass').style.transform = 'rotate(' + v.angle + 'rad)'
}
let last = performance.now(),
  lastHUD = 0
function frame(now) {
  const dt = Math.min(0.18, (now - last) / 1000)
  last = now
  if (timeline.pending) {
    finishSeek()
    // Leave the last complete frame visible during long jumps. Yield for
    // input and progress updates instead of redrawing the same 3D scene.
    if (timeline.pending) {
      setTimeout(() => frame(performance.now()), 0)
      return
    }
  } else if (reverse) {
    acc += (dt * speed) / 3
    if (acc >= 1) {
      timeline.seek(w.time - Math.floor(acc))
      acc %= 1
      finishSeek()
    }
  } else if (!paused) {
    clock += dt * Math.min(3, Math.sqrt(speed))
    acc += (dt * speed) / 3
    const start = performance.now()
    while (acc >= 1) {
      v.before(w)
      const previousAttacks = w.relations?.external || 0
      const reached = timeline.advance()
      w = timeline.current
      acc--
      const pursuit = pauseOnPredator && w.events.find((e) => e.at === w.time && e.type === 'pursuit')
      if (pursuit) {
        paused = true
        acc = 0
        v.before(w)
        select(pursuit.id)
        note(pursuit.text)
        break
      }
      if (pauseOnAttack && w.relations?.external > previousAttacks) {
        paused = true
        acc = 0
        v.before(w)
        const attack = w.relations.history.find((e) => e.type === 'external')
        select(attack.id)
        note(attack.text)
        break
      }
      if (reached) {
        paused = true
        acc = 0
        v.before(w)
        controls()
        update(true)
        refresh()
        note('Latest hour reached')
        break
      }
      if (performance.now() - start > 14) {
        acc = Math.min(0.99, acc)
        break
      }
    }
  }
  v.draw(
    w,
    clamp(acc),
    dt,
    clock,
    selected,
    mode && innerWidth > 760 ? 184 : 0,
    mode && innerWidth <= 760 && innerHeight > 610 ? Math.round(innerHeight * 0.177) : 0,
  )
  markers()
  if (now - lastHUD > 140) {
    update()
    lastHUD = now
  }
  requestAnimationFrame(frame)
}
const previous = read(0)
if (previous) {
  timeline = Timeline.restore(previous)
  w = timeline.current
  paused = true
  note('World restored · Press Space to resume')
}
controls()
update(true)
requestAnimationFrame(frame)
setInterval(() => {
  if (!paused) save(0)
}, 30000)
addEventListener('pagehide', () => save(0))
