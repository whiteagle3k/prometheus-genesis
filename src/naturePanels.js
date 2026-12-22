import { t } from './natureText.js'
import { translate as tr } from './i18n.js'
import { icon, face } from './icons.js'
import { html } from './names.js'
import { techniques } from './innovation.js'
import { actions, season, seasons, YEAR, age } from './world.js'
import { forecastKind, stops, firstHour } from './natureRun.js'
import { moment } from './natureWeather.js'

const two = n => String(n).padStart(2,'0')
export const date = hour => tr('Year {0}',1+Math.floor(hour/YEAR))+' · '+tr('Day {0}',1+Math.floor(hour%YEAR/24))
export const clock = hour => two(hour%24)+':00'
const title = text => '<h1 tabindex="-1">'+text+'</h1>'
const info = text => '<p>'+text+'</p>'
const row = (key,n) => '<div class="nr"><span>'+t(key)+'</span><b>'+n+'</b></div>'
const block = content => '<div class="nStats">'+content+'</div>'
export const button = (cmd, value, cls='') =>
  '<button class="'+cls+'" data-n="'+cmd+'">'+value+'</button>'
const next = (cmd,label) => button(cmd,label+icon('next',16),'nPrimary')
const note = label => '<div class="nNote">'+label+'</div>'
const detail = (label, text) => '<details><summary>'+label+'</summary>'+info(text)+'</details>'
const symbol = {rain:'rain',wind:'fire',cold:'moon',spring:'sun',river:'rain',drought:'sun'}
const mark = kind => icon(symbol[kind],18)
const tag = (kind,label) => '<div class="nTag">'+mark(kind)+label+'</div>'
const mood = w => tr(seasons[season(w)])

function figures(w,kind) {
  const d = w.natureDynamics
  const s = moment(w)
  if (kind === 'rain') return block(
    row('springWater', Math.floor(s.spring)+' / 110')+
    '<div class="nTrack"><i style="width:'+100*s.spring/110+'%"></i></div>'+
    row('food',s.food)+row('wood',s.wood))
  if (kind === 'wind' && d?.kind === 'wind' && w.time < d.start+48)
    return block(row('flames',d.fire?.cells.length ?? 0)+row('burned',d.stats.burned)+
      row('fled',d.stats.animalsFled)+row('lost',Math.round(d.stats.woodLost)))
  const water = w.springs.reduce((sum,c)=>sum+c.amount,0)
  const extra = d?.kind===kind && w.time<d.start+48 && (
    kind === 'river' ? row('fishMoved',d.stats.fishMoved) :
    kind === 'cold' ? row('downhill',d.stats.downhill) : '')
  return block(row('island',s.islandFood)+row('water',Math.floor(water))+
    (kind === 'drought' ? row('thirst',w.people.filter(p=>!p.died && p.thirst>75).length) :
      kind === 'spring' && d?.kind === 'spring' ? row('growth',Math.floor(d.stats.newGrowth)) :
      row('campfires',w.tribes.filter(c=>c.size && c.fire>0).length))+(extra||''))
}

function decision(w) {
  const kind = forecastKind(w)
  return tag(kind,mood({time:w.time+1})+' · '+t('nature'))+
    (kind === 'rain' ? title(t('rainQ')) : title(t(kind)))+info(t(kind+'Hint'))+
    figures(w,kind)+(w.time === firstHour ? '<div class="nGoal">'+t('goal',w.tribes[5].food)+'</div>' : '')+
    '<div class="nOptions">'+button('now',t(kind==='rain'?'letRain':'now'),'nPrimary')+
    button('delay',t(kind==='wind'?'laterWind':'later'))+'</div>'+note(t('rule'))
}

export function rainPerson(w, n) {
  const person = w.people[n < 23 ? 68 : 69]
  return !person.died ? person : w.people.find(p => !p.died && p.tribe === 5)
}

function firstStory(w, event, n) {
  const s = moment(w), {before,night} = event
  const p = rainPerson(w,n)
  const follow = p ? t('follow',personName(p)) : t('next')
  if (n === 0) return [t(s.rain?'nowWet':'nowDry'),
    s.spring===before.spring ? t('steady',s.spring) : t('filled',before.spring,s.spring),follow]
  if (n === 23) return [t('tonight'),t('stores',before.food,s.food),follow]
  if (n === 47) return [t('result'),t('twoDays',night.fish-before.fish,s.fish-night.fish,before.food,s.food)]

  // A load is still in transit. Only the camp ledger counts deliveries.
  const ledger = w.tribes[5].ledger, start = n < 24 ? before : night
  const delivered = [s.fish-start.fish,ledger.meat-start.meat,ledger.fruit-start.plants]
  const text = delivered.some(Boolean) ? t('delivered',...delivered) : t('empty')
  const action = p?.load ? tr('Carrying')+' '+html(tr(p.cargo || (p.load<0?'water':'food')))+' × '+Math.abs(p.load) :
    p && tr(actions[p.action === 'home' ? 'return' : p.action])
  return [p ? personName(p)+' · '+action : t('rain'),text,t(n===10?'dusk':n===18?'check':'finish')]
}

function ledger(w,b) {
  const l = w.tribes[5].ledger
  const fish = l.fish-b.fish, plants = l.fruit-b.plants, meat = l.meat-b.meat, spoiled = l.spoiled-b.spoiled
  return detail(t('ledger'),t('tally',fish,plants,meat,spoiled,b.food+fish+plants+meat-spoiled-w.tribes[5].food))
}

function memory(w, subject) {
  const person = w.people[subject]
  if (!person) return ''
  const name = html(person.name)
  const label = text => '<div class="nGoal">'+text+'</div>'
  if (person.born === w.time) return label(t('birth',name))
  for (const e of Object.values(w.innovation.first)) {
    const technique = tr(techniques[e.tech].name)
    if (subject === e.id && e.at === w.time) return label(t('discovery',name,technique))
    const lesson = w.innovation.stats[e.tech].firstLesson
    if (subject === lesson?.id && lesson.at === w.time)
      return label(technique + ' · ' + t('teaches',html(w.people[lesson.teacher].name),name))
  }
  return ''
}

export function story(run,ask,subject) {
  const w = run.current
  const event = run.entry
  if (run.exhausted) return title(t('complete'))+figures(w,'end')+next('journal',t('journal'))
  if (run.canChoose && (ask || w.time !== 287)) return decision(w)
  if (!event) return title(t('rain'))+figures(w,'rain')+next('latest',t('latest'))
  const {kind,start,index,delay,before} = event
  const n = w.time - start
  const d = w.natureDynamics
  const points = stops(index)
  const nextAt = points.find(offset => offset>n)
  let heading = t(kind), text, label = t('next')
  if (index === 0 && points.includes(n)) {
    ;[heading,text,label] = firstStory(w,event,n)
  } else if (n>=47) {
    heading = t(n === 47 ? 'result' : 'since')
    const s = moment(w)
    text = t('effects',before.islandFood,s.islandFood,w.counts.births-before.births,w.counts.deaths-before.deaths)
  } else if (kind === 'wind') {
    heading = t(d.fire?.cells.length ? 'fire' : 'embers')
    text = t(!d.fire?'noFire':d.fire.cells.length?'smoke':'scar')
  } else {
    heading = t(n<24 && delay ? 'soon' : n>=24 && !delay ? 'over' : 'active')
    text = t(kind+'Hint')
  }
  const last = nextAt === undefined
  const jumps = points.map((offset,i) => {
    const at = start+offset
    const active = offset<=n && (points[i+1]??Infinity)>n
    const text = '<i></i>'+clock(at).slice(0,2)
    return '<button data-n="go:'+at+'" aria-label="'+date(at)+' · '+clock(at)+'" '+
      (at>run.latest.time?'disabled ':'')+(active?'aria-current="step"':'')+'>'+text+'</button>'
  }).join('')
  return memory(w,subject)+tag(kind,t(kind)+' · '+t(delay?'shift':'normal'))+title(heading)+info(text)+
    figures(w,kind)+(kind==='rain' && n>=47 ? ledger(w,before) : '')+
    '<div class="nSteps">'+jumps+'</div>'+
    (run.reviewing ? next('latest',t('latest')) :
      next(last?'decision':'next', last?t('choose'):label))
}
export const personName = p => html(p.name)
const personCard = (w,p,cmd) => button(cmd,
  face(p,age(w,p))+'<span><b>'+personName(p)+'</b><small>'+html(w.tribes[p.tribe].name)+' · '+
  t(p.died?'died':'alive',age(w,p))+'</small></span>'+icon('next',16),'nLine nPerson')

export function family(run,subject) {
  const w = run.current
  const p = w.people[subject] ?? w.people[run.person] ?? w.people[68]
  const parents = p.parents.map(i=>w.people[i]).filter(Boolean)
  const children = w.people.filter(c=>c.parents.includes(p.id))
  const kin = list => list.map(c=>personCard(w,c,'person:'+c.id)).join('')
  const when = (hour,label) => hour>=firstHour && hour<=w.time ? button('go:'+hour+':'+p.id,
    icon('rewind',16)+t(label)+' · '+date(hour),'nLine') : ''
  const firsts = Object.values(w.innovation.first)
  let result = tag('spring',t('family'))+personCard(w,p,'focus:'+p.id)+
    (p.id === run.person ? note('★ '+t('follow',personName(p))) :
      next('pin:'+p.id,'☆ '+t('marked')))+
    when(p.born,'born')+when(p.died-1,'last')+
    (parents.length ? '<h3>'+t('parents')+'</h3>'+kin(parents):'')+
    '<h3>'+t('desc')+' · '+children.length+'</h3>'+kin(children)+
    '<h3>'+t('skills')+'</h3>'
  for (const e of firsts) {
    const inventor = w.people[e.id], lesson = w.innovation.stats[e.tech].firstLesson
    const users = w.people.filter(c=>!c.died && c.know?.[e.tech]).length
    const text = personName(inventor)+' · '+tr(techniques[e.tech].name)
    if (e.at < firstHour) continue
    result += button('go:'+e.at+':'+e.id,icon('rewind',16)+'<span>'+text+'<small>'+
      t('users',users)+(inventor.died && users?' · '+t('survived'):'')+'</small></span>','nLine')
    if (lesson) result += button('go:'+lesson.at+':'+lesson.id,
      icon('book',16)+t('teaches',personName(w.people[lesson.teacher]),personName(w.people[lesson.id])),'nLine')
  }
  if (!firsts.length) result += note(t('none'))
  return result+note(t('familyTip'))+next(run.reviewing?'latest':'journal',t(run.reviewing?'latest':'journal'))
}

export function journal(run,available,confirm) {
  if (confirm) return title(t('resetAsk'))+next('cancel',t('back'))+button('reset',t('reset'),'nLine')
  const w = run.current
  const home = w.people[run.person]
  const chapters = run.history.filter(e=>e.start<=w.time).reverse().map(e => {
    const at = e.start+(e.kind === 'wind' ? 10 : 0)
    const result = e.after && e.start+47 <= w.time ?
      ' · '+tr('People')+' '+e.before.people+' → '+e.after.people : ''
    return button('go:'+Math.min(w.time,at),mark(e.kind)+
      '<span><b>'+t(e.kind)+'</b> · '+date(e.start)+'<small>'+t(e.delay?'shift':'normal')+result+
      '</small></span>'+icon('rewind',16),'nLine')
  })
  return tag('spring',t('journal'))+
    (home ? personCard(w,home,'person:'+home.id):'')+
    block(row('island',moment(w).islandFood)+
      '<div class="nr">'+tr('Births')+' <b>'+w.counts.births+'</b></div>'+
      '<div class="nr">'+tr('Deaths')+' <b>'+w.counts.deaths+'</b></div>')+
    (run.reviewing ? next('latest',t('latest')) : run.exhausted ? '' :
      '<div class="nOptions">'+button('year',t('observe'))+button('decade',t('fast'))+'</div>'+note(t('unattended')))+
    '<h3>'+t('decisions')+' · '+chapters.length+'</h3>'+chapters.join('')+
    note(t('legacy'))+note(t(available?'save':'temp'))+button('confirm',t('reset'),'nLine')
}
