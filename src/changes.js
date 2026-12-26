import { translate as tr } from './i18n.js'
import { actions } from './world.js'
import { techniqueName } from './cultureLabels.js'
import { techniques } from './innovation.js'
import { html } from './names.js'
import { icon } from './icons.js'
import { carving } from './illustrations.js'
import { yearHours } from './species.js'
import { sketches } from './fieldNotes.js'

// Compare the inspected hour to this timeline's start, which can itself be
// a checkpoint. Do not count an adult arriving from outside as a birth.
const starts = new WeakMap()
const occupied = w => w.tribes.filter(c => c.size > 0).length
export function changes(timeline) {
  const w = timeline.current
  if (!starts.has(timeline)) {
    const first = JSON.parse(timeline.first)
    starts.set(timeline, {
      people: first.people.filter(p => !p.died).length,
      camps: occupied(first),
    })
  }
  let births = 0, deaths = 0, living = 0, skilled = 0
  for (const p of w.people) {
    if (!p.external && p.born > timeline.start) births++
    if (p.died > timeline.start) deaths++
    if (p.died) continue
    living++
    if (p.know && Object.keys(p.know).length) skilled++
  }
  const inventions = Object.values(w.innovation?.first ?? {}).sort((a,b) => a.at - b.at)
  return { start:starts.get(timeline), living, births, deaths, camps:occupied(w), skilled, inventions }
}

export function changePanel(timeline, date, hour, offerNature = false) {
  const w = timeline.current
  const { start, living, births, deaths, camps, skilled, inventions } = changes(timeline)
  const signal = w.innovation?.signal
  const row = (action, title, detail, mark = '') => {
    const text = '<span><b>'+title+'</b><small>'+detail+'</small></span>'
    return action
      ? '<button data-a="'+action+'">'+mark+text+icon('next',16)+'</button>'
      : '<div>'+text+'</div>'
  }
  const scene = (event, title, tech = '') => {
    const at = event.at
    const name = html(w.people[event.id].name)
    return row(at >= timeline.start ? 'pastIdea:'+at+(tech ? ':'+tech : '') : null, title,
      name+' · '+date(at)+' · '+hour(at), icon('rewind',18))
  }
  const summary = (label,before,after) =>
    '<div><small>'+label+'</small><b>'+before+' → '+after+'</b></div>'
  const total = Object.keys(techniques).length
  const count = sketches(timeline,w.time).length
  const recent = w.living && w.people.filter(p=>p.deliberations?.[0]?.at>=timeline.start)
    .sort((a,b)=>b.deliberations[0].at-a.deliberations[0].at).slice(0,3)
  // Teacher choices can be months older than a resident's four recent decisions.
  const taught = []
  if(w.living?.teacher) {
    for(const [at,answers] of Object.entries(w.living.record).reverse()) {
      if(+at<timeline.start || taught.length>=3) break
      for(const [key,d] of Object.entries(answers)) {
        if(!key.startsWith('p') && !key.startsWith('s')) continue
        const person=w.people[Number(key.slice(1))]
        taught.push(row('deliberation:'+person.id+':'+at,html(person.name)+' · '+tr(actions[d.pick]),
          'Gemini Decision 2 · '+date(+at)+' · '+hour(+at),icon('rewind',16)))
        if(taught.length===3) break
      }
    }
  }
  const stamp = tr('Since the start')+' → '+date(w.time)+' · '+hour(w.time)
  return '<section class="worldChanges"><small>'+stamp+'</small>'+
    '<div class="thenNow">'+summary(tr('People'),start.people,living)+summary(tr('Camps'),start.camps,camps)+'</div>'+
    row('journal:world:0', tr('Population history'),tr('Births')+' '+births+'　'+tr('Deaths')+' '+deaths,icon('people',18))+
    (w.living ? '<h3>'+tr('Living world')+' · '+(w.wildlifeResponse && w.limits?.adaptation ? html(w.limits.adaptation)+' · ' : '')+tr('Seed')+' '+w.origin+'</h3>'+
      row(null,tr('Close decisions'),tr('Local choice')+' '+w.living.local+
        (w.living.teacher ? ' · Gemini '+w.living.teacher+' · '+tr('Learned locally')+' '+w.living.learned : ''))+
      taught.join('')+
      (w.community ? w.people.filter(p=>p.lastEncounter?.at>=timeline.start)
        .sort((a,b)=>b.lastEncounter.at-a.lastEncounter.at).slice(0,2).map(p=>{
          const d=p.lastEncounter
          return row('deliberation:'+p.id+':'+d.at,html(p.name)+' · '+html(tr(d.facts.prey))+' · '+html(tr(actions[d.pick])),
            date(d.at)+' · '+hour(d.at)+' · '+html(tr('Risk {0}/4 · Stamina {1}/4 · Allies {2}',
              d.facts.risk,d.facts.stamina,d.facts.allies)),icon('rewind',16))
        }).join(''):'')+
      recent.map(p=>{
        const d=p.deliberations[0]
        return row('deliberation:'+p.id+':'+d.at,html(p.name)+' · '+tr(actions[d.pick]),
          date(d.at)+' · '+hour(d.at)+' · '+tr('Alternative')+' · '+tr(actions[d.other]),icon('rewind',16))
      }).join('') : '')+
    (w.innovation ?
      '<h3>'+tr('First words and tools')+'</h3>'+
      (signal ? scene(signal, tr('First signal')+' · “'+html(signal.form)+'”') : '')+
      inventions.map(event => scene(event,techniqueName(w,event.tech),event.tech)).join('')+
      row('inventions', tr('Inventions')+' · '+inventions.length+(w.openCulture?'':'/'+total),
        tr('Living people who know a technique · {0}',skilled),icon('fire',18))+
      (w.openCulture || inventions.length < total ?
        row('newTool',tr('Find the next invention'),tr('Runs time forward for up to 20 years. Pause to stop.'),icon('step',18)) : '') : '')+
    '<h3>'+tr('Try it yourself')+'</h3>'+
    (offerNature ? row('playNature',tr('Play as Nature'),tr('A separate story. Choose when the rain falls and see who brings dinner home.'),carving('rain',20)) : '')+
    row('album',tr('Field journal')+' · '+count+'/6',tr('Follow a scene for two seconds to collect a sketch.'),icon('book',18))+
    (timeline.origin.gameId
      ? row('fork',tr('Decisions · B'),tr('Spend crystals on decisions. Try giving someone first aid or a lesson.'),icon('layer',18))
      : row('fork',tr('Compare two futures'),tr('Try a lean year in A/B. Compare both futures and choose which one to keep.'),icon('layer',18)))+
    '<p>'+tr('Each year lasts {0} days. Ten years can change a family. Inherited traits shift over generations.',yearHours(w)/24)+'</p></section>'
}

// A small, steady light survives fast-forward. It is local to this view,
// not a reward or an event stored in the simulated world.
const seenAt = new WeakMap()
export function markChanges(button, timeline, reading) {
  const { current:w, start } = timeline
  if (reading) seenAt.set(timeline,w.time)
  const since = seenAt.get(timeline) ?? start
  const lab = w.innovation
  const fresh = !!lab && (lab.signal?.at > since ||
    Object.values(lab.first).some(event => event.at > since))
  button.classList.toggle('unread',fresh)
  const label = tr('What changed?') + (fresh ? ' · '+tr('New discovery') : '')
  if (button.title !== label) {
    button.title = label
    button.setAttribute('aria-label', label)
  }
}
