import { audioButtons } from './sound.js'
import { translate as tr } from './i18n.js'
import { icon } from './icons.js'
import { yearHours } from './species.js'
import { filmStories } from './filmStories.js'
import { caption, subjectName } from './filmCopy.js'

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
    <div id="filmActions">
      <div id="filmSubject" hidden>
        <button data-film="pin" aria-keyshortcuts="P" aria-pressed="false">
          ${icon('pin',18)}<span></span><bdi></bdi>
        </button>
        <span id="filmElapsed" hidden>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="9" opacity=".28"/>
            <circle cx="12" cy="12" r="9" pathLength="24" transform="rotate(-90 12 12)"/>
          </svg><span></span>
        </span>
      </div>
      <button id="reveal" data-film="exit" hidden>${icon('close',18)}<span></span></button>
    </div>
    <div id="filmNotice" role="status" hidden></div>
    <div id="filmLower">
      <div id="filmWords"><h2></h2><p></p></div>
      <div id="filmKeys">
        <button data-film="play"></button>
        <button data-film="next"></button>
        <button data-film="cc">${cc}</button>
        ${audioButtons()}
      </div>
      <div id="filmDecision" hidden><button data-film="keep"></button><button data-film="delay"></button></div>
    </div>`
  const get = selector => reel.querySelector(selector)
  const reveal = get('#reveal'), mast = get('#filmMast'), words = get('#filmWords')
  const heading = get('h2'), detail = get('p'), time = get('time')
  const keys = get('#filmKeys'), decision = get('#filmDecision')
  const transport = get('[data-film=play]'), next = get('[data-film=next]'), subtitles = get('[data-film=cc]')
  const subject = get('#filmSubject'), pin = get('[data-film=pin]'), elapsed = get('#filmElapsed')
  const notice = get('#filmNotice'), progress = get('#filmElapsed circle:last-child')
  let name, instant, pinnedAt, watched, messageTime, pendingAngle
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
  function announce(text) {
    notice.textContent = text
    notice.hidden = false
    messageTime = 4
  }
  function subjectControls(now) {
    const pinned = stories.pinned
    const actor = stories.canPin ? subjectName(shot) : ''
    const wasPinned = pinnedAt != null
    if (name !== actor || wasPinned !== pinned) {
      const first = name == null
      name = actor
      if (!name && document.activeElement === pin) reveal.focus({preventScroll:true})
      subject.hidden = !name
      pin.querySelector('bdi').textContent = name
      pin.querySelector('span').textContent = tr(pinned?'Unpin':'Pin')
      pin.setAttribute('aria-pressed',String(pinned))
      label(pin,tr(pinned?'Stop following {0} in cinema':'Pin {0} in cinema',name)+' · P')
      if (first || wasPinned !== pinned) {
        const action = tr(pinned?'New angle':'Next scene')
        next.innerHTML = '<span>'+action+'</span>'+icon(pinned?'orbit':'step',18)
        label(next,action+' · →')
        elapsed.hidden = !pinned
        elapsed.title = tr('Time with {0}',name)
        pinnedAt = pinned ? now : null
        watched = -1
      }
    }
    if (!pinned) return
    const hours = Math.max(0,Math.floor(now-pinnedAt))
    if (watched === hours) return
    watched = hours
    elapsed.querySelector('span').textContent = tr('{0} h',hours)
    progress.setAttribute('stroke-dasharray',Math.min(hours,24)+' 24')
    if (hours === 24) announce(tr('A full day with {0}',name))
  }
  function operate(key) {
    wake()
    if (key === 'exit') return exit()
    if (key === 'cc') { captions = !captions; credit() }
    if (key === 'pin' && stories.canPin) {
      pendingAngle = false
      stories.pin(!stories.pinned)
      notice.hidden = true
      lastText = null
      subjectControls(instant)
      return
    }
    if (prompt) {
      if ((key === 'keep' || key === 'delay') && !prompt.end) {
        prompt = null
        decision.hidden = true
        choose(key==='delay')
      }
      return
    }
    if (key === 'play') toggle()
    if (key === 'next') pendingAngle = true
  }
  reel.addEventListener('pointermove', wake)
  reel.addEventListener('pointerdown', wake)
  reel.addEventListener('focusin', wake)
  // Space controls playback. Chromium can also click the last tapped
  // button on keyup, undoing a pin or an audio toggle on touch screens.
  reel.addEventListener('keyup', e=>{
    if (e.code==='Space' && !simple) e.preventDefault()
  })
  reel.addEventListener('click',e=>{
    const button = e.target.closest('button[data-film]')
    if (button) operate(button.dataset.film)
  })
  function begin(w, view, preferred, clean = false, pinOnEntry = false) {
    simple = clean
    camera = view
    prevFocus = document.activeElement
    shot = lastText = lastStatus = lastTime = prompt = null
    cut = 0
    entering = !simple
    stories.reset()
    name = pinnedAt = null
    instant = w.time
    pendingAngle = false
    subject.hidden = notice.hidden = true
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
      credit()
      shot = stories.update(w,0,preferred)
      if (pinOnEntry && shot?.id === preferred) stories.pin(true)
    }
    reveal.focus({preventScroll:true})
  }
  function close() {
    if (reel.hidden) return
    if (!simple) camera.film(null)
    stories.reset()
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
    instant = current
    subjectControls(instant)
    // Nature's own clock only shows whole hours. Time the pin from the actual frame.
    const n = choose ? w.time : paused ? current : Math.max(lastTime ?? w.time, Math.floor(current*4)/4)
    if (n !== lastTime) {
      lastTime = n
      const day = Math.floor(w.time%yearHours(w)/24)+1
      time.textContent = tr('Day {0}',day)+'  ·  '+pad(w.time%24)+':'+pad(Math.floor((n%1)*60))
    }
    const identity = question ? status+question.title : shot?.key+'|'+shot?.pinned+'|'+shot?.kind+'|'+shot?.subject?.action+'|'+w.time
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
    if (question) pendingAngle = false
    if (pendingAngle && !cut) {
      stories.next()
      pendingAngle = false
    }
    if (!notice.hidden && (messageTime -= dt) <= 0) notice.hidden = true
    const candidate = stories.update(w,paused?0:dt)
    if (stories.lost) announce(tr('No longer in view · {0}. Automatic camera resumed.',name))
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
    if (key==='Space' || key==='ArrowRight' || key==='KeyP') {
      e.preventDefault()
      if (!e.repeat) operate(key==='Space'?'play':key==='KeyP'?'pin':'next')
    } else if (key==='Tab') wake()
    return true
  }
  return {
    begin, close, frame, keyboard, announce, next:stories.next,
    get pinned() { return stories.pinned },
    get active() { return !reel.hidden },
    get directing() { return !reel.hidden && !simple },
    get rate() {
      if (shot?.kind==='hunt' || shot?.kind==='wolf') return 1
      if (shot?.kind==='camp' || shot?.kind==='shelter') return 2
      return 1.5
    },
  }
}
