import { translate as tr } from './i18n.js'
import { html } from './names.js'
import { plate } from './illustrations.js'
import { sleeping, atBed, atWork } from './staging.js'
import { huntingKey } from './dynamics.js'
import { dist, clearPath } from './island.js'

const titles = {
  fish: 'River spear', forage: 'Wild harvest', hunt: 'On the trail',
  carry: 'Bringing it home', sleep: 'Under shelter', wolf: 'Wolf hunt', wood: 'Firewood',
}
export const sceneTitle = key => tr(titles[key])
const keys = w => ['fish', 'forage', 'hunt', 'carry', 'sleep', w.foodWeb ? 'wolf' : 'wood']
// The hourly target ledger is cleared on every tick. An alarm or a missed
// strike can already have put that exact target into flight by the time the
// observer sees the hour. Frame the escape without restarting the chase.
export function wolfEncounter(w, wolf) {
  if (!w.foodWeb || !wolf || wolf.kind !== 7 || wolf.dead || wolf.mate ||
      wolf.migrating || wolf.flee > w.time || !wolf.adult(w.time)) return
  const uid = w.packs?.targets?.[huntingKey(wolf)]
  if (uid == null) return
  const prey = w.animals.find(a => a.uid === uid)
  if (!prey || prey.dead || (prey.evade > w.time && !(prey.flee > w.time))) return
  if (dist(wolf,prey) < 17 && clearPath(wolf,prey)) return prey
}
export function observation(w, p) {
  if (!p || p.died || p.dead) return
  if (p.type === 'animal') {
    if (wolfEncounter(w,p)) return 'wolf'
    return
  }
  if (p.load) return 'carry'
  if (sleeping(p) && atBed(p)) return 'sleep'
  if (p.action === 'hunt' && p.hunting != null && w.animals.some(a => a.uid === p.hunting && !a.dead)) return 'hunt'
  if (atWork(w,p) && (p.action === 'fish' || p.action === 'forage' || (!w.foodWeb && p.action === 'wood')))
    return p.action
}
export function subject(w, key) {
  const actors = key === 'wolf' ? w.animals : w.people
  return actors.find(p => observation(w,p) === key)
}

// A bounded set of observer bookmarks, separate from the model and RNG.
// Never carry a future sketch into a historical save or another timeline.
const books = new WeakMap()
function book(timeline) {
  if (!books.has(timeline)) books.set(timeline,new Map())
  return books.get(timeline)
}
export function readSketches(timeline, rows) {
  if (!Array.isArray(rows)) return
  const allowed = keys(timeline.latest)
  for (const row of rows.slice(0,allowed.length)) {
    if (!row || !allowed.includes(row.key) || !Number.isInteger(row.id) || row.id < 0 ||
        !Number.isInteger(row.at) || row.at < timeline.start || row.at > timeline.latest.time) continue
    book(timeline).set(row.key, {key:row.key, id:row.id, at:row.at})
  }
}
export function sketches(timeline, until) {
  return [...book(timeline).values()].filter(e => e.at <= until)
}
export function fieldNotes(button, toast, date, hour) {
  const count = button.querySelector('b')
  let session, current, previous, began, held = 0, timer
  function sync(timeline) {
    const n = book(timeline).size
    if (timeline !== session) {
      session = timeline
      button.classList.remove('drawing')
      current = previous = null
      toast.hidden = true
    }
    const progress = n + '/6'
    if (count.textContent !== progress) {
      count.textContent = progress
      button.querySelectorAll('i').forEach((el,i) => el.classList.toggle('filled', i < n))
    }
    button.title = tr('Field journal') + ' · ' + progress + ' · J'
    button.setAttribute('aria-label', button.title)
  }
  return {
    sync,
    lookup: (timeline,key) => book(timeline).get(key),
    body(timeline) {
      const w = timeline.current, pages = book(timeline)
      const intro = pages.size === 6 ? 'All six sketches collected.' :
        'Follow a scene for two seconds at 1× or slower. Select a sketch to revisit it.'
      return '<div class="folioHead"><b>'+pages.size+' / 6</b><p>'+tr(intro)+'</p></div><div class="folio">'+
        keys(w).map(key => {
          const entry = pages.get(key), available = !entry && subject(w,key)
          const status = entry ? 'Return to scene' : available ? 'Watch now' : 'Find · up to 7 days'
          const actor = entry && (key === 'wolf' ? tr('Gray wolf')+' #'+entry.id :
            timeline.latest.people[entry.id]?.name || '#'+entry.id)
          const action = entry || available ? 'sketch:' : 'findSketch:'
          return '<button data-a="'+action+key+'" class="'+(entry ? 'ink' : available ? 'live' : 'dormant')+
            '">'+plate(key)+'<b>'+sceneTitle(key)+'</b>'+
            (entry ? '<small>'+html(actor)+' · '+date(entry.at)+' · '+hour(entry.at)+'</small>' : '')+
            '<span>'+(entry ? '↶ ' : available ? '▶ ' : '» ')+tr(status)+'</span></button>'
        }).join('')+'</div>'
    },
    observe(timeline, actor, dt) {
      if (session !== timeline) sync(timeline)
      if (!actor && !current) return
      const w = timeline.current, key = observation(w,actor), pages = book(timeline)
      if (!key || pages.has(key)) {
        if (current) button.classList.remove('drawing')
        current = previous = null
        return
      }
      if (key !== current || previous !== actor) {
        current = key
        previous = actor
        began = w.time
        held = 0
        button.classList.add('drawing')
      }
      held += dt
      button.style.setProperty('--draw', Math.min(1, held / 2))
      if (held < 2) return
      pages.set(key,{ key, at:began, id:key === 'wolf' ? actor.uid : actor.id })
      sync(timeline)
      button.classList.remove('drawing')
      current = previous = null
      toast.innerHTML = plate(key)+'<span><small>'+tr(pages.size === 6 ? 'All six sketches collected.' : 'Sketch added')+
        '</small><b>'+sceneTitle(key)+'</b></span>'
      toast.hidden = false
      clearTimeout(timer)
      timer = setTimeout(() => {toast.hidden = true}, 3400)
    },
  }
}
