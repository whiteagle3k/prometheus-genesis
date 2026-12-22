import { translate as tr } from './i18n.js'
import { icon } from './icons.js'
import { yearHours } from './species.js'
import { filmStories } from './filmStories.js'
import { caption } from './filmCopy.js'

const glyph = (path, size=20) => '<svg aria-hidden="true" width="'+size+'" height="'+size+
  '" viewBox="0 0 24 24" fill="currentColor"><path d="'+path+'"/></svg>'
export const filmIcon = glyph('M3 4h18a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M3 6v12h18V6ZM9 8l7 4-7 4Z')
const play = glyph('M6 3l14 9-14 9Z')
const pause = glyph('M5 4h5v16H5zm9 0h5v16h-5z')
const cc = glyph('M3 4h18a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M3 6v12h18V6ZM5 9h6v2H7v2h4v2H5zm8 0h6v2h-4v2h4v2h-6z')
const pad = n => String(n).padStart(2,'0')
function label(el, text) {
  el.title = text
  el.setAttribute('aria-label', text)
}

// Shared by the regular timeline and Nature. No frame or control here can
// advance either simulation. The owner of the timeline handles that.
export function documentary({hud, exit, toggle, choose}) {
  const stories = filmStories()
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const reel = document.body.appendChild(document.createElement('section'))
  reel.id = 'film'
  reel.hidden = true
  reel.innerHTML = `
    <div id="filmMast">${filmIcon}<strong></strong><time></time></div>
    <button id="reveal" data-film="exit" hidden>${icon('close',18)}<span></span></button>
    <div id="filmLower">
      <div id="filmWords"><h2></h2><p></p></div>
      <div id="filmKeys">
        <button data-film="play"></button>
        <button data-film="next"><span></span>${icon('step',17)}</button>
        <button data-film="cc">${cc}</button>
      </div>
      <div id="filmDecision" hidden><button data-film="keep"></button><button data-film="delay"></button></div>
    </div>`
  const get = selector => reel.querySelector(selector)
  const reveal = get('#reveal'), mast = get('#filmMast'), words = get('#filmWords')
  const heading = get('h2'), detail = get('p'), time = get('time')
  const keys = get('#filmKeys'), decision = get('#filmDecision')
  const transport = get('[data-film=play]'), next = get('[data-film=next]'), subtitles = get('[data-film=cc]')
  let camera, shot, prevFocus, lastText, lastStatus, lastTime, prompt
  let cut = 0, quiet = 0, captions = true, simple = false, entering = false
  function wake() {
    quiet = 0
    reel.classList.remove('idle')
  }
  function credit() {
    subtitles.setAttribute('aria-pressed',String(captions))
    label(subtitles,tr(captions?'Hide captions':'Show captions'))
    words.hidden = !captions && !prompt
  }
  function operate(key) {
    wake()
    if (key === 'exit') return exit()
    if (key === 'cc') { captions = !captions; credit() }
    if (prompt) {
      if ((key === 'keep' || key === 'delay') && !prompt.end) {
        prompt = null
        decision.hidden = true
        choose(key==='delay')
      }
      return
    }
    if (key === 'play') toggle()
    if (key === 'next' && !cut) stories.next()
  }
  reel.addEventListener('pointermove', wake)
  reel.addEventListener('pointerdown', wake)
  reel.addEventListener('focusin', wake)
  reel.addEventListener('click',e=>{
    const button = e.target.closest('button[data-film]')
    if (button) operate(button.dataset.film)
  })
  function begin(w, view, preferred, clean = false) {
    simple = clean
    camera = view
    prevFocus = document.activeElement
    shot = lastText = lastStatus = lastTime = prompt = null
    cut = 0
    entering = !simple
    stories.reset()
    reel.hidden = reveal.hidden = false
    reel.classList.toggle('clean', simple)
    reveal.querySelector('span').textContent = tr(simple?'Show controls · H':'Exit')
    label(reveal, tr(simple?'Show controls · H':'Exit cinema') + ' · Esc')
    hud.inert = true
    document.body.classList.add('cinema')
    wake()
    if (!simple) {
      reel.setAttribute('aria-label',tr('Cinema'))
      mast.querySelector('strong').textContent = tr('Cinema')
      next.querySelector('span').textContent = tr('Next scene')
      label(next,tr('Next scene')+' · →')
      credit()
      shot = stories.update(w,0,preferred)
    }
    reveal.focus({preventScroll:true})
  }
  function close() {
    if (reel.hidden) return
    if (!simple) camera.film(null)
    camera = shot = prompt = null
    reel.hidden = reveal.hidden = true
    hud.inert = false
    document.body.classList.remove('cinema')
    if (prevFocus?.isConnected && !prevFocus.closest('[hidden]')) prevFocus.focus({preventScroll:true})
  }
  function display(w, paused, question, fraction) {
    const status = question ? (question.end?'end':'choice') : paused?'paused':'playing'
    prompt = question
    if (status !== lastStatus) {
      lastStatus = status
      keys.hidden = !!question
      decision.hidden = !question || !!question.end
      if (!decision.hidden) {
        get('[data-film=keep]').textContent = question.keep
        get('[data-film=delay]').textContent = question.delay
      }
      reel.classList.toggle('question',!!question)
      reel.classList.toggle('stopped',paused)
      transport.innerHTML = paused?play+'<span>'+tr('Resume')+'</span>':pause
      label(transport,tr(paused?'Resume · Space':'Pause · Space'))
      credit()
      wake()
    }
    // A quiet quarter-hour cadence while playing, exact minutes on
    // pause. Hold that minute on resume until the next quarter-hour.
    const current = w.time + Math.min(fraction,.9999)
    const n = paused ? current : Math.max(lastTime ?? w.time, Math.floor(current*4)/4)
    if (n !== lastTime) {
      lastTime = n
      const day = Math.floor(w.time%yearHours(w)/24)+1
      time.textContent = tr('Day {0}',day)+'  ·  '+pad(w.time%24)+':'+pad(Math.floor((n%1)*60))
    }
    const identity = question ? status+question.title : shot?.key+'|'+shot?.kind+'|'+shot?.subject?.action+'|'+w.time
    if (lastText === identity) return
    lastText = identity
    const text = question || caption(w,shot)
    if (heading.textContent === text.title && detail.textContent === text.detail) return
    heading.textContent = text.title
    detail.textContent = text.detail
    if (!motion.matches) {
      words.getAnimations().forEach(a=>a.cancel())
      words.animate([{opacity:0,translate:'0 7px'},{opacity:1,translate:'0 0'}],{duration:420,delay:cut>.6?230:0,fill:'backwards',easing:'ease-out'})
    }
  }
  function frame(w, dt, paused, question = null, fraction = 0) {
    if (reel.hidden || simple) return
    // A handoff or a change of action belongs to the same sequence.
    // Dissolve only when the director moves to a different story.
    const candidate = stories.update(w,paused?0:dt)
    const changed = entering || (shot && candidate && candidate.key !== shot.key)
    entering = false
    cut = motion.matches ? 0 : changed ? .7 : Math.max(0,cut-dt)
    const t = cut/.7
    shot = candidate
    camera.film(shot && {...shot, reduced:motion.matches, dissolve:t*t*(3-2*t)})
    display(w,paused,question,fraction)
    quiet += dt
    if (quiet > 4 && !paused && !question && !keys.matches(':hover,:focus-within')) reel.classList.add('idle')
  }
  function keyboard(e) {
    if (reel.hidden) return false
    const key = e.code
    if (key==='KeyH' || key==='Escape') {
      e.preventDefault()
      if (!e.repeat) exit()
      return true
    }
    if (simple) return false
    if (key==='Space' || key==='ArrowRight') {
      e.preventDefault()
      if (!e.repeat) operate(key==='Space'?'play':'next')
    } else if (key==='Tab') wake()
    return true
  }
  return {
    begin, close, frame, keyboard, next:stories.next,
    get active() { return !reel.hidden },
    get directing() { return !reel.hidden && !simple },
    get rate() {
      if (shot?.kind==='hunt' || shot?.kind==='wolf') return 1
      if (shot?.kind==='camp' || shot?.kind==='shelter') return 2
      return 1.5
    },
  }
}
