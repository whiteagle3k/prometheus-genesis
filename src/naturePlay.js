import { realTime, playbackFor, shortRate } from './timeZoom.js'
import { documentary, filmIcon } from './cinema.js'
import { NatureRun, forecastKind, firstHour, horizon, stops, nextDecision, readBookmark } from './natureRun.js'
import { storage } from './natureStorage.js'
import { t } from './natureText.js'
import { story, family, journal, clock, date, button, rainPerson } from './naturePanels.js'
import { audioButtons, refreshAudio, pauseSound } from './sound.js'
import { translate as tr, languagePicker, setLanguage } from './i18n.js'
import { icon, logo, face } from './icons.js'
import { carving } from './illustrations.js'
import { view } from './view.js'
import { actions, age, season, seasons, YEAR, beasts } from './world.js'
import { html } from './names.js'

const $ = s => document.querySelector(s)
const canvas = $('#world'), root = $('#hud')
root.id = 'nature'
root.innerHTML = '<div id="nWait" role="status">'+t('loading')+'</div>'
const portrait = matchMedia('(max-width:780px) and (orientation:portrait)')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let run, camera, selected, animal, wasSaved = false, ready = false
let tab = 'story', folded = false, ask = false, confirm = false
let skip = null, speed = 1, playing = false, fraction = 0, last = 0, motion = 0
let force = true, lastDraw = 0, lastSave = 0
let sheet, panel, slider, toggle, savedInput
const store = storage(available => { wasSaved = available })
const current = () => run.current
const controls = (name,label) => '<button data-n="'+name+'" aria-label="'+label+'" title="'+label+'">'
const speeds = [realTime,playbackFor(5),1,100,1000]
// A film can run up to a weather decision, but never silently chooses one.
const movie = documentary({
  hud:root,
  exit() {
    movie.close()
    last = performance.now()
    render()
  },
  toggle() {
    if (run.exhausted || run.canChoose) return
    playing = !playing
    last = performance.now()
    if (!playing) save()
    force = true
  },
  choose(delay) {
    if (!run.canChoose || run.exhausted) return
    camera.before(current())
    if (run.step(delay)) {
      if (!movie.pinned && run.entry.kind === 'wind') movie.next()
      ask = confirm = false
      tab = 'story'
      playing = true
      fraction = 0
      last = performance.now()
      save()
    }
  },
})
function filmQuestion() {
  if (run.exhausted) return {end:true,title:tr('End of this story'),detail:t('complete')}
  if (!run.canChoose) return null
  const kind = forecastKind(current())
  return {
    title:t(kind==='rain'?'rainQ':kind), detail:t(kind+'Hint'),
    keep:kind==='rain'?t('letRain'):tr('Let time run naturally'),
    delay:t(kind==='wind'?'laterWind':'later'),
  }
}
function beginMovie() {
  if (skip || !camera || movie.active) return
  const w = current()
  const prefer = w.natureDynamics?.fire?.cells.length ? 'fire' :
    animal != null ? 'wild:'+animal : selected
  movie.begin(w,camera,prefer)
  if (run.canChoose || run.exhausted) playing = false
  last = performance.now()
  force = true
}
function mount() {
  document.title = 'EvoSim · '+tr('Play as Nature')
  root.innerHTML = '<div class="nIdentity">'+logo+'<div>EVOSIM<small>'+t('nature')+'</small></div></div>'+
    '<div id="nHeader"><div id="nClock"></div><div id="nStock"></div></div>'+
    '<div id="nLang">'+languagePicker()+
    (camera ? button('cinema',filmIcon+tr('Cinema'),'nGlass') : '')+'</div><div id="nActor"></div>'+
    '<div id="nBook" class="nGlass"><div id="nTabs">'+
    ['story','journal','family'].map((k,i)=>button(k,icon(['eye','book','tree'][i],16)+t(k))).join('')+
    controls('fold',t('hide'))+icon('close',18)+'</button></div><div id="nCard"></div></div>'+
    '<div id="nShow">'+button('unfold',carving('album',19)+t('show'),'nGlass')+'</div>'+
    '<div id="nDock" class="nGlass"><div id="nTime">'+
    controls('prev',tr('Back one hour · ←'))+icon('previous',17)+'</button>'+
    '<input aria-label="'+t('clock')+'" type="range" min="'+firstHour+'" id="nSeek" step="1">'+
    controls('latest',t('latest'))+icon('step',17)+'</button>'+audioButtons()+'</div>'+
    '<div id="nSpeed">'+button('play',t('playing'))+
    speeds.map((x,i)=> i ? button('speed:'+i,shortRate(Math.round(x/realTime))) :
      controls('speed:0',t('real'))+carving('clock',18)+'</button>').join('')+
    controls('home',tr('Island view'))+icon('home',16)+'</button></div></div>'+
    '<div id="nReturn"></div><div id="nWait" role="status" hidden></div>'
  sheet = $('#nBook')
  panel = $('#nCard')
  slider = $('#nSeek')
  toggle = $('[data-n=play]')
  slider.oninput = () => jump(+slider.value)
  $('[data-language]').onchange = e => {
    setLanguage(e.target.value)
    refreshAudio()
    mount()
    render()
  }
}

function save() {
  if (!ready || skip?.resume) return
  const input = run.bookmark()
  if (input !== savedInput) {
    store.save(input)
    savedInput = input
  }
  lastSave = performance.now()
}
function goToPerson(id) {
  const p = current().people[id]
  if (!p) return
  selected = id
  animal = null
  if (p.died) camera?.focus(current().tribes[p.tribe])
  else camera?.focus(p,true)
  force = true
}
function frameScene() {
  selected = animal = null
  const w = current()
  const e = run.entry
  const n = e ? w.time-e.start : -1
  if (!e) return goToPerson(68)
  if (e.kind === 'wind' && w.natureDynamics?.fire && n < 48) {
    const f = w.natureDynamics.fire
    camera?.focusFront(f)
    return
  }
  if (e.index === 0 && n < 47) {
    const person = rainPerson(w,n)
    if (person && (n >= 42 || (n >= 10 && n < 23))) return goToPerson(person.id)
    camera?.focus(w.tribes[5])
    return
  }
  if (e.kind === 'river' && n<47) {
    const p = w.people.find(p=>!p.died && ['fish','fetch'].includes(p.action))
    if (p) return goToPerson(p.id)
    camera?.focus(w.tribes[2])
    return
  }
  if (e.kind==='spring' && n<47) {
    const p = w.people.find(p=>!p.died && p.action==='forage')
    if (p) return goToPerson(p.id)
  }
  if (n>=48 && !w.people[run.person]?.died) return goToPerson(run.person)
  camera?.focus(w.tribes[5])
}
function drawHeader() {
  const w = current()
  const p = w.people[selected]
  const wild = animal && w.animals.find(a=>a.uid===animal)
  const living = w.people.reduce((sum,c)=>sum+Number(!c.died),0)
  const food = w.tribes.reduce((sum,c)=>sum+c.food,0)
  const weather = w.weather ? 'rain' : w.time%24 < 6 || w.time%24 >= 21 ? 'moon' : 'sun'
  $('#nClock').innerHTML = carving(weather,18)+clock(w.time)+' · '+date(w.time)+'<span> · '+tr(seasons[season(w)])+'</span>'
  $('#nStock').innerHTML = carving('living',15)+living+carving('animals',17)+w.animals.length+carving('stores',15)+Math.floor(food)
  $('#nActor').innerHTML = p ? button('family',face(p,age(w,p))+
    '<span><b>'+html(p.name)+(p.id===run.person?' ★':'')+'</b><small>'+tr(actions[p.action])+' · '+html(w.tribes[p.tribe].name)+'</small></span>') :
    '<b>'+(wild ? html(tr(beasts[wild.kind])) : !camera?t('text'):t('free'))+'</b>'
  slider.max = run.latest.time
  slider.value = w.time
  slider.disabled = run.latest.time === firstHour
  $('[data-n=prev]').disabled = w.time <= firstHour
  $('#nTime [data-n=latest]').disabled = !run.reviewing
  const running = playing || !!skip
  const prompt = t(running?'stop':'playing')
  if (toggle.title !== prompt) {
    toggle.title = prompt
    toggle.setAttribute('aria-label',prompt)
    toggle.innerHTML = '<svg width="19" height="19" viewBox="0 0 20 20" fill="currentColor"><path d="'+
      (running?'M4 3h4v14H4ZM12 3h4v14h-4Z':'M5 2l13 8-13 8Z')+'"/></svg>'
  }
  toggle.classList.toggle('isOn',running)
  for (const [i,b] of [...document.querySelectorAll('#nSpeed [data-n^="speed:"]')].entries())
    b.classList.toggle('isOn',speed===speeds[i])
  $('#nReturn').innerHTML = run.reviewing && !skip ? button('latest',t('latest')+' →') : ''
  $('#nWait').hidden = !skip
  if (skip) $('#nWait').textContent = t(skip.resume?'resume':skip.past?'review':'playing')+' · '+date(w.time)+' → '+date(skip.until)
}

function render(move = false) {
  force = true
  const open = !folded && !skip
  sheet.hidden = !open
  $('#nShow').hidden = open || !!skip
  root.classList.toggle('nOpen', open)
  drawHeader()
  if (!open) return
  for (const b of document.querySelectorAll('#nTabs button')) b.classList.toggle('isOn',b.dataset.n===tab)
  const saved = panel.scrollTop
  const content = tab==='journal'?journal(run,wasSaved,confirm):
    tab==='family'?family(run,selected):story(run,ask,selected)
  if (panel.innerHTML !== content) panel.innerHTML = content
  panel.scrollTop = move?0:saved
  if (move && !reduced.matches) panel.animate([{opacity:.55,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:225})
}

function settled(subject, keep = false) {
  playing = false
  skip = null
  fraction = 0
  tab = 'story'
  folded = false
  camera?.invalidate()
  if (!keep) {
    if (Number.isInteger(subject)) goToPerson(subject)
    else frameScene()
  }
  save()
  render(true)
}
function jump(at,person) {
  if (skip?.resume) return
  ask = confirm = playing = false
  fraction = 0
  const past = at <= run.latest.time
  const until = past ? run.seek(at) : Math.min(at,horizon-1)
  if (current().time === until) return settled(person)
  // Short scene jumps should feel like a camera cut. Longer seeks yield
  // to the browser so people can interrupt a multi-year observation.
  skip = { until, past, person }
  runBudget()
  if (skip) render()
}
function move(on) {
  if (skip?.resume) return
  if (skip) return settled(null,true)
  if (!on || run.exhausted) {
    playing = false
    save()
  } else {
    playing = true
    ask = false
    folded = true
    last = performance.now()
    if (run.canChoose) {
      run.step()
      if (run.entry?.kind === 'wind') frameScene()
      save()
    }
  }
  render()
}
function act(key) {
  if (skip?.resume || !ready) return
  const [cmd,arg,who] = key.split(':')
  if (cmd==='cinema') return beginMovie()
  if (cmd === 'play') return move(!playing)
  if (cmd === 'speed') { speed = speeds[+arg]; move(true); return }
  if (cmd === 'home') { camera?.home(); selected = animal = null; force = true; drawHeader(); return }
  if (cmd === 'prev') return jump(current().time-1)
  if (cmd === 'latest') return jump(run.latest.time)
  if (cmd === 'go') return jump(+arg,who===undefined?undefined:+who)
  if (skip) return
  if (cmd === 'now' || cmd === 'delay') {
    if (run.canChoose && run.step(cmd==='delay')) {
      ask = false
      settled()
    }
    return
  }
  if (cmd === 'decision') {
    if (!run.canChoose) return jump(nextDecision(current().time))
    ask = true
  }
  if (cmd === 'next') {
    const e = run.entry
    const to = stops(e.index).find(h=>e.start+h>current().time)
    if (to!=null) return jump(e.start+to)
  }
  if (cmd==='year' || cmd==='decade') return jump(current().time+YEAR*(cmd==='year'?1:10))
  if (cmd==='reset' && confirm) {
    run = new NatureRun()
    ask = false
    confirm = false
    return settled()
  }
  if (cmd==='pin') { run.person = +arg; save() }
  if (cmd==='person' || cmd==='focus') { goToPerson(+arg); tab='family' }
  if (['story','journal','family'].includes(cmd)) tab=cmd
  if (cmd==='unfold') tab='story'
  confirm = cmd==='confirm'
  playing = false
  folded = cmd==='fold' || cmd==='focus'
  render(true)
}
function runBudget() {
  const end = performance.now() + 13
  while (current().time < skip.until) {
    const delay = skip.resume && run.canChoose && skip.resume.choices[run.history.length] === 1
    if (!run.step(!!delay)) break
    if (performance.now() > end) return
  }
  const { person,resume } = skip
  if (resume) run.person = current().people[resume.person] ? resume.person : 68
  settled(person)
}
function playFrame(dt) {
  fraction += (movie.directing ? movie.rate : speed) * dt / 3
  const end = performance.now() + 12
  while (fraction >= 1) {
    fraction--
    camera?.before(current())
    const wasReview = run.reviewing
    if (!run.step() || run.canChoose || run.exhausted || (wasReview && !run.reviewing)) {
      if (movie.directing) {
        playing = false
        fraction = 0
        folded = false
        tab = 'story'
        ask = run.canChoose
        save()
      } else settled()
      return
    }
    if (performance.now() > end) { fraction = Math.min(fraction,1); break }
  }
  if (performance.now()-lastSave>1800) save()
}
function frame(now) {
  requestAnimationFrame(frame)
  if (!ready || document.hidden) return
  const dt = Math.max(0, Math.min(.13,(now-last)/1000))
  last = now
  if (skip) {
    pauseSound()
    runBudget()
    if (skip) {
      if (now-lastDraw>200) { drawHeader(); lastDraw=now }
      return
    }
  }
  if (playing) {
    const old = current().time
    playFrame(dt)
    if (!movie.directing && current().time!==old) drawHeader()
  }
  if (!camera || (!force && !movie.directing && !camera.inFlight && now-lastDraw < (playing?15:42))) return
  if (movie.directing) {
    movie.frame(current(),dt,!playing,filmQuestion(),fraction)
    if (!reduced.matches && playing) motion += dt
    camera.draw(current(),Math.min(fraction,1),dt,motion,null,0,0,true,undefined,false,playing)
    lastDraw = now
    force = false
    return
  }
  const area = sheet.getBoundingClientRect()
  const bottom = $('#nDock').getBoundingClientRect()
  const y = innerHeight - (portrait.matches && !sheet.hidden ? area.top : bottom.top)
  const x = portrait.matches || sheet.hidden ? 0 : innerWidth-area.left
  const quiet = playing && !movie.directing && speed>=playbackFor(100)
  motion += reduced.matches || quiet ? 0 : Math.min(.12,(now-lastDraw)/1000)
  camera.draw(current(),(playing || fraction) ? Math.min(fraction,1) : 1, Math.min(.12,(now-lastDraw)/1000),
    motion,selected,x/2,(y-55)/2,false,undefined,quiet,playing && (movie.directing || speed<playbackFor(25)))
  lastDraw = now
  force = false
}

async function start() {
  const bookmark = readBookmark(await store.load())
  run = new NatureRun(bookmark)
  savedInput = bookmark ? JSON.stringify(bookmark) : run.bookmark()
  if (canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'})) {
    camera = view(canvas,id => {
      if (typeof id==='number' && current().people[id]) {
        goToPerson(id)
        if (tab==='family' && !folded) render(true)
      } else if (typeof id==='string' && id.startsWith('wild:')) {
        const a = current().animals.find(a=>a.uid===Number(id.slice(5)))
        if (a) { selected = null; animal=a.uid; camera.focus(a,true) }
      }
      drawHeader()
    },()=>{ selected=animal=null; drawHeader() },current())
  }
  mount()
  root.addEventListener('click',e=>{
    const action = e.target.closest('button[data-n]')
    if (action && !action.disabled) act(action.dataset.n)
  })
  addEventListener('keydown',e=>{
    if (e.altKey || e.ctrlKey || e.metaKey || movie.keyboard(e)) return
    if (e.target.closest('select,input')) return
    if (e.code==='KeyH' && !e.repeat) return beginMovie()
    if (e.key===' ' && e.target.closest('button')) return
    const key = { ' ':'play',ArrowLeft:'prev',End:'latest',Escape:folded?'unfold':'fold',j:'journal',g:'family' }[e.key]
    if (key) { e.preventDefault(); act(key) }
  })
  addEventListener('pagehide',save)
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) save() })
  ready = true
  if (bookmark && bookmark.hour>firstHour) {
    skip = {until:bookmark.hour,resume:bookmark}
    render()
  } else {
    if (bookmark && current().people[bookmark.person]) run.person=bookmark.person
    frameScene()
    render()
  }
  requestAnimationFrame(frame)
}
start()
