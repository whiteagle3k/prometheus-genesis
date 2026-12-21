import { opening, scenes, moment } from './weather.js'
import { hydrate } from '../../src/resources.js'
import { actions } from '../../src/world.js'
import { view } from '../../src/view.js'
import { carving } from '../../src/illustrations.js'
import { logo } from '../../src/icons.js'

const main = document.querySelector('main')
const label = document.querySelector('aside')
const canvas = document.querySelector('canvas')
const sheet = matchMedia('(max-width:780px) and (orientation:portrait)')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const start = opening(6648)
const initial = moment(start)
const cast = { Meiron: 68, Bani: 69 }
document.querySelector('header').insertAdjacentHTML('afterbegin', logo)
let camera, w = start, chosen, iterator, selected, current = -1
const recorded = []
const targets = [0,1,2,3,6,7]
const steps = ['Front','River','Dusk','Night','Bani','End']
const periods = ['Follow Meiron', 'Follow Meiron to dusk', 'Check the stores', 'Follow Bani tomorrow', 'See the second night']
const row = (name, value) => '<div class="row">'+name+'<b>'+value+'</b></div>'
const stats = (s, prior = s) => '<div class="info">'+row('Lake · water in spring', s.spring+' / 110')+
  '<div class="track"><i style="--before:'+100*prior.spring/110+'%;width:'+100*s.spring/110+'%"></i></div>'+
  row('Heron · food in camp', s.food+' portions')+
  row('Heron · firewood', s.wood)+'</div>'
const line = (who, action) => {
  label.innerHTML = '<strong></strong><div></div>'
  label.children[0].textContent = who
  label.children[1].textContent = action
}
function focus(person) {
  selected = person?.id
  if (person) {
    camera?.focus(person, true)
    const carrying = person.cargo === 'fish' ? 'Carrying fish' :
      person.cargo === 'meat' ? 'Carrying meat' :
      person.cargo === 'water' ? 'Carrying water' :
      person.cargo === 'wood' ? 'Carrying firewood' : actions[person.action]
    line(person.name, carrying + ' · ' + w.tribes[person.tribe].name)
  } else {
    camera?.focus(w.tribes[5])
    line('Heron', 'Camp · ' + w.tribes[5].size + ' people')
  }
}
function scene(title, copy, info, buttons, who, note = '') {
  const hour = String(w.time % 24).padStart(2,'0')
  const icon = w.weather ? 'rain' : w.time % 24 > 20 || w.time % 24 < 6 ? 'moon' : 'sun'
  main.innerHTML = '<div class="card"><small>'+carving(icon,21)+' Spring · Day '+
    (1+Math.floor(w.time/24))+' · '+hour+':00</small><h1 tabindex="-1">'+title+
    '</h1><p>'+copy+'</p>'+info+'<div class="buttons">'+buttons+'</div>'+note+'</div>'
  main.scrollTop = 0
  main.querySelector('h1').focus({preventScroll:true})
  camera?.invalidate()
  focus(w.people[cast[who]])
}
function intro() {
  w = start
  current = -1
  iterator = undefined
  recorded.length = 0
  scene('When should it rain?',
    'Rain will replenish the spring at <b>Lake</b>. At <b>Heron</b>, it makes fishing and tending the fire harder. You choose when it falls. People decide how to respond.',
    stats(initial),
    '<button data-choice="now" class="primary">Let it rain tonight</button>'+
    '<button data-choice="later">Delay the rain by one day</button>',
    'Meiron', '<p class="note">One wet day, one dry. Will Heron finish both days with more food than it has now?</p>')
}
function show(index) {
  const target = targets[index]
  while (recorded.length <= target) {
    const next = iterator.next()
    if (next.done) throw Error('Missing observation')
    recorded.push(hydrate(structuredClone(next.value)))
  }
  current = index
  w = recorded[target]
  const s = moment(w)
  const fish = s.fish - initial.fish
  const wet = chosen === 'now'
  const change = s.food - initial.food
  const result = change === 0 ? 'Full circle' :
    Math.abs(change)+' portion'+(Math.abs(change) === 1 ? '' : 's')+(change > 0 ? ' ahead' : ' short')
  const pages = [
    [wet ? 'Rain on the embers' : 'One more dry day',
      'The spring at Lake rose from <b>'+initial.spring+' to '+s.spring+'</b>. '+
      (wet ? 'The rain is already falling at Heron. Will Meiron bring back another trout?' :
       'Heron has a dry morning ahead. Will Meiron make use of it?'), null],
    [s.meiron[1] === 'fish' ? 'A trout in hand' : 'Back at the river',
      'Meiron was carrying two portions before the weather changed. Those are already in. '+
      (s.meiron[1] === 'fish' ? 'Now there’s another catch to carry home.' : 'At the river, Meiron is trying again.'), 'Meiron'],
    [s.meiron[0] === 'fire' ? 'The fire needs tending' : 'Another trout',
      (s.meiron[0] === 'fire' ? 'Meiron has turned to the fire. Yaram is carrying wood home.' :
       'Meiron has fish in hand. Yaram is out hunting.')+
      ' Heron has received <b>'+fish+' portions of fish</b> since last night.', 'Meiron'],
    ['What about tomorrow?',
      'Heron received <b>'+fish+' fish portions</b> today. The camp now has '+s.food+
      ' portions of food in all. '+(wet ? 'Tomorrow will be dry.' : 'The rain is due at midnight.'), null],
    [s.bani[1] === 'meat' ? 'A hare for Heron' : 'Water for Heron',
      (s.bani[1] === 'meat' ?
        'Bani caught a mountain hare this morning. Two portions of meat are on the way home.' :
        'Bani is carrying water home. No meat has reached Heron since the front arrived.')+
      ' The spring at Lake filled to the brim at midnight.', 'Bani'],
    [result, '', null],
  ]
  const [title, text, actor] = pages[index]
  const end = index === targets.length - 1
  const dayOne = end && moment(recorded[3])
  const story = end ? 'You '+(wet ? 'let the front arrive' : 'held the front back')+
    '. Heron received <b>'+(dayOne.fish - initial.fish)+' fish portions</b> on the first day and <b>'+
    (s.fish - dayOne.fish)+'</b> on the second. Its stores '+(s.food >= initial.food ? 'rose' : 'fell')+
    ' from '+initial.food+' to '+s.food+' portions across all foods.' : text
  const nav = '<div class="steps" aria-label="Recorded moments">'+steps.map((step,i) =>
    '<button data-index="'+i+'" '+(index === i ? 'aria-current="step"' : '')+
    (targets[i] >= recorded.length ? ' disabled' : '')+'>'+step+'</button>').join('')+'</div>'
  const next = end ? '<button class="primary" data-review>Revisit the river</button>'+
    '<button data-restart>Start a new run</button>' :
    '<button class="primary" data-next>'+periods[index]+' →</button>'
  const prior = index === 0 ? initial : moment(recorded[targets[index-1]])
  const ledger = w.tribes[5].ledger
  const difference = key => ledger[key] - start.tribes[5].ledger[key]
  const plants = difference('fruit'), meat = difference('meat'), lost = difference('spoiled')
  const used = initial.food + fish + plants + meat - lost - s.food
  const note = end ? '<details><summary>Where did the food go?</summary><p>Heron started with '+initial.food+
    ' portions. People brought in '+fish+' of fish, '+plants+' of plants and '+meat+' of meat. '+
    lost+' spoiled. The remaining net use was '+used+' portions, including meals and travel supplies.</p>'+
    '<p>You chose which of two days was wet. In this model, rain fills springs faster, speeds up fire decay and cuts the catch chance by 30% on casts where the fisher keeps their footing. People choose their own jobs. Food stocks also reflect meals, spoilage and other deliveries.</p><p>Watch now · seed 6648 · 48-day year. This offline experiment has no effect on a saved world.</p></details>' : ''
  scene(title, story, stats(s, prior)+nav, next, actor, note)
}
main.onclick = e => {
  const b = e.target.closest('button')
  if (!b || b.disabled) return
  if (b.hasAttribute('data-choice')) {
    if (iterator) return
    chosen = b.dataset.choice
    iterator = scenes(start, chosen === 'later')
    show(0)
  } else if (b.hasAttribute('data-next')) show(current + 1)
  else if (b.hasAttribute('data-index')) show(Number(b.dataset.index))
  else if (b.hasAttribute('data-review')) show(1)
  else if (b.hasAttribute('data-restart')) intro()
}

function draw() {
  const box = main.getBoundingClientRect()
  const offsets = sheet.matches ? [0,(innerHeight - box.top - 48)/2] : [(innerWidth - box.left)/2,0]
  camera.draw(w, 1, elapsed, reduced.matches ? 0 : clock, selected, ...offsets)
}
let last = performance.now(), clock = 0, elapsed = 0
function frame(t) {
  elapsed = Math.max(0, Math.min(0.1, (t-last)/1000))
  last = t
  clock += elapsed
  draw()
  requestAnimationFrame(frame)
}
if (canvas.getContext('webgl2', {antialias:true, powerPreference:'high-performance'})) {
  camera = view(canvas, id => {
    if (Number.isInteger(id) && w.people[id]) focus(w.people[id])
  }, () => { selected = undefined; line('Island', 'Free camera') }, start.sites)
  requestAnimationFrame(frame)
} else {
  canvas.hidden = true
  document.querySelector('header span').textContent = 'Text mode · WebGL 2 unavailable'
}
intro()
