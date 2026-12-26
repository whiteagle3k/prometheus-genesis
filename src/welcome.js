import { filmIcon } from './cinema.js'
import { observation } from './fieldNotes.js'
import { translate as tr, languagePicker } from './i18n.js'
import { icon, logo } from './icons.js'
import { carving } from './illustrations.js'
import { html } from './names.js'
import { techniques } from './innovation.js'
import { resources } from './chronicle.js'

// Only the dismissal is remembered. The parent of an isolated web viewer
// owns the preference. No world data crosses the sandbox boundary.
const seen = 'evosim:welcome:v1:done'
const limit = Object.keys(techniques).length

export function introduction(start) {
  const panel = document.body.appendChild(document.createElement('dialog'))
  panel.id = 'welcome'
  panel.setAttribute('aria-labelledby', 'welcomeTitle')
  panel.setAttribute('aria-describedby', 'welcomeGoal')
  let dismissed = new URLSearchParams(location.search).get('intro') === 'off'
  try { dismissed ||= localStorage.getItem(seen) === '1' } catch { /* Storage is optional. */ }
  let scene
  const hint = (mark, text) => '<li>' + mark + '<span>' + text + '</span></li>'
  function paint() {
    const { person, hunt, sketch, living, camps, challenge, invent } = scene
    const name = html(person.name)
    const goal = hunt
      ? tr('{0} is hunting. Who will bring dinner home? The camera follows the food and pauses at camp.', name)
      : sketch ? tr('Stay with {0} for two seconds to sketch a scene in your field journal.', name)
        : tr('Follow {0} and watch how the day unfolds.', name)
    const influence = challenge
      ? tr('Spend crystals on decisions. Try giving someone first aid or a lesson.')
      : tr('Try a lean year in A/B. Compare both futures and choose which one to keep.')
    const change = invent && scene.open ? tr('Follow new signals and tools in Changes. The world stays in the Stone Age.') : invent
      ? tr('Check Changes for births, first words and up to {0} inventions. The world stays in the Stone Age.', limit)
      : tr('Watch families grow, camps move and signals spread. This world stays in the Stone Age.')
    panel.innerHTML = `
      <div class="welcomeSplit">
        <div class="welcomeArt">
          <div class="welcomeIdentity">${logo} GENESIS</div>
          <div class="welcomeCensus">${carving('living',18)} ${tr('People')} <b>${living}</b>
            ${carving('camps',18)} ${tr('Camps')} <b>${camps}</b></div>
        </div>
        <div class="welcomeCopy">
          <div class="welcomeTools">${languagePicker()}<button data-welcome="skip" aria-label="${tr('Close')}">${icon('close')}</button></div>
          <small>${scene.live ? tr('Living world')+' · '+scene.model+tr('Seed')+' '+scene.seed : tr('Your first task')}</small>
          <h1 id="welcomeTitle">${hunt ? tr('Follow the hunt') : sketch ? tr('Catch a moment') : tr('Follow a day in camp')}</h1>
          <p id="welcomeGoal">${goal}</p>
          <ul>
            ${hint(carving('living'),scene.live ? tr('Open Memory to see a close choice and replay it.') : tr('You set the conditions. People decide based on needs and memory, without a neural network.'))}
            ${hint(carving('clock'),change)}
            ${hint(icon('layer',20),influence)}
          </ul>
          <div class="welcomeActions"><button data-welcome="start">${icon('step',18)}${tr('Follow {0}', name)}</button>
          <button data-welcome="cinema" title="${tr('Watch in cinema mode')}">${filmIcon}${tr('Cinema')}</button></div>
          <p class="welcomeNote"><span>${tr('Cinema automatically follows stories as they unfold.')}</span> ${hunt ? tr('The quiz is optional. No bets or prizes.') : tr('Open Changes by the clock to see how the island grows.')}</p>
        </div>
      </div>`
  }
  function finish(begin, film = false) {
    if (!panel.open) return
    const current = scene
    panel.close()
    panel.replaceChildren()
    scene = null
    if (!dismissed) {
      dismissed = true
      if (parent !== window) parent.postMessage(seen, location.origin)
      else {
        try { localStorage.setItem(seen, '1') } catch { /* Remember for this page only. */ }
      }
    }
    start(begin ? current.person : null, film)
  }
  panel.onclick = e => {
    const button = e.target.closest('button[data-welcome]')
    if (button) finish(button.dataset.welcome !== 'skip', button.dataset.welcome === 'cinema')
  }
  panel.oncancel = e => {
    e.preventDefault()
    finish(false)
  }
  return {
    get open() { return panel.open },
    show(timeline, person, hunt, manual = false) {
      if (!person || panel.open || (!manual && dismissed)) return
      const w = timeline.current
      scene = { person, hunt, live:!!w.living, model:w.wildlifeResponse && w.limits?.adaptation ? html(w.limits.adaptation)+' · ' : '', seed:w.origin, sketch: observation(w, person), ...resources(w), challenge: !!timeline.origin.gameId, open:!!w.openCulture, invent: !!w.innovation }
      paint()
      panel.showModal()
      panel.querySelector('[data-welcome=start]').focus({ preventScroll:true })
    },
    relabel() {
      if (!panel.open) return
      paint()
      panel.querySelector('[data-language]').focus({ preventScroll:true })
    },
  }
}
