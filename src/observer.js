import { translate as tr } from './i18n.js'
import { icon } from './icons.js'
import { html } from './names.js'

// Details and camera tracking have independent lifetimes. A closed panel leaves a
// small handle to reopen the same subject without calling camera.focus() again.
export function observer(panel, handle, tool) {
  const playback = document.querySelector('#playback')
  const calendar = document.querySelector('#worldBar')
  const header = document.querySelector('#hud header')
  const tools = document.querySelector('#tools')
  const mobile = matchMedia('(max-width: 760px), (max-height: 610px)')
  let folded = false
  let summary = ''
  let lastHandle = ''
  handle.innerHTML =
    '<button data-a="reopen" title="Reopen details" aria-controls="panel">' +
    '<i class="cameo"></i>' +
    '<span></span></button>' +
    tool('release', 'Stop following', 'close')
  const label = handle.querySelector('span')
  const cameo = handle.querySelector('.cameo')
  let likeness
  const reopen = handle.querySelector('[data-a="reopen"]')
  const stop = handle.querySelector('[data-a="release"]')
  function sync() {
    reopen.title = tr('Reopen details')
    stop.title = tr('Stop following')
    stop.setAttribute('aria-label', stop.title)
    handle.hidden = !summary || !panel.hidden
    if (!handle.hidden && summary !== lastHandle) {
      label.innerHTML = summary
      lastHandle = summary
    }
    document.body.classList.toggle('observing', Boolean(summary))
    panel.classList.toggle('folded', folded && mobile.matches)
    const toggle = panel.querySelector('[data-a="toggleDetails"]')
    if (toggle) {
      toggle.setAttribute('aria-expanded', String(!folded || !mobile.matches))
      toggle.title = tr(folded ? 'Expand' : 'Collapse')
    }
  }
  mobile.addEventListener('change', sync)
  const measure = () => {
    const dock = playback.getBoundingClientRect()
    document.body.style.setProperty('--dock', Math.ceil(innerHeight - dock.top + 6) + 'px')
  }
  new ResizeObserver(measure).observe(playback)
  addEventListener('resize', measure)
  measure()
  return {
    describe(name, detail, artwork = '', tint = '') {
      if (name && likeness !== artwork) {
        likeness = artwork
        cameo.innerHTML = artwork || icon('eye', 18)
        if (!handle.hidden && !document.body.classList.contains('accelerated') &&
            !matchMedia('(prefers-reduced-motion: reduce)').matches)
          cameo.animate([{opacity:0.5,scale:0.9},{opacity:1,scale:1}], {duration:180,easing:'ease-out'})
      }
      if (name) cameo.style.setProperty('--c', tint || '#94d2cc')
      summary = name ? '<b>' + html(name) + '</b><small>' + html(String(detail)) + '</small>' : ''
      sync()
    },
    open(compact) {
      folded = compact
      sync()
    },
    toggle() {
      folded = !folded
      sync()
    },
    heading(title, showSubject) {
      const caption = (showSubject && summary) || '<b>' + html(title) + '</b>'
      return (
        '<h2>' +
        html(title) +
        '</h2>' +
        '<button data-a="toggleDetails" aria-controls="panelContent" aria-expanded="' +
        !folded +
        '" title="' +
        tr(folded ? 'Expand' : 'Collapse') +
        '"><span>' +
        caption +
        '</span>' +
        icon('next') +
        '</button>'
      )
    },
    // THREE's setViewOffset takes the displacement of the viewport, so an
    // obstruction at the bottom moves the projected target up by half its depth.
    offset() {
      if (document.body.classList.contains('cinema')) return [0,0]
      if (!mobile.matches)
        return [panel.hidden ? 0 : (innerWidth - panel.getBoundingClientRect().left) / 2, 0]
      if (panel.hidden && !summary) return [0, 0]
      const sheet = (panel.hidden ? handle : panel).getBoundingClientRect()
      const top = Math.max(
        header.getBoundingClientRect().bottom,
        calendar.getBoundingClientRect().bottom,
      )
      const side = sheet.left > innerWidth / 2
      const bottom = side ? playback.getBoundingClientRect().top : sheet.top
      const right = side ? sheet.left : tools.getBoundingClientRect().left || innerWidth
      return [(innerWidth - right) / 2, (innerHeight - bottom - top) / 2]
    },
  }
}
