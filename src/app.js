import {interventions} from './inventionTrial.js'
import {mammothScene} from './annualPersistence.js'
import { leaderOf, localPairs } from './bands.js'
import { scoutReplay } from './scoutReplay.js'
import { expert, payoff } from './adaptation.js'
import { gloss } from './cultureLabels.js'
import { fieldNotes, sketches, readSketches, subject, sceneTitle, wolfEncounter } from './fieldNotes.js'
import { visionProfile, HUMAN_VISION } from './vision.js'
import { documentary, filmIcon } from './cinema.js'
import { liveScenes } from './liveScenes.js'
import { introduction } from './welcome.js'
import { changePanel, markChanges } from './changes.js'
import { carving } from './illustrations.js'
import { atlas } from './atlas.js'
import { familyTree } from './familyTree.js'
import { affinity, receptive, threshold } from './affinity.js'
import { masterLine } from './crystalCulture.js'
import { effects, colors, specialistUses, uses } from './magic.js'
import { hungerKcal, totalKcal } from './nutrition.js'
import { campDiet, kcal, islandArmTitle } from './nutritionPanel.js'
import { huntingKey } from './dynamics.js'
import { chased } from './wolves.js'
import { ideaPanel, moments } from './ideas.js'
import { localForm } from './localForm.js'
import { rewards } from './rewards.js'
import { careLoad, thrust } from './subsistence.js'
import { editHero, attachHistory, danger } from './heroes.js'
import { heroPanel, heroActions, fateActions, watched } from './heroPanel.js'
import { raceTitle, racePanel } from './racePanel.js'
import { followJob, prepareJob, followResult, jobButtons, activities } from './storyline.js'
import { sleeping } from './staging.js'
import { displayBust } from './bust.js'
import { spotlight, nextSubject } from './spotlight.js'
import { recordText } from './recordText.js'
import { audioButtons, refreshAudio, pauseSound } from './sound.js'
import { translate as tr, language, languagePicker, setLanguage, bindLabels } from './i18n.js'
import { evolution, knowHow } from './evolutionPanel.js'
let evolutionTab = 0,
  focusScore = null
import { experimentPanel } from './experimentPanel.js'
import { balance, beginGame, reconnect } from './experiments.js'
import { populations, mixed, shares, average, dominant } from './ancestry.js'
import { labSetup, labSeed, notebook, evidence, lesson, originsCard } from './fieldLab.js'
import { yearHours } from './species.js'
import { timeZoom, realTime, findActivity, rate, quickRates, playbackFor, shortRate } from './timeZoom.js'
import { activity, forecast, displayDistance } from './observation.js'
import { html, nameLimit, campName } from './names.js'
import { activePace } from './walking.js'
import { sceneMetre } from './sceneScale.js'
import { activate } from './island.js'
import { layoutFor, formatPoint, coordinates } from './earth.js'
import { builder, householdPresets } from './wizard.js'
import { zoneFor, geographies, supplies, defaultSetup } from './scenarios.js'
import { allLimitArms } from './bottlenecks.js'
import { freshWatch, rangeTrial, mainlandRegions, annualIsland, annualSeeds, annualVariants, studySeeds, studyVariants, seasonalVariants, resilienceVariants, hourlyVariants, riverVariants } from './annualPersistence.js'
import { relations, grievance } from './encounters.js'
import { historyPanel, describeEvent } from './historyPanel.js'
import { shiftMonth, resources, archive, archived, campDeltas } from './chronicle.js'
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
let mineralIndex = 0
let ecoTab = 0,
  animalId = null,
  kind = 0
import { create, familyStats, DAY, age, actions, season, beasts } from './world.js'
import { opening,openWorld } from './watchAgents.js'
import { decisionsFor } from './living.js'
import council from './watch78.json' with {type:'json'}
import { view } from './view.js'
import { observer } from './observer.js'
import { weight as loadWeight } from './fieldCamp.js'
import { localSpecies } from './species.js'
import { clamp, dist, staminaPace } from './island.js'
import { sleepReference } from './stamina.js'
import { traits, midparent, copies } from './traits.js'
import { icon, logo, face } from './icons.js'
const $ = (s) => document.querySelector(s),
  hud = $('#hud'),
  panel = $('#panel')
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
const stillSky = playbackFor(100)
let movementLimit = 12,
  bookTab = 0,
  campTab = 0
import {newWorld} from './launch.js'
const studyParams = new URLSearchParams(location.search)
const huntLesson = studyParams.get('launch') === 'hunt'
const mammothLesson=studyParams.get('launch')==='mammoths'
const launch = huntLesson || mammothLesson ? 'watch' : studyParams.get('launch')
const liveWatch = launch==='watch' && !huntLesson &&
  (location.pathname==='/view/demo' || location.protocol==='file:' || location.pathname.endsWith('/Genesis.html'))
const requestedSeed = studyParams.get('seed')
const watchSeed = !liveWatch ? 6648 : mammothLesson ? mammothScene.seed :
  /^\d{1,10}$/.test(requestedSeed) && +requestedSeed<=4294967295 ? +requestedSeed :
  crypto.getRandomValues(new Uint32Array(1))[0]
const localGame = location.protocol === 'file:' || location.pathname.endsWith('/Genesis.html')
const studySeed = Number(studyParams.get('seed'))
const fieldReplay = launch==='scout' && (localGame || location.pathname==='/view/demo') &&
  [3701,5869].includes(studySeed)
const studyArm = studyParams.get('arm')
const rangeStudy = studyParams.get('study')==='range' && studySeeds.includes(studySeed) &&
  (['A','B','R','D','E','F','Q','S','H','T','W','L','P','J','K','V','X','Y','Z','AA','AB','AC','AD',...allLimitArms].includes(studyArm) || (studyArm==='C' && Object.hasOwn(mainlandRegions,studySeed)))
const legacyStudy = annualSeeds.includes(studySeed) && annualVariants.includes(studyArm)
const islandStudy = studySeeds.includes(studySeed) && (studyArm === 'combined' || studyVariants.includes(studyArm))
const seasonalCopy = studySeeds.includes(studySeed) && (
  studyParams.get('study')==='resilience' && ['seasonal','seasonalCold',...resilienceVariants,...Object.keys(hourlyVariants),...Object.keys(riverVariants)].includes(studyArm)
    ? 'resilience'
    : studyParams.get('study')==='seasonal' && !resilienceVariants.includes(studyArm) &&
      (studyArm==='closed' || seasonalVariants.includes(studyArm)))
const studyLaunch = launch === 'persistence' && (localGame || location.pathname === '/view/demo') &&
  (legacyStudy || islandStudy || seasonalCopy || rangeStudy)
// The same joint rules were D in the two-island comparison and A in the new one.
// The study marker changes the label only. Both references share their saved slots.
const referenceCopy = studyLaunch && studyArm === 'combined' &&
  (!legacyStudy || studyParams.get('study') === 'islands')
const experiment = (world) =>
  world.frontier || (referenceCopy && world.persistence?.mode === 'combined') ? islandArmTitle(world, seasonalCopy) :
  world.persistence ? tr(({wolves:'B · Wolf families',mobility:'C · Camp travel',combined:'D · Both changes'})[world.persistence.mode]) :
  householdPresets[world.households?.profile] ? tr(householdPresets[world.households.profile]) :
  world.dynamics ? tr('Wolf territories and prey') :
  world.herds ? tr('Herds and wolves') :
  world.access ? tr('Foraging routes') :
  world.links ? tr(world.links.mode==='valley'?'Wooded valleys':'Connected camps') :
  world.region ? tr('Seasonal camps') : world.cycle ? tr('Foragers · 365 days') : world.calibration ? tr('Foragers · Field data') : world.nutrition ? tr('Foragers · Calories') : world.foodWeb ? tr('Foragers · Food web') : world.packs
    ? tr('Foragers · Wolf packs')
    : world.innovation
      ? tr('Foragers + inventions')
      : world.demography
        ? tr('Foragers · Demography')
        : world.field
          ? tr('Field trial')
          : world.climate
            ? tr('Matched control')
            : tr('Standard island')
let timeline = opening ?? (liveWatch ? Timeline.fresh(freshWatch(watchSeed,mammothLesson)) : newWorld(watchSeed, ['ideas', 'cord'].includes(launch) ? 'discoveries' : 'combined',
  null, launch === 'watch', launch === 'watch')),
  w = timeline.current,
  reverse = false,
  jumpPerson = null,
  fastForward = null,
  replayEvent = null,
  speed = liveWatch ? realTime : 1,
  paused = false,
  mode = '',
  selected = null,
  tribe = 0,
  tab = 0,
  acc = 0,
  clock = 0,
  toastTimer,
  confirm = ''
if(!opening && liveWatch && !mammothLesson && watchSeed===council.seed)
  decisionsFor(w,{history:council.record})
const btn = (a, t, content, cls = '') =>
  `<button class="${cls}" data-a="${a}" title="${t}" aria-label="${t}">${content}</button>`
const tool = (a, t, i = a) => btn(a, t, icon(i), 'tool')
const two = (n) => String(n).padStart(2, '0')
const date = (n) =>
  tr('Year {0}', 1 + Math.floor(n / yearHours(w))) + ' · ' + tr('Day {0}', 1 + Math.floor((n % yearHours(w)) / 24))
const hour = (n) => two(Math.floor(n % 24)) + ':' + two(Math.floor((n % 1) * 60))
const historyView = historyPanel(date,hour)
const historyButton = (scope,id=0) => btn('journal:'+scope+':'+id, tr('Explore history'),
  icon('rewind',17)+tr(scope==='person'?'Life history':scope==='camp'?'Camp history':'Population history')+icon('next',15),'wide historyButton')
const line = (t, n) => '<div class="line"><span>' + t + '</span><b>' + n + '</b></div>'
const sub = (t) => '<h3>' + t + '</h3>'
const para = (t) => '<p>' + t + '</p>'
const empty = () => para(tr('No observations yet'))
const color = (i) => w.tribes[i]?.color || '#e3c88a'
function note(t) {
  const el = $('#notice')
  el.textContent = t
  el.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800)
}
hud.innerHTML = `
<header><button id="brand" data-a="home" title="Island view">${logo}<span>GENESIS<small>LATE PLEISTOCENE</small></span></button>
<div id="worldBar" class="glass"><div class="dateRow"><div id="calendar"></div>
<button id="progressButton" data-a="changes">${icon('rewind',15)}<span></span></button></div><div id="stocks"></div></div>
<nav class="glass">${tool('people', 'Island population')}${tool('ecology', 'Resources and wildlife', 'paw')}${tool('book', 'Island chronicle')}${tool('save', 'World snapshots')}${tool('help', 'Field guide')}${languagePicker()}</nav></header>
<button id="labTab" data-a="lab" hidden>Field lab · L</button>
<button class="glass" id="album" data-a="album" aria-label="Field journal">${carving('album',26)}
<span>Field journal</span><b></b><em aria-hidden="true">${'<i></i>'.repeat(6)}</em></button>
<button class="glass" id="sketchToast" data-a="album" aria-live="polite" hidden></button>
<canvas id="atlas" tabindex="0" role="application" aria-label="Drag to pan · Arrow keys" title="Drag to pan · Arrow keys" width="420" height="312" hidden></canvas>
<div id="markers"></div>
<div id="chronicle"><button class="caption" data-a="book">${icon('book', 17)} Chronicle ${icon('next', 13)}</button><div id="recent"></div></div>
<div id="playback" class="glass">
<div id="timeZoom" hidden></div>
<div id="reviewBar" hidden></div>
<div id="timeline">
<button data-a="fork" id="forkButton" title="A/B experiments · B">A/B</button>
<button data-a="zoomTime" aria-expanded="false" aria-controls="timeZoom" title="Time zoom · T">Time</button>
${btn('month:-1', 'Back one month · [', '−1mo')}
${btn('yesterday', 'Back one day · Shift + ←', '−1d')}
<input id="seek" type="range" min="8" max="8" step="1" value="8" aria-label="Island timeline">
${btn('tomorrow', 'Forward one day · Shift + →', '+1d')}
${btn('month:1', 'Forward one month · ]', '+1mo')}
${btn('latest', 'Return to the latest hour · End', 'Latest')}
</div>
<output id="replay" hidden></output>
<div id="transport">${tool('previous', 'Back one hour · ←')}${tool('reverse', 'Play backwards · R')}<button data-a="pause" id="pause"></button>${quickRates.map(s => btn('speed:' + s, 'Speed ×' + s, shortRate(s))).join('')}${tool('step', 'Advance one hour · →')}</div></div>
<div id="tools">
<span id="mapRuler" hidden></span>
<button id="compass" data-a="north" title="Face north"><svg width="60" height="60" viewBox="0 0 64 64"><circle cx="32" cy="32" r="23" fill="#101b25a6" stroke="#fff1c574" stroke-dasharray="1 3"/><path fill="#f3d9a1" d="M32 12l6 23-6-4-6 4Z"/><path fill="#c6d1d1" d="M32 52l6-17-6 4-6-4Z"/><text x="32" y="9" font-size="10" text-anchor="middle" fill="#fff1c5">N</text></svg></button>
<div class="glass">${tool('wizard', 'World setup · Edit or randomize')}${tool('region', 'Regional history · 5,000 years', 'layer')}${tool('home', 'Island view · Esc')}${tool('plus', 'Zoom in')}${tool('minus', 'Zoom out')}${btn('cinema','Cinema · H',filmIcon+'<span>Cinema</span>','tool filmLaunch')}${audioButtons()}</div></div>
<div id="liveJobs" class="glass" hidden></div><div id="tasks"></div><div id="fpvHint" class="glass" role="status" hidden></div><div id="follow" class="glass" hidden></div>`
const movie = documentary({
  hud,
  exit: () => cinema(false),
  toggle: () => action('pause'),
})
function cinema(on, clean = false, pinOnEntry = false) {
  if (on === movie.active) return
  if (on) {
    if (timeline.pending || raceFrame) return
    zoom.close()
    if (mode) openPanel('')
    if (!clean) {
      // The movie observes the live frontier. Cancel any outstanding search.
      if (watching || fastForward || reverse) {
        watching = fastForward = null
        reverse = false
        paused = true
        acc = 0
        v.before(w)
      }
      if (replayEvent?.done) replayEvent = null
    }
    const preferred = target==='person' ? selected : target==='animal' ? 'wild:'+animalId :
      target==='camp' ? 'camp:'+tribe : null
    movie.begin(w,v,preferred,clean,pinOnEntry)
  } else {
    movie.close()
    controls()
    update(true)
  }
  last = performance.now()
}
const journal = fieldNotes($('#album'), $('#sketchToast'), date, hour)
const chart = atlas($('#atlas'), () => v)
const labelHud = bindLabels(hud)
const details = observer(panel, $('#follow'), tool)
let job = null
const story = spotlight(hud, $('#follow'), watchPerson, displayBust, () => {
  job = null
  caption()
},()=>timeline.remote && liveWatch && !mammothLesson)
const nameHero = document.createElement('button')
nameHero.dataset.a = 'nameHero'
nameHero.id = 'nameHero'
$('#story div').append(nameHero)
const heroes = heroPanel((text, spent) => {
  if (!spent && w.people[selected]?.star) job=null
  if (spent) {
    paused = true
    reverse = false
    acc = 0
    v.invalidate()
    v.before(w)
    openPanel('')
  }
  controls()
  update(true)
  refresh()
  if (save(0)) note(text)
})
const showJobs = jobButtons($('#liveJobs'), (kind) => {
  const candidates = activities(w)[kind]
  const idx = target === 'person' ? candidates.findIndex((p) => p.id === selected) : -1
  const p = candidates[(idx + 1) % candidates.length]
  if (!p) return
  followActor(p)
  job = followJob(w, p)
  openPanel('')
  changeSpeed(1)
})
const ideas=ideaPanel(hud)
let idea=null, revisitIdea=null
let raceFrame = null
const playRace = document.createElement('button')
playRace.id = 'playRace'
playRace.onclick = () => enterRace()
$('#liveJobs').append(playRace)
const wildActions = document.createElement('div')
wildActions.id = 'wildActions'
wildActions.hidden = true
wildActions.innerHTML = '<button data-a="watchWild:deer"></button><button data-a="watchWild:wolf"></button><button data-a="eco:1"></button>'
$('#liveJobs').append(wildActions)
function enterRace(onExit) {
  if (raceFrame || lab || timeline.pending) return
  zoom.close()
  const resume = () => {
    raceFrame = null
    activate(layoutFor(w.setup))
    onExit?.()
    last = performance.now()
    update(true)
  }
  try {
    raceFrame = racePanel(resume)
  } catch (error) {
    document.getElementById('race')?.remove()
    resume()
    throw error
  }
}
function followActor(p) {
  selected = p.id
  tribe = p.tribe
  tab = 0
  target = 'person'
  v.focus(p, true)
}
const earned = document.createElement('output')
earned.id = 'earned'
earned.hidden = true
$('#story').append(earned)
let earnedTimer
function collectAwards() {
  if (timeline.rewardWarning) {
    note(tr('Could not record a reward. Check storage and other open games.'))
    timeline.rewardWarning = false
  }
  if (!timeline.awards?.length) return
  controls()
  const award = timeline.awards
    .map((e) => '◆ +' + e.amount + ' · ' + w.people[e.person].name + ' · ' + tr(rewards[e.id].name))
    .join(' / ')
  if ($('#story').hidden) note(award)
  else {
    $('#notice').classList.remove('show')
    earned.textContent = award
    earned.hidden = false
    clearTimeout(earnedTimer)
    earnedTimer = setTimeout(() => (earned.hidden = true), 3200)
  }
  save(0)
}
// Only the explicitly chosen first hunt pauses at a successful handoff.
// Follow the existing job as it changes hands, without predicting its outcome.
let guidedHunt = null
const firstDelivery = $('#story').appendChild(document.createElement('button'))
firstDelivery.id = 'firstDelivery'
firstDelivery.hidden = true
firstDelivery.dataset.a = 'changes'
const welcome = introduction((person, film) => {
  last = performance.now()
  if (!person) return
  fastForward = watching = replayEvent = guideHunt = null
  acc = 0
  if(person.type==='animal'){
    job=guidedHunt=null
    frameSubject('wolf',person)
    changeSpeed(realTime)
    return
  }
  if (target !== 'person' || selected !== person.id) followActor(person)
  openPanel('')
  job = followJob(w, person)
  guidedHunt = job?.stage === 'hunt' ? job : null
  changeSpeed(w.riverside ? realTime : 0.5)
  if (film) cinema(true)
})
function welcomeWorld(manual = false) {
  if (lab || timeline.pending) return
  const p = target === 'person' && !w.people[selected]?.died ? w.people[selected] : nextSubject(w)
  const choices=timeline.remote && liveWatch && !mammothLesson && p && !manual ?
    {cards:liveScenes(w,p,a=>v.activity(a)),intent:wildState}:null
  welcome.show(timeline, p, p?.action === 'hunt' && p.hunting != null, manual,choices)
}
function playJob() {
  if (!job) return
  if (target !== 'person' || mode || job.actor !== selected) {
    job = null
    return
  }
  const stage = job.stage
  const guided = job === guidedHunt
  job = followResult(w, job)
  guidedHunt = guided ? job : null
  if (job && (job.actor !== selected || stage !== job.stage)) {
    const p = w.people[job.actor]
    if (job.actor !== selected || job.stage === 'carry') followActor(p)
    if (job.stage === 'cut' && speed === 0.5 && !paused) speed = 1
    controls()
  }
}
function watchPerson(start = false) {
  const p = nextSubject(w, target === 'person' ? selected : null)
  if (!p) return
  if(start && timeline.remote && liveWatch && !mammothLesson){
    welcome.show(timeline,p,false,true,{cards:liveScenes(w,p,a=>v.activity(a)),intent:wildState})
    return
  }
  followActor(p)
  job = followJob(w, p)
  openPanel('')
  if (start && paused) changeSpeed(w.riverside ? realTime : 0.5)
}
function caption() {
  const actor = target === 'person' ? w.people[selected] : null
  nameHero.hidden = !!lab || timeline.reviewing || !!timeline.pending || !actor
  if (!nameHero.hidden) {
    nameHero.title = tr('Name and follow')
    nameHero.setAttribute('aria-label', nameHero.title)
    const offer=!!timeline.origin.gameId&&!timeline.origin.heroes
    nameHero.classList.toggle('offer',offer)
    nameHero.textContent = actor.star ? '★' : offer ? '☆ '+tr('Name and follow') : '☆'
  }
  if(idea && (idea.at!==w.time || mode || idea.id!==selected || target!=='person')) idea=null
  const scene=!!idea || watching?.kind==='ideas' || !!fastForward?.sketch
  const album = $('#album')
  album.hidden = !!(lab || scene || timeline.pending || watching || fastForward || reverse)
  if (!album.hidden) journal.sync(timeline)
  if (album.hidden || mode) $('#sketchToast').hidden = true
  ideas.show(w,idea,watching?.kind==='ideas',date(w.time)+' · '+hour(w.time),timeline.start)
  const title = raceTitle()
  if (playRace.textContent !== title) playRace.innerHTML = icon('fire', 15) + title
  showJobs(
    w,
    scene || !!mode || !!lab || !!timeline.pending || reverse || !!watching || !!(target && target !== 'person'),
  )
  firstDelivery.hidden = !(job?.stage === 'done' && job === guidedHunt)
  if (!firstDelivery.hidden) firstDelivery.textContent = '✓ ' + tr('Food delivered') + ' · ' + tr('What changed?') + ' →'
  const wildlife = w.foodWeb && target === 'animal' && !mode && !lab && !timeline.pending && !reverse && !watching
  wildActions.hidden = !wildlife
  if (wildlife) {
    $('#liveJobs').hidden = false
    const [deer, wolf, stocks] = wildActions.children
    deer.hidden = !w.animals.some((a) => a.range && !a.dead)
    wolf.hidden = !w.animals.some((a) => a.kind === 7 && !a.dead)
    deer.textContent = tr('Deer migration')
    wolf.textContent = tr(kind === 7 ? 'Next chase' : 'Wolf chase')
    stocks.dataset.a = w.nutrition ? 'eco:3' : 'eco:1'
    stocks.textContent = w.nutrition ? tr('Food & packs') : tr('Resources')
  }
  story.show(
    w,
    target === 'person' ? w.people[selected] : null,
    scene || !!mode || !!lab || !!timeline.pending || reverse || !!watching,
    !target,
    job?.actor === selected ? job : null,
  )
}
let target = ''
let fieldOfView
function syncFpvHint() {
  const hint = $('#fpvHint')
  if (!hint) return
  const on = Boolean(v?.firstPerson)
  hint.hidden = !on
  fieldOfView = null
  if (on) {
    const isAnimal = target === 'animal'
    const subject = isAnimal ? { type: 'animal', kind } : null
    const prof = isAnimal && v.bioVision ? visionProfile(subject) : HUMAN_VISION
    const bioToggle = isAnimal
      ? '<button class="bioToggle' + (v.bioVision ? ' active' : '') + '" data-a="bioVision" aria-pressed="' + v.bioVision + '" title="' +
        tr(v.bioVision ? 'Switch to human eyes' : 'Switch to animal eyes') + '">' +
        tr(v.bioVision ? 'Animal eyes' : 'Human eyes') + '</button>'
      : ''
    hint.innerHTML =
      icon('eye', 16) +
      '<span><b><i class="vision">' + tr(prof.label) + '</i><i class="shortVision">' +
      tr(prof.label).split(' · ').at(-1) + '</i> <span class="degrees">' + prof.fov + '°</span></b>' +
      '<span class="lookHint"> · ' + tr('Drag to look') + '</span></span>' +
      bioToggle +
      '<button data-a="fpv" title="' + tr('Exit first-person · V') + '">' + tr('Exit') + ' <kbd>V</kbd></button>'
    fieldOfView = hint.querySelector('.degrees')
  }
}
function release() {
  job = null
  target = ''
  v.release()
  details.describe()
  syncFpvHint()
}
function panCamera() {
  release()
  caption()
}
function travelLabel(p) {
  if(p.action==='fish' && p.work?.at!==w.time)
    return p.load && p.cargo==='fish' ? tr('Carrying fish') : tr('Heading to water')
  if(p.action==='drink')return p.thirst>0?tr('Heading to water'):tr(actions.drink)
  if(p.action==='sleep' && p.recoveryLeft>0 && sleeping(p))return tr('Recovery sleep')
  if (p.expedition && (p.action === 'explore' || p.action === 'sleep')) return tr(p.reason)
  const moving=w.tribes[p.tribe].relocation
  if (moving?.support && !moving.returning && p.action==='settle')
    return tr('Moving to {0}',w.tribes[moving.host].name)
  if (moving && p.action === 'settle') return tr(moving.returning ? 'Returning to camp' : 'Camp on the move')
  if (moving && p.action === 'sleep') return tr('Resting on the trail')
  if (p.action === 'hunt' && (p.reason === 'Following tracks' || p.reason === 'Moving into ambush')) return tr(p.reason)
  return ''
}
let strikeDue
function track() {
  strikeDue=undefined
  if (movie.directing || !target) return
  if (target === 'person') {
    const p = w.people[selected]
    if (p && !p.died) {
      v.track(selected)
      const doing = travelLabel(p) || (
        p.action === 'home' && !p.load
          ? tr('Camp')
          : p.action === 'sleep' && !sleeping(p)
            ? tr('Returning to camp')
            : p.load
              ? tr('Carrying') + ' ' + tr(p.cargo || 'stores')
              : p.action === 'explore' && p.visit != null
                ? tr('Visiting another camp') + ' · ' + w.tribes[p.visit].name
                : tr(actions[p.action]))
      details.describe((p.star ? '★ ' : '') + p.name, doing, face(p, age(w, p)), color(p.tribe), true, v.firstPerson)
      syncFpvHint()
      return
    }
  } else if (target === 'animal') {
    const animal = w.animals.find((a) => a.uid === animalId && !a.dead)
    if (animal) {
      v.track('wild:' + animalId)
      const state = w.foodWeb && wildState(animal)
      if (animal.mouseHunt===w.time && speed<=1 && acc<0.31) strikeDue=w.time
      details.describe(tr(animal.profile.name) + (state ? ' #' + animalId : ''), state || '#' + animalId, carving('animals',25), '', true, v.firstPerson)
      syncFpvHint()
      return
    }
  } else if (target === 'magic') {
    const d = w.deposits?.[mineralIndex]
    if (d) {
      v.track('mineral:' + d.uid)
      details.describe(tr(effects[d.kind]), tr('Charge') + ' · ' + Math.floor(d.charge / 10) + '%')
      syncFpvHint()
      return
    }
  } else if (w.tribes[tribe]) {
    const c = w.tribes[tribe]
    v.track('camp:' + tribe)
    details.describe(c.name, tr('Population · {0}', c.size), carving('camps',25), c.color)
    syncFpvHint()
    return
  }
  release()
}
let v,
  sceneGeo = sceneKey()
function sceneKey() {
  return layoutFor(w.setup) + '|' + JSON.stringify(w.sites?.map(({x,z})=>[x,z]) ?? w.setup?.sites ?? null) + '|' + sceneMetre(w) + '|' + w.setup?.zone
}
function syncScene() {
  fastForward = replayEvent = guideHunt = null
  historyView.clear()
  idea=revisitIdea=null
  release()
  watching = null
  zoom.close()
  const geo = sceneKey()
  activate(layoutFor(w.setup))
  if (sceneGeo === geo) return
  v.dispose()
  v = view($('#world'), select, panCamera, w)
  sceneGeo = geo
  labelBrand()
}
function labelBrand() {
  $('#brand small').textContent =
    w.setup?.geo === 'earth'
      ? tr('EARTH') + ' · ' + tr('{0} KM', w.setup.region.km)
      : tr('LATE PLEISTOCENE')
}
try {
  v = view($('#world'), select, panCamera, w)
} catch (e) {
  hud.innerHTML =
    '<div class="error">Genesis requires WebGL 2. Try Chrome with hardware acceleration enabled.</div>'
  bindLabels(hud)
  throw e
}
let beforeRandom = null,
  lab = null,
  priorWorld
function openLab() {
  if (!lab) save(0)
  if (!lab) priorWorld = { timeline, speed, acc, clock, pauseOnAttack, pauseOnPredator }
  lab = notebook()
  $('#labTab').hidden = false
  pauseOnAttack = pauseOnPredator = false
  timeline = newWorld(labSeed, 'standard', labSetup())
  w = timeline.current
  syncScene()
  paused = true
  reverse = false
  acc = clock = 0
  speed = 1
  jumpPerson = null
  v.home()
  v.before(w)
  openPanel('lab')
  update(true)
}
function leaveLab() {
  ;({ timeline, speed, acc, clock, pauseOnAttack, pauseOnPredator } = priorWorld)
  priorWorld = lab = null
  $('#labTab').hidden = true
  w = timeline.current
  syncScene()
  paused = true
  reverse = false
  jumpPerson = null
  v.home()
  v.before(w)
  openPanel('')
  update(true)
}
function stopAtClue() {
  if (!lab?.running) return false
  const clue = evidence(w, lab.step)
  if (!clue && w.time < lab.limit) return false
  lab.running = false
  paused = true
  speed = 1
  acc = 0
  v.before(w)
  openPanel('lab')
  if (clue) {
    release()
    v.focus(w.people[clue.id])
  }
  update(true)
  return true
}
const wizard = builder(
  (setup, seed, rules, random = false, challenge = false, quick = false, magic = true, living = false) => {
    if (random) {
      beforeRandom = timeline
      timeline.store?.(4,timeline.current.time)
    }
    if(opening && !challenge){
      paused=true
      openWorld(seed,false,{preset:rules,setup,magic,living}).then(next=>{
        timeline=next
        w=next.current
        syncScene()
        reverse=paused=false
        speed=realTime
        acc=clock=0
        v.home()
        v.before(w)
        openPanel('')
        update(true)
        save(0)
        if(quick)watchPerson()
        if(random)note(tr('Random world · Open setup to edit or return'))
        welcomeWorld()
      })
      return true
    }
    const next = newWorld(seed, rules, setup, magic, !challenge, living && !challenge, true)
    if (challenge) {
      try {
        beginGame(next, crypto.randomUUID(), localStorage)
      } catch {
        activate(layoutFor(w.setup))
        $('#feedback').textContent = tr(
          'Challenge mode needs browser storage. Free some space or choose Sandbox.',
        )
        return false
      }
    }
    timeline = next
    w = timeline.current
    syncScene()
    reverse = paused = false
    jumpPerson = null
    speed = w.riverside ? realTime : 1
    acc = clock = 0
    last = performance.now()
    v.home()
    v.before(w)
    openPanel('')
    update(true)
    save(0)
    if (quick) watchPerson()
    if (random) note(tr('Random world · Open setup to edit or return'))
    // Finish closing the setup dialog before handing focus to the welcome.
    if (launch !== 'fate') queueMicrotask(() => welcomeWorld())
  },
  async () => {
    timeline = beforeRandom.remote ? await beforeRandom.restoreSlot(4) : beforeRandom
    beforeRandom = null
    w = timeline.current
    syncScene()
    reverse = false
    paused = true
    jumpPerson = null
    acc = 0
    v.home()
    v.before(w)
    openPanel('')
    update(true)
    controls()
    save(0)
    note(tr('Previous world restored'))
  },
  openLab,
  enterRace,
)
function restoreSession(data, branchSeed) {
  const restored = attachHistory(Timeline.restore(data, branchSeed))
  if (branchSeed === undefined) readSketches(restored,data.playback?.sketches)
  if (branchSeed === undefined && Array.isArray(data.playback?.reports))
    archive(restored, data.playback.reports)
  if (restored.origin.gameId) {
    try {
      reconnect(restored, localStorage)
    } catch {
      note(tr('Decision history unavailable. New decisions are locked.'))
    }
  }
  return restored
}
addEventListener('message',event=>{
  if(event.source!==window.parent || event.origin!==location.origin || event.data?.type!=='evosim:trial')return
  if(!timeline.remote || timeline.pending || experiments.open || !story.reading ||
    !Object.hasOwn(interventions,event.data.id))return
  document.querySelector('#fact').close()
  paused=true
  experiments.show(timeline,false,event.data.id)
  controls()
})
const experiments = experimentPanel(
  (at) => date(at) + ' · ' + hour(at),
  (next, message) => {
    // A fork never changes the map. Retain the camera, zoom and subject.
    if(timeline!==next) {
      job=fastForward=replayEvent=guideHunt=null
      historyView.clear()
    }
    timeline = next
    w = next.current
    paused = true
    reverse = false
    acc = 0
    jumpPerson = watching = null
    activate(layoutFor(w.setup))
    v.invalidate()
    v.before(w)
    openPanel('')
    update(true)
    if (save(0)) note(message)
  },
)
const slider = $('#seek')
const transport = (name) => $('#playback [data-a="' + name + '"]')
let watching = null
let guideHunt = null
function changeSpeed(value) {
  fastForward = null
  if (mode === 'journal') openPanel('')
  if (replayEvent?.done) replayEvent = null
  watching = null
  if (timeline.pending) seek(w.time)
  speed = value
  if (speed > 5) job = null
  paused = reverse = false
  last = performance.now()
  controls()
  update(true)
}
function endIdeas(){
  idea=revisitIdea=null
  watching=null
  reverse=false
  paused=true
  speed=1
  acc=0
}
function showIdea(event){
  endIdeas()
  job=null
  v.before(w)
  followActor(w.people[event.id])
  idea=event
  openPanel('')
  update(true)
}
function runIdeas(tech, stage = tech ? 'teach' : null){
  if(lab||!w.innovation||timeline.pending)return
  idea=null
  job=null
  openPanel('')
  changeSpeed(3*yearHours(w))
  watching={kind:'ideas',tech,stage,until:w.time+20*yearHours(w)}
  controls()
}
// Collective flight has one escape point and one expiry for all runners.
// A wolf miss sends one animal away with a different evasion interval.
function herdFlight(a) {
  return w.herds && !a.dead && a.kind<2 && a.flee>w.time && a.evade===a.flee && a.dest &&
    w.animals.some(b => b!==a && !b.dead && b.kind===a.kind && b.flee===a.flee &&
      b.evade===a.evade && b.dest?.x===a.dest.x && b.dest.z===a.dest.z)
}
function animalIntent(activity){
  const key={watch:'Checking for danger',range:'Exploring the area',herd:'Following the herd',
    rest:'Resting',water:'Seeking water',drink:'Drinking',browse:'Browsing for food',
    track:'Searching for prey',mother:'Following mother',chase:'In pursuit',
    flee:'Fleeing',migrate:'Seasonal travel'}[activity]
  return key?tr(key):''
}
function agentLines(a){
  const s=a.agent
  if(!s)return ''
  const cue={alarm:'Warning call',rally:'Group call',water:'Water cue',food:'Feeding cue',
    help:'Call for help',contact:'Contact call'}[s.heard?.kind]
  const wild=a.type==='animal',load=a.loadVariants
  return (wild?line(tr('Activity'),animalIntent(v.activity(a))||tr('Getting oriented'))+
      line(tr('Fatigue'),Math.round(s.fatigue)+'%')+line(tr('Thirst'),Math.round(s.water)+'%'):'')+
    (cue?line(tr('Last signal'),tr(cue)+' · #'+Number(s.heard.from.slice(1))+' · '+hour(s.heard.at)):'')+
    line(tr('Personal experience'),s.experience)+
    (load?line(tr('Recessive variants'),tr('{0} carried · {1} expressed',load.single.length,load.double.length))+
      (load.novel?line(tr('New recessive variants'),load.novel):''):'')+
    line(tr('Decision engine'),timeline.reviewing?tr('Replay'):timeline.remote==='Prometheus'?'Prometheus':tr('Local utility'))+
    (s.advice?line('Gemini Decision 2',s.advice):'')
}
function wildState(a) {
  if (a.flee > w.time && a.humanFlight === a.flee) return tr('Moving away from people')
  if (herdFlight(a)) return tr('Herd alarm · fleeing together')
  if (a.flee > w.time) return tr(a.campFlight === a.flee ? 'Moving away from camp' : 'Fleeing')
  if (a.transfer) return tr('Seeking a new home range')
  if (a.migrating) {
    const destination = a.recalled ? a.pastures[a.migrating] : a.range[a.migrating]
    const gap = Math.ceil(dist(a, destination))
    if (a.recalled) return tr('Returning to pasture · {0} left', gap)
    return tr(a.migrating === 'summer' ? 'Uphill · {0} left' : 'Downhill · {0} left', gap)
  }
  const activity=v.activity(a)
  if(activity && !(a.kind===7 && (a.mouseHunt===w.time || chased(w,a) || wolfEncounter(w,a))))
    return animalIntent(activity)
  if (a.range) return tr(a.rangeName === 'summer' ? 'Summer range' : 'Winter range')
  if (a.kind !== 7) return ''
  if (a.mouseHunt === w.time) {
    if (acc<0.31 && speed<=1) return tr('Stalking a wood mouse')
    return tr(a.mouseCatch === w.time ? 'Caught a wood mouse' : 'Missed a wood mouse')
  }
  const prey = chased(w, a)
  if (prey) return tr('Pack chasing {0}', tr(localSpecies(w,prey.kind).name))
  const escaping = wolfEncounter(w,a)
  if (escaping) return tr('{0} escaped', tr(localSpecies(w,escaping.kind).name))
  const last = w.foodWeb.outcomes?.[huntingKey(a)]
  if (last && w.time - last.at < 4)
    return tr(last.caught ? 'Pack caught {0}' : '{0} escaped', tr(localSpecies(w,last.kind).name))
  if (a.scoutUntil) return tr(w.time<a.scoutUntil?'Hunting alone':'Returning to the pack')
  if (w.ranges) {
    const range = w.ranges.packs[a.pack]
    if (range.avoidUntil > w.time) return tr('Avoiding a rival pack')
    if (a.fedUntil > w.time && a.dest && !a.searching) return tr('Patrolling')
  }
  return tr(a.fedUntil > w.time ? 'Fed' : 'Hungry')
}
function watchWild(who, searching = false) {
  if (!w.foodWeb || timeline.pending || lab) return false
  guideHunt = null
  const nextChase = who === 'wolf' && target === 'animal' && kind === 7
  const current = nextChase && w.animals.find(a => a.uid === animalId)
  let scene
  const exclude = searching ? watching.exclude : current ? wolfEncounter(w,current)?.uid : null
  let subject
  if (who === 'pup') {
    subject = w.animals.find(a => !a.dead && a.kind === 7 && w.time - a.born < yearHours(w))
  } else if (who === 'mouse') {
    subject = w.animals.find(a => !a.dead && a.kind === 7 && a.mouseHunt === w.time &&
      w.time - a.born < yearHours(w))
  } else if (who === 'scout') {
    subject = w.animals.find(a=>!a.dead && a.scoutUntil>w.time)
  } else if (who === 'disperse') {
    subject = w.animals.find(a=>!a.dead && a.transfer)
  } else if (who === 'alarm') {
    subject = w.animals.find(herdFlight)
  } else if (who === 'deer') {
    const moving = w.animals.filter((a) => !a.dead && a.migrating && !(a.flee > w.time))
    const index = moving.findIndex((a) => target === 'animal' && a.uid === animalId)
    subject = moving[index + 1] || moving[0]
  } else {
    let nearest = Infinity, encounters
    for (const wolf of w.animals) {
      const prey = wolfEncounter(w,wolf)
      if (!prey || prey.uid === exclude || (prey.evade > w.time && !w.herds)) continue
      if(w.metricWildlife){
        // Peek only at the ordinary interpolation interval. Never use a
        // predicted kill to choose a scene or to resolve the actual hunt.
        encounters??=forecast(w).chases
        scene=encounters.find(c=>c.hunter===wolf.uid && c.prey===prey.uid && c.seconds>0)
        if(!scene)continue
        subject=wolf
        break
      }
      if (dist(wolf, prey) < nearest) {
        subject = wolf
        nearest = dist(wolf, prey)
      }
    }
  }
  if (subject) {
    if (searching) $('#notice').classList.remove('show')
    job = null
    acc = scene ? Math.max(0,scene.at-2.5)/3600 : 0
    v.before(w)
    observeAnimal(subject, subject.kind)
    openPanel('')
    if(scene && guide==='chase')guideHunt={wolf:subject,pack:huntingKey(subject),
      until:w.time+1,cut:(scene.at+scene.seconds+(scene.exit??0)+.7)/3600}
    changeSpeed(scene ? realTime : who === 'deer' ? 5 : who === 'mouse' ? 0.25 : 1)
    if (who === 'mouse') note(wildState(subject))
    return true
  }
  if (!searching) {
    openPanel('')
    changeSpeed(who === 'mouse' ? 3*yearHours(w) : 1000)
    watching = { kind: 'wild', who, exclude, until: w.time + yearHours(w) }
    controls()
    note(tr('Finding the next scene · up to one year'))
  }
  return false
}
function watchActivity() {
  if (!watching) return false
  if (watching.kind === 'pulse') {
    const d = w.deposits.find(d => d.pulse === w.time)
    if (!d && w.time < watching.until) return false
    watching = null
    acc = 0
    v.before(w)
    if (d) {
      const actor = w.people[d.lastUser]
      if (actor && !actor.died) followActor(actor)
      else inspectMineral(w.deposits.indexOf(d))
      changeSpeed(0.25)
      $('#notice').classList.remove('show')
      save(0)
    } else {
      paused = true
      speed = 1
      controls()
      note(tr('No crystal pulse in seven days'))
    }
    return true
  }
  if (watching.kind === 'expedition' || (watching.kind === 'move' && w.seasonalMoves)) {
    const leaving = watching.kind === 'expedition'
    const walker = w.people.find(p => {
      if (p.died) return false
      const c = w.tribes[p.tribe]
      return leaving ? p.expedition && !p.returning && c.outpost && p.action === 'explore'
        : c.relocation && !c.relocation.returning && p.action === 'settle'
    })
    if (!walker && w.time < watching.until) return false
    watching = null
    acc = 0
    if (walker) {
      v.before(w)
      followActor(walker)
      changeSpeed(1)
      note(walker.name + ' · ' + tr(leaving ? 'Hunting expedition' : 'Camp on the move'))
      save(0)
    } else {
      paused = true
      speed = 1
      controls()
      note(tr('No matching scene in one year'))
    }
    return true
  }
  if (watching.kind === 'visit') {
    // Plans are made at midnight. Follow the actual walk once the visitor is awake.
    const visitor = w.people.find(
      (p) => p.visit != null && p.trek && !p.died && p.visited > watching.initial &&
        p.action === 'explore' && dist(p, w.tribes[p.tribe]) > 7,
    )
    if(visitor){
      watching=null
      acc=0
      v.before(w)
      followActor(visitor)
      changeSpeed(1)
      save(0)
      return true
    }
    if(w.time<watching.until)return false
    watching=null
    paused=true
    speed=1
    acc=0
    controls()
    note(tr('No matching scene in one year'))
    return true
  }
  if (watching.kind === 'move') {
    const event=w.movements.at(-1)
    if(event?.at===w.time && w.region.moves>watching.initial){
      const m=w.movements.findLast(e=>e.at===w.time && e.kind==='seasonal')
      const walker=m?.ids.map(id=>w.people[id]).find(p=>p.settling&&!p.died)
      if(walker){
        watching=null
        acc=0
        v.before(w)
        followActor(walker)
        changeSpeed(1)
        note(tr('{0} moved {1} km', w.tribes[m.from].name,m.km.toFixed(1)))
        save(0)
        return true
      }
    }
    if(w.time<watching.until)return false
    watching=null
    paused=true
    speed=1
    acc=0
    controls()
    note(tr('No matching scene in one year'))
    return true
  }
  if (watching.kind === 'wild') {
    if (watchWild(watching.who, true)) return true
    if (w.time < watching.until) return false
    watching = null
    acc = 0
    speed = 1
    paused = true
    controls()
    note(tr('No matching scene in one year'))
    return true
  }
  if(watching.kind==='ideas'){
    const event = moments(w).find(e => e.at === w.time &&
      (!watching.stage || e.type === watching.stage) && (!watching.tech || e.tech === watching.tech))
    if(event){
      showIdea(event)
      save(0)
      return true
    }
    if(w.time<watching.until)return false
    endIdeas()
    controls()
    note(tr('No new events in 20 years'))
    return true
  }
  if (watching.kind === 'mutation' || watching.kind === 'invention') {
    let p
    if (watching.kind === 'mutation') {
      while (watching.initial < w.people.length) {
        const child = w.people[watching.initial++]
        if (child.mutations?.length) {
          p = child
          break
        }
      }
    } else {
      const discovery = Object.values(w.innovation?.first ?? {}).find((e) => e.at === w.time)
      if (discovery) p = w.people[discovery.id]
    }
    if (!p && w.time < watching.until) return false
    const kind = watching.kind
    watching = null
    paused = true
    speed = 1
    acc = 0
    v.before(w)
    if (p) {
      release()
      v.focus(p)
    }
    controls()
    update(true)
    refresh()
    note(p ? p.name + ' · ' + tr('New ' + kind) : tr('No new ' + kind + ' in 20 years'))
    return true
  }
  const p = findActivity(w, watching.kind)
  if (p) {
    watching = null
    acc = acc >= 1 ? 0 : acc
    v.before(w)
    changeSpeed(realTime)
    select(p.id)
    note(p.name + ' · ' + tr(actions[p.action]) + ' · ' + tr('Real time'))
    return true
  }
  if (w.time >= watching.until) {
    watching = null
    paused = true
    controls()
    note(tr('No matching activity in one year'))
    return true
  }
  return false
}
const zoomButton = transport('zoomTime')
const zoom = timeZoom($('#timeZoom'), {
  timeline: () => timeline,
  button: zoomButton,
  speed: () => speed,
  paused: () => paused,
  now: () => w.time + (reverse ? -acc : acc),
  hour,
  date,
  pause() {
    watching = null
    paused = true
    reverse = false
    controls()
  },
  set: changeSpeed,
  inspect(at) {
    speed = 1
    seek(at)
  },
  watch(kind) {
    changeSpeed(1000)
    watching = { kind, until: w.time + yearHours(w) }
    if (!watchActivity())
      note(
        tr(
          'Looking for ' +
            { hunt: 'a hunt', wood: 'firewood gathering', cargo: 'a delivery' }[kind],
        ) +
          ' · ' +
          tr('Pause to cancel'),
      )
  },
})
function updateTimeline() {
  const target = timeline.target,
    end = timeline.latest.time,
    start = timeline.start
  zoomButton.textContent = speed === realTime && innerWidth >= 600 ? tr('Real time') : rate(speed / 3,w)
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
  transport('month:-1').disabled = target <= start
  transport('month:1').disabled = false
  transport('tomorrow').disabled = false
  transport('latest').disabled = !timeline.reviewing && !timeline.pending
  transport('reverse').setAttribute('aria-pressed', String(reverse))
  const status = $('#replay')
  const review = $('#reviewBar')
  review.hidden = !replayEvent || !!mode
  if (!review.hidden) {
    const e = replayEvent.event
    const text = describeEvent(replayEvent.world,e)
    const label = date(e.at) + ' · ' + hour(e.at)
    const markup = '<button data-a="returnHistory">'+icon('book',15)+'<span><small>'+label+'</small>'+html(text)+'</span>'+icon('next',14)+'</button>'
    if (review.dataset.label !== markup) {
      review.dataset.label=markup
      review.innerHTML=markup
    }
  }
  status.hidden = !reverse && !timeline.reviewing && !timeline.pending && !fastForward
  if (status.hidden) status.textContent = ''
  const pending = timeline.pending
  if (fastForward) {
    const percent = Math.floor(100*(w.time-fastForward.start)/(fastForward.to-fastForward.start))
    const destination = fastForward.sketch ? sceneTitle(fastForward.sketch) : date(fastForward.to)+' · '+hour(fastForward.to)
    status.textContent = tr('Seeking {0}%',percent)+' · '+destination+' · '+tr('Pause to cancel')
  } else if (pending && !reverse) {
    const percent = Math.floor(
      (100 * (pending.world.time - pending.from)) / Math.max(1, pending.target - pending.from),
    )
    status.textContent = tr('Seeking {0}%', percent) + ' · ' + stamp
  } else if (!status.hidden) {
    const hours = end - target
    status.textContent =
      (reverse ? tr('Rewinding') : tr('Replay')) +
      ' · ' +
      (hours >= DAY
        ? tr('{0}d {1}h behind', Math.floor(hours / DAY), hours % DAY)
        : tr('{0}h behind', hours))
  }
}
let revisitSketch = null
function watchSketch(key, search) {
  if (lab || timeline.pending) return
  const page = journal.lookup(timeline, key)
  if (page) {
    openPanel('')
    speed = 0.25
    seek(page.at, null, null, null, page)
    return
  }
  const actor = subject(w, key)
  if (actor) return startSketch(key,actor)
  // Only an explicit search advances time. A live link can become stale
  // between pointer-down and click, so never turn it into a time jump.
  if (!search) return refresh()
  const limit = w.time + 7 * DAY
  const to = timeline.reviewing ? Math.min(timeline.latest.time,limit) : limit
  fastForward = {start:w.time, to, sketch:key}
  guideHunt = watching = null
  reverse = paused = false
  release()
  openPanel('')
}
function startSketch(key,actor) {
  fastForward = guideHunt = null
  acc = 0
  v.before(w)
  frameSubject(key, actor)
  changeSpeed(0.25)
}
function frameSubject(key, actor) {
  if (key === 'wolf') {
    target = 'animal'
    kind = actor.kind
    animalId = actor.uid
    v.focus(actor,true)
    job = null
  } else {
    followActor(actor)
    job = followJob(w,actor)
  }
  openPanel('')
}
function seek(time, id = null, ideaTime = null, replay = null, sketch = null) {
  revisitSketch = sketch
  replayEvent = replay
  fastForward = guideHunt = null
  idea=null
  revisitIdea=ideaTime
  job = null
  watching = null
  paused = true
  reverse = false
  jumpPerson = id
  acc = 0
  timeline.seek(time)
  finishSeek()
}
function jumpTo(at) {
  if (mode==='journal') openPanel('')
  if (at <= timeline.latest.time) return seek(at)
  // Reuse the frontier and run normal decisions in bounded slices. No
  // forecast, clock edit, branch or change to the user's playback rate.
  seek(timeline.latest.time)
  fastForward={start:w.time,to:at}
  paused=false
  controls()
}
function replay(event) {
  const reading = {event,world:historyView.world(),starting:true}
  release()
  openPanel('')
  speed=1
  seek(event.at-2,null,null,reading)
}
function finishSeek() {
  if (!timeline.rebuild()) {
    controls()
    return
  }
  w = timeline.current
  if (mode === 'journal' && !replayEvent) openPanel('')
  if (mode === 'camp' && !w.tribes[tribe]) {
    release()
    openPanel('people')
  }
  v.before(w)
  if (w.time === timeline.start) {
    paused = true
    reverse = false
    acc = 0
  }
  if (revisitSketch) {
    const {key, id, at} = revisitSketch
    revisitSketch = null
    const actor = key === 'wolf' ? w.animals.find(a => a.uid === id) : w.people[id]
    if (w.time === at && actor && !actor.dead && !actor.died) frameSubject(key,actor)
  }
  if(revisitIdea!=null){
    const event = moments(w).find(e => typeof revisitIdea === 'number' ? e.at === revisitIdea :
      e.at === revisitIdea.at && e.type === 'invent' && e.tech === revisitIdea.tech)
    revisitIdea=null
    if(event)return showIdea(event)
  }
  if (replayEvent?.starting) {
    const e = replayEvent.event
    const p = w.people[e.id] || w.people[replayEvent.world.people[e.id]?.parents[0]]
    if (p && !p.died) followActor(p)
    else {
      const c = w.tribes[e.from ?? e.tribe]
      if (c) {
        tribe=c.id
        target='camp'
        v.focus(c)
      }
    }
    replayEvent.starting = false
    replayEvent.done = w.time >= e.at
    paused = replayEvent.done
    last = performance.now()
  }
  if (jumpPerson != null) {
    const memory = jumpPerson.memory === true
    const id = memory ? jumpPerson.id : jumpPerson
    const actor = w.people[id] || w.people[timeline.latest.people[id]?.parents[0]]
    if (actor) {
      select(actor.id)
      if(memory) {
        tab=1
        details.open(false)
      }
    }
  }
  jumpPerson = null
  confirm = ''
  controls()
  update(true)
  refresh()
}
slider.addEventListener('input', () => {
  zoom.close()
  seek(Number(slider.value))
})
function controls() {
  document.body.classList.toggle('accelerated', speed >= stillSky || !!fastForward)
  updateTimeline()
  zoom.sync()
  const progress = $('#progressButton')
  progress.hidden = !!lab
  progress.disabled = !!timeline.pending
  progress.setAttribute('aria-expanded', String(mode === 'changes'))
  markChanges(progress, timeline, mode === 'changes')
  progress.querySelector('span').textContent = tr('Changes')
  const fork = $('#forkButton')
  fork.hidden = !!lab
  fork.textContent = timeline.origin.gameId ? '◆ ' + balance(timeline) : 'A/B'
  fork.title = timeline.origin.gameId ? tr('Make a decision · B') : tr('A/B experiments · B')
  const pause = $('#pause')
  pause.classList.toggle('stopped', paused && !timeline.pending)
  pause.innerHTML =
    paused && !timeline.pending
      ? '<svg width="20" height="20" viewBox="0 0 24 24"><path fill="currentColor" d="M6 3l14 9-14 9Z"/></svg><span>' + tr('Resume') + '</span>'
      : '<svg width="20" height="20" viewBox="0 0 24 24"><path fill="currentColor" d="M5 4h5v16H5zm9 0h5v16h-5z"/></svg>'
  pause.title = timeline.pending
    ? tr('Cancel seek · Space')
    : paused
      ? tr('Resume · Space')
      : tr('Pause · Space')
  pause.setAttribute('aria-label', pause.title)
  caption()
  document
    .querySelectorAll('#playback button,nav button,#tools button')
    .forEach((b) =>
      b.classList.toggle(
        'active',
        (b.dataset.a === 'reverse' && reverse) ||
          (b.dataset.a?.startsWith('speed:') && playbackFor(Number(b.dataset.a.slice(6))) === speed) ||
          b.dataset.a === mode,
      ),
    )
}
function observeAnimal(animal, k) {
  kind = k
  animalId = animal?.uid
  if (animal) {
    target = 'animal'
    v.focus(animal, true)
  } else release()
  openPanel('animal')
}
function inspectMineral(i) {
  const d = w.deposits?.[i]
  if (!d) return
  mineralIndex = i
  target = 'magic'
  v.focus(d, true)
  openPanel('magic')
}
function select(id) {
  job = null
  if (typeof id === 'string') {
    if (id.startsWith('mineral:')) return inspectMineral(w.deposits.findIndex(d => 'mineral:' + d.uid === id))
    const animal = w.animals.find((b) => !b.dead && 'wild:' + b.uid === id)
    if (animal) observeAnimal(animal, animal.kind)
    return
  }
  const p = w.people[id]
  if (!p) return
  selected = id
  tribe = p.tribe
  tab = 0
  target = 'person'
  v.focus(p, !p.died)
  openPanel('person')
}
function openPanel(next, reopen = false) {
  if (next && movie.active) cinema(false)
  const dock = $('#playback')
  const resizing = !!mode !== !!next && !reduceMotion.matches &&
    matchMedia('(min-width:761px) and (max-width:1260px) and (min-height:611px)').matches
  const from = resizing && dock.getBoundingClientRect()
  movementLimit = 12
  mode = next
  if (next) job = null
  confirm = ''
  panel.hidden = !mode
  track()
  details.open(!reopen && !!target && target === mode)
  panel.scrollTop = 0
  document.body.classList.toggle('open', !!mode)
  if (resizing) {
    dock.getAnimations().forEach(animation => animation.cancel())
    const offset = from.left - dock.getBoundingClientRect().left
    if (offset) dock.animate([{translate:offset+'px 0'},{translate:'0px 0'}],{duration:225,easing:'ease-out'})
  }
  controls()
  refresh()
}
function events(list, full) {
  return list
    .map((e) => {
      const jump = full && e.at > timeline.start
      const action = e.at >= timeline.start ? 'watchEvent:'+e.at+':'+(e.id??'')+':'+(e.tribe??'')+':'+(e.type??'') :
        e.id != null ? 'person:'+e.id : e.tribe != null ? 'camp:'+e.tribe : 'book'
      const row = `<button class="event" data-a="${action}" style="--c:${color(e.tribe)}"><i></i><time>${full ? date(e.at) + ' · ' : ''}${hour(e.at)}</time><span>${html(e.display ?? recordText(e.text, e.type))}</span></button>`
      return jump
        ? '<div class="logged">' +
            row +
            btn(
              'before:' + e.at + ':' + (e.id ?? ''),
              tr('Replay from one hour before this event'),
              icon('rewind', 17),
              'jump',
            ) +
            '</div>'
        : row
    })
    .join('')
}
const tree = familyTree(select)
const treeButton = scope => btn('tree:' + scope, tr('Family tree'), icon('tree') + tr('Family tree'), 'wide')
const personRow = (p, label = '') =>
  `<button class="person" data-a="person:${p.id}" style="--c:${color(p.tribe)}">${face(p, age(w, p))}<span>${p.star ? '★ ' : ''}${html(p.name)}<small>${html(label || travelLabel(p) || tr(actions[p.action]))}</small></span><em>${tr('{0} yr', age(w, p))}</em>${icon('next', 16)}</button>`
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
function decisionJournal(p) {
  if(!w.living) return ''
  const motives={plan:'Camp priority',practice:'Recent practice',kin:'Close ties',purpose:'Personal goal',alarm:'Remembered danger'}
  const source={teacher:'Gemini Decision 2',student:'Learned locally',local:'Local choice',outcome:'Learned from outcomes'}
  const entries=[...(p.deliberations ?? [])]
  if(p.lastEncounter && !entries.some(d=>d.at===p.lastEncounter.at))entries.push(p.lastEncounter)
  return sub(tr('Close decisions')) +
    (entries.length ? entries.map(d=>{
      const reasons=d.motives.map(key=>tr(motives[key])).join(' · ')
      const f=d.facts
      const text=f ? tr(f.prey)+' · '+tr(actions[d.pick]) :
        tr(actions[d.pick])+' · '+tr('Alternative')+' · '+tr(actions[d.other])
      const context=f ? [
        tr('Risk {0}/4 · Stamina {1}/4 · Allies {2}',f.risk,f.stamina,f.allies),
        tr('Spear {0}/4 · Energy {1}/4 · Light left {2}/4',f.spear,f.energy,f.daylight),
        f.rain && tr('Rain makes the hunt harder'),
        tr('Alternative')+' · '+d.options.filter(k=>k!==d.pick).map(k=>tr(actions[k])).join(' / '),
      ].filter(Boolean).map(line=>'<small>'+html(line)+'</small>').join(''):''
      const who=tr(source[d.source])+(d.confidence ? ' '+Math.round(100*d.confidence)+'%' : '')
      const stamp=date(d.at)+' · '+hour(d.at)
      const content='<span><small>'+stamp+'</small><b>'+html(text)+'</b>'+context+'<small>'+who+(reasons?' · '+reasons:'')+'</small></span>'
      const compare=fieldReplay && encounter.id===p.id && encounter.at===d.at && f
      const held=studyParams.get('withhold')==='1'
      const link=compare ? '<a class="decisionRow" href="?launch=scout&amp;seed='+studySeed+'&amp;withhold='+(held?0:1)+'">'+
        tr(held?'Replay with the recorded answer':'Replay without this answer')+'</a>' : ''
      return d.at<timeline.start ? '<div class="decisionRow">'+content+'</div>' :
        btn('deliberation:'+p.id+':'+d.at,html(stamp+' · '+text),content+icon('rewind',16),'decisionRow')+link
    }).join('') : empty())
}
function priorities(p) {
  const d = p.decision
  if (!d) return ''
  return (
    sub(tr('Last decision') + ' · ' + hour(d.at)) +
    (d.at !== w.time
      ? para(date(d.at) + ' · ' + tr('Earlier choice. The current action followed a direct event.'))
      : '') +
    d.options
      .map((o, i) => line((i === (d.selected ?? 0) ? '✓ ' : '') + tr(actions[o.goal]), o.score.toFixed(3)))
      .join('') +
    para(
      tr(
        w.living ? 'These are initial scores. A close choice can change with experience or a camp priority.' :
        'Higher scores take priority. Needs, skills, mood and chance affect the choice. Emergencies can override it.',
      ),
    )
  )
}
const followMovie = () =>
  '<div class="followActions">' +
  btn('pinCinema',tr('Follow in cinema'),
    filmIcon + tr('Follow in cinema') + icon('pin',17),'wide followMovie') +
  `<button class="wide followFpv${v.firstPerson ? ' active' : ''}" data-a="fpv" aria-pressed="${v.firstPerson}" title="${tr('First-person view · V')}">${icon('eye',17)}<span>${tr(v.firstPerson ? 'Third-person · V' : 'First-person · V')}</span></button>` +
  '</div>'

function person() {
  const p = w.people[selected]
  if (!p)
    return (
      para(tr('This person has not been born yet.')) +
      btn('latest', tr('Return to the latest hour'), tr('Return to latest'), 'wide')
    )
  const m = p.mood
  const mood = p.ill
    ? tr('Fever')
    : m.arousal > 0.8
      ? tr('Anxious')
      : m.valence < -0.18
        ? tr('Distressed')
        : m.valence > 0.22
          ? tr('Happy')
          : tr('Calm')
  const clash = w.relations?.history.find(
    (e) =>
      e.at === w.time &&
      (e.type === 'external' || e.type === 'internal') &&
      (e.id === p.id || e.peer === p.id),
  )
  const opponent = clash ? w.people[clash.id === p.id ? clash.peer : clash.id] : null
  const top =
    `<div class="profile" style="--c:${color(p.tribe)}">${face(p, age(w, p))}<div><h2>${p.star ? '★ ' : ''}${html(p.name)}</h2><small>${html(w.tribes[p.tribe].name)} · ${tr('{0} yr', age(w, p))} · ${tr(p.sex ? 'F' : 'M')}</small></div></div>` +
    (!p.died ? followMovie() : '') +
    historyButton('person',p.id) +
    (w.bands && leaderOf(w,w.tribes[p.tribe])===p ?
      line(tr('Camp leader'),date(w.tribes[p.tribe].guide.since)) : '') +
    (p.lastMove ? line(tr('New home after a visit'),html(w.tribes[p.lastMove.from].name)+' → '+
      html(w.tribes[p.lastMove.to].name)+' · '+date(p.lastMove.at)) : '') +
    (!lab ? heroActions(timeline, p, (at) => date(at) + ' · ' + hour(at)) : '') +
    '<div class="focus">' +
    (travelLabel(p) || tr(actions[p.action])) +
    (p.died ? '' : ' · ' + mood) +
    '<small>' +
    html(p.action==='settle' && w.tribes[p.tribe].relocation?.support ? travelLabel(p) :
      w.balance && p.reason==='Driving trout through the shallows' && w.fish.some(r=>r.grayling && dist(p,r)<=.7)
        ? tr('Driving grayling through the shallows') : recordText(p.reason)) +
    '</small></div>' +
    (opponent
      ? personRow(opponent, tr('Other participant') + ' · ' + w.tribes[opponent.tribe].name)
      : '') +
    tabs([tr('Vitals'), tr('Memory'), tr('Kinship'), tr('Traits')], tab, 'tab')
  if (tab === 1)
    return (
      top +
      decisionJournal(p) +
      priorities(p) +
      (w.adaptiveCulture && p.results
        ? sub(tr('This season’s experience')) +
          Object.keys(actions).filter(k=>p.results[k+season(w)])
            .map(k=>line(tr(actions[k]),(payoff(w,p,k)>0?'↑ ':'↓ ')+date(p.results[k+season(w)].at)))
            .join('') + para(tr('An arrow shows how this person’s past results affect similar choices.'))
        : '') +
      sub(tr('Emotional state')) +
      gauge(tr('Anger'), 100 * (p.anger || 0), '#e79878') +
      gauge(tr('Fear'), 100 * (p.fear || 0), '#b6a3dd') +
      sub(tr('Remembered harm')) +
      (Object.keys(p.grudges || {})
        .filter((id) => grievance(w, p, w.people[id]) > 0)
        .map((id) =>
          personRow(
            w.people[id],
            tr('Resentment') + ' · ' + Math.round(100 * grievance(w, p, w.people[id])) + '%',
          ),
        )
        .join('') || para(tr('No active grievances.'))) +
      sub(tr('Learned signals')) +
      (Object.entries(p.words)
        .map(([k, v]) => line('“' + v.form + '”', (w.openCulture ? gloss(k) : tr(k)) + ' · ' + v.count))
        .join('') || empty()) +
      sub(tr('Recent memories')) +
      (p.memory
        .map(
          (e) =>
            '<p><small>' +
            date(e.at) +
            ' · ' +
            hour(e.at) +
            '</small>' +
            html(e.display ?? recordText(e.text, e.type)) +
            '</p>',
        )
        .join('') || empty())
    )
  if (tab === 2) {
    const kids = w.people.filter((a) => a.parents.includes(p.id))
    return (
      top +
      treeButton('person') +
      line(tr('Generation'), p.generation) +
      originsCard(shares(p)) +
      line(tr('First camp'), html(w.tribes[p.birthCamp].name)) +
      line(p.died ? tr('Last camp') : tr('Current affiliation'), html(w.tribes[p.tribe].name)) +
      (p.lastMove ? personRow(w.people[p.lastMove.contact],tr('Met on the visit')+' · '+date(p.lastMove.at)) : '')+
      sub(tr('Parents')) +
      (p.parents.map((i) => personRow(w.people[i])).join('') ||
        para(tr('The founders have no recorded parents.'))) +
      (p.parents.some(id => w.people[id].parents.length)
        ? sub(tr('Grandparents')) +
          p.parents.flatMap(id => w.people[id].parents).map(id => personRow(w.people[id])).join('')
        : '') +
      (p.mutations
        ? line(tr('New mutations'), p.mutations.length) +
          btn('tab:3', tr('View inherited traits'), tr('View inherited traits'), 'wide')
        : '') +
      sub(tr('Children')) +
      (kids.map((k) => personRow(k)).join('') || empty()) +
      sub(tr('Closest bonds')) +
      (Object.entries(p.bonds)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([id, n]) => personRow(w.people[id], tr('Bond strength') + ' · ' + Math.min(100, n)))
        .join('') || empty())
    )
  }
  if (tab === 3) {
    const parents = p.parents.map((i) => w.people[i])
    return (
      top +
      btn('evolution', tr('Evolution'), tr('Evolution · E'), 'wide') +
      (p.know
        ? sub(tr('Learned techniques')) +
          para(
            knowHow(p,w)
              .map((name) => tr(name))
              .join(' · '),
          )
        : '') +
      crystalProfile(p, true) +
      sub(tr('Inherited variation')) +
      (parents.length === 2
        ? para(
            tr(
              'Scores show the parental average and the child’s inherited value. Each parent supplies one copy per pair.',
            ),
          ) +
          line(tr('New mutations'), p.mutations.length) +
          p.mutations
            .map((m) => {
              const change = (m.value - m.before) / (10 * copies)
              return line(
                tr(traits[m.key]) + ' · ' + tr(m.copy % 2 ? 'Father' : 'Mother'),
                (change > 0 ? '+' : '') + change.toFixed(3) + ' ' + tr('pts'),
              )
            })
            .join('')
        : para(tr('Founder traits are drawn at the start. Scores range from 5 to 100.'))) +
      Object.entries(traits)
        .map(([key, label], i) => {
          const score = (100 * p.genes[key]).toFixed(1)
          const mean =
            parents.length === 2 ? (100 * midparent(...parents, key)).toFixed(1) + ' → ' : ''
          const group = {
            0: tr('Starting traits'),
            6: tr('Build and movement'),
            12: tr('Energy and recovery'),
            17: tr('Perception and accuracy'),
            22: tr('Social behaviour'),
          }[i]
          return (group ? sub(group) : '') + line(tr(label), mean + score)
        })
        .join('')
    )
  }
  return (
    top +
    (p.died
      ? ''
      : btn(
          'realtime',
          tr('Follow at one model second per second'),
          speed === realTime && !paused ? tr('Following in real time') : tr('Watch in real time'),
          'wide',
        ) +
        activity(w, p)
          .map(([k, value]) => line(k, html(value)))
          .join('')) +
    gauge(tr('Health'), p.hp, '#7fc893') +
    gauge(tr('Fullness'), Math.max(0, 100 - p.hunger), '#f1b572') +
    (w.nutrition && !p.died ? line(tr('Food deficit'), kcal(p.hunger * hungerKcal)) +
      (w.provisioning ? line(tr('Body energy reserve'), kcal(p.reserve || 0)) : '') +
      (p.lastKcal ? line(tr('Spent last hour'), kcal(p.lastKcal)) : '') : '') +
    (p.lastHelper!=null ? line(tr('Last caregiver'),html(w.people[p.lastHelper].name)) : '') +
    (p.lastNurse!=null ? line(tr('Last milk donor'),html(w.people[p.lastNurse].name)) : '') +
    gauge(tr('Hydration'), Math.max(0, 100 - p.thirst), '#7cbce0') +
    (p.died && p.reason==='Thirst' && p.hunger>95
      ? para(tr('Thirst caused the final loss of health. Hunger was also critical.')) : '') +
    gauge(p.stamina!=null ? tr('Short-term energy') : tr('Energy'), p.energy, '#b6a3dd') +
    (p.awakeHours>0 && !p.died && !sleeping(p) ? line(tr('Time awake'),tr('{0} h',p.awakeHours)) : '') +
    (p.recoveryLeft>0 && !p.died ? line(tr('Recovery sleep owed'),tr('{0} h',p.recoveryLeft)) :
      p.restUntil>w.time && !p.died ? line(tr('Planned sleep remaining'),tr('{0} h',p.restUntil-w.time)) : '') +
    (p.restBreakAt>w.time-6 && !p.died && !(p.restUntil>w.time)
      ? para(tr(({food:'Woke up hungry',water:'Woke up thirsty',danger:'Woke up to danger',displaced:'Sleep interrupted by a move'})[p.restBreak])) : '') +
    (p.stamina!=null && !p.died && age(w,p)>=3 ?
      gauge(tr('Stamina'),p.stamina,p.stamina<25?'#f1a477':'#7cd4c6') +
      line(tr('Sleep debt'),tr('{0} h',Math.max(0,p.sleepDebt-sleepReference(age(w,p))).toFixed(1))) +
      line(tr('Pace from stamina'),Math.round(100*staminaPace(p))+'%') +
      (p.stamina<25 ? para(tr('Low stamina limits travel and hunting. Sleep helps recovery.')) : '') : '') +
    paceLine(p) + agentLines(p) +
    (p.due ? para(tr('Expecting a child')) : '') +
    (w.specialize && !p.died && careLoad(w, p) === 1 ? para(tr('Caring for a child under three')) : '') +
    (p.body
      ? sub(tr('Body')) +
        line(
          tr('Height · mass'),
          tr('{0} cm', p.body.height.toFixed(1)) + ' · ' + tr('{0} kg', p.body.mass.toFixed(1)),
        ) +
        line(tr('Strength for hunting'), Math.round(100 * thrust(w, p)) + ' / 100') +
        line(tr('Base food demand'), tr('{0}% of reference', (100 * p.body.demand).toFixed(0)))
      : '') +
    crystalProfile(p) +
    sub(tr('Skills')) +
    Object.entries({ spear: tr('Spear hunting'), fire: tr('Fire making'), gather: tr('Foraging') })
      .map(([k, v]) => line(tr(v), Math.round(p.skills[k] * 100) + '%'))
      .join('') +
    sub(tr('Family origins')) +
    originsCard(shares(p)) +
    btn(
      'tab:3',
      tr('View all traits'),
      tr('View all {0} traits', Object.keys(p.genes).length),
      'wide',
    )
  )
}
function paceLine(p) {
  if (!w.metricWalking || p.died || age(w,p)<12) return ''
  const metres = activePace(w,p) / sceneMetre(w)
  const hunt=p.tracking
  const trail=hunt?.at===w.time ? line(tr('Persistence hunt'),tr('{0} km · {1} h',
    (hunt.total/1000).toFixed(1),hunt.hours)) : ''
  return trail+line(tr('Walking pace'), tr('{0} km/h · {1} m/min',
    (metres / 1000).toLocaleString(language,{minimumFractionDigits:1,maximumFractionDigits:1}),
    Math.round(metres/60)))
}
function mineralStatus(p, k) {
  const count = uses(p, k)
  if (count) return tr(count >= specialistUses ? 'Specialist · {0} uses' : 'Practiced · {0} uses', count)
  const known = p.methods?.includes(k)
  if (!receptive(w, p, k)) return tr(known ? 'Theory only' : 'Below threshold')
  return tr(known ? 'Learned · 0 uses' : 'Potential')
}

function crystalProfile(p, family = false) {
  if (!w.magic) return ''
  const genome = w.magic.inheritance
  return sub(tr('Inherited sensitivity')) +
    para(tr('Each crystal needs {0} out of 100. Lessons teach the method. Only practice improves control.', threshold)) +
    effects.map((effect, k) => {
      const value = affinity(w, p, k)
      const mentor = w.people[p.crystalMentors?.[k]]
      const until = [p.ember, p.lit, p.warm][k]
      const tint = '#' + colors[k].toString(16)
      const status = mineralStatus(p, k)
      const bar = '<div class="crystalTrait" style="--ore:' + tint + '">' +
        line('◆ ' + tr(effect), value + ' / 100') +
        '<div class="bar"><i style="width:' + value + '%"></i><b style="left:' + threshold + '%"></b></div>' +
        '<small>' + status + (until > w.time ? ' · ' + tr('{0} h', until - w.time) : '') + '</small></div>'
      const lineage = family && w.magic.society ? masterLine(w, p, k) : []
      const familyTree = lineage.length >= 3
        ? sub(tr('Dynasty · {0} generations', lineage.length)) +
          lineage.map(a => personRow(a, mineralStatus(a, k))).join('') : ''
      if (family && p.parents.length) {
        const pair = genome.alleles[p.id].slice(2 * k, 2 * k + 2)
        return bar + line(tr('Mother') + ' + ' + tr('Father'), pair.map((v, i) => {
          const change = genome.mutations.find(m => m.id === p.id && m.copy === 2 * k + i)
          return (change ? change.before + ' → ' : '') + v
        }).join(' + ')) + familyTree
      }
      return bar + (!family && mentor ? personRow(mentor, tr('Taught this method')) : '')
    }).join('')
}


function culturePanel(k) {
  const society = w.magic?.society
  if (!society) return ''
  const schools = society.schools.filter(s => s.k === k && !w.people[s.id].died)
  const { familySuccessions, disputes, choices, mediated } = society.stats
  return sub(tr('Crystal schools') + ' · ' + schools.length) +
    para(tr('A school needs a specialist and two local pupils who can use the same technique.')) +
    schools.map(s => {
      const c = w.tribes[s.camp]
      const role = c.speaker === s.id ? tr('Mediator') : tr('Teacher')
      return personRow(w.people[s.id], c.name + ' · ' + role) +
        s.pupils.map(id => personRow(w.people[id], tr('Pupil'))).join('')
    }).join('') +
    sub(tr('Across the island')) +
    line(tr('Disputes over crystals'), disputes) +
    line(tr('Disputes mediated'), mediated) +
    line(tr('Partner choices influenced by skill'), choices) +
    line(tr('Children succeeding a parent'), familySuccessions) +
    society.history.slice(0, 3).map(e => personRow(w.people[e.id], date(e.at) + ' · ' +
      (e.inherited ? tr('Succeeded a parent') : tr('Became a mediator')))).join('')
}

function mineralPanel() {
  const d = w.deposits?.[mineralIndex]
  if (!d) return empty()
  const labels = ['A spark feeds embers for five extra hours. A cold hearth still needs wood.',
    'Light gives the carrier daytime sight at night for nine hours.',
    'Water releases twelve hours of warmth against winter cold. The carrier grows thirstier.']
  const carriers = w.people.filter(p => !p.died && p.methods?.includes(d.kind))
  carriers.sort((a,b) => uses(b, d.kind) - uses(a, d.kind))
  const practitioners = carriers.filter(p => uses(p, d.kind))
  const testers = w.people.filter(p => !p.died && p.action === 'study' && p.mineral === d.uid)
  return '<div class="mineralList">' + w.deposits.map((s, j) =>
    `<button data-a="mineral:${j}" aria-pressed="${j === mineralIndex}" title="${tr(effects[s.kind])}" style="--ore:#${colors[s.kind].toString(16)}">◆ ${j+1}</button>`
  ).join('') + '</div>' +
    (w.deposits.some(s => s.available) ? btn('watchPulse', tr('Watch the next pulse'), tr('Watch the next pulse') + ' →', 'wide mineralLink') : '') +
    sub(tr(effects[d.kind])) + para(tr(labels[d.kind])) +
    gauge(tr('Charge'), d.charge / 10, '#' + colors[d.kind].toString(16)) +
    line(tr('Mineral stock'), d.available + ' / ' + d.capacity) +
    line(tr('Last pulse'), d.pulse == null ? '—' : date(d.pulse) + ' · ' + hour(d.pulse)) +
    (w.people[d.lastUser] ? personRow(w.people[d.lastUser], tr(effects[d.kind])) : '') +
    para(tr('Each pulse costs one shard and 36% charge. Sunlight restores charge. Rain slows it down.')) +
    (testers.length ? sub(tr('Testing a crystal')) + testers.map(p => personRow(p)).join('') : '') +
    sub(tr('Across the island')) +
    pack([[tr('Crystal pulses'), w.magic.pulses], [tr('Lessons'), w.magic.lessons], [tr('Burns'), w.magic.burns]]) +
    line(tr('Sparks used at hearths'), w.magic.ignitions) +
    sub(tr('People with crystal skills') + ' · ' + practitioners.length) +
    pack([[tr('Know the method'), carriers.length],
      [tr('Theory only'), carriers.filter(p => !receptive(w, p, d.kind)).length],
      [tr('Specialists'), practitioners.filter(p => uses(p, d.kind) >= specialistUses).length]]) +
    para(tr('Specialists have repeated this method at least {0} times. Below {1}, knowledge stays theoretical.', specialistUses, threshold)) +
    carriers.map(p => personRow(p, mineralStatus(p, d.kind))).join('') + culturePanel(d.kind)
}
function mineralLink(c) {
  if (!w.magic || !w.deposits.length) return ''
  const index = c ? w.deposits.reduce((best,d,i) => dist(c,d)<dist(c,w.deposits[best]) ? i : best, 0) : 0
  return btn('mineral:' + index, tr('Magic'), '✦ ' + tr('Explore crystals'), 'wide mineralLink')
}
function culture(members,c) {
  const usage = new Map()
  for (const p of members)
    for (const [context, word] of Object.entries(p.words)) {
      const key = (w.openCulture ? gloss(context) : tr(context)) + ' · “' + word.form + '”'
      usage.set(key, (usage.get(key) || 0) + 1)
    }
  const rows = Array.from(usage).sort((a, b) => b[1] - a[1])
  return (
    sub(tr('Subsistence skills')) +
    line(tr('Spear users'), members.filter((p) => p.skills.spear > 0.08).length) +
    line(tr('Fire keepers'), members.filter((p) => p.skills.fire > 0.1).length) +
    (w.innovation
      ? line(tr('Practitioners'), members.filter((p) => p.know).length) +
        btn('inventions', tr('Inventions'), tr('Inventions'), 'wide')
      : '') +
    (w.adaptiveCulture && c.materials
      ? sub(tr('Workshop supplies')) +
        Object.entries(c.materials).map(([k,n])=>line(tr(k),n)).join('') +
        sub(tr('Specialists')) +
        members.flatMap(p=>Object.keys(p.practice??{}).filter(k=>expert(p,k))
          .map(k=>personRow(p,tr(actions[k]??k)))).join('')
      : '') +
    sub(tr('Signals and speakers')) +
    (rows.map(([t, n]) => line(t, n + ' / ' + members.length)).join('') || empty())
  )
}
const originName = (c) =>
  c.parent == null ? tr(populations[dominant(c)]) : tr('From {0}', html(w.tribes[c.parent].name))
function bandPanel(c,members) {
  if(!w.bands)return ''
  if(c.mergedInto!=null){
    const to=w.tribes[c.mergedInto]
    return btn('camp:'+to.id,tr('Joined camp'),tr('Joined camp')+' · '+html(to.name)+' · '+date(c.mergedAt),'wide')
  }
  if(!members.length)return ''
  const p=leaderOf(w,c),role=c.guide
  const host=c.lastMerger
  return (p ? sub(tr('Camp leader')) + personRow(p,tr('Leading since {0}',date(role.since)))+
    line(tr('Trust of other adults'),Math.round(100*role.trust)+'%')+
    (role.proposal ? line(tr('Proposed priority'),tr(({provision:'Secure food',shelter:'Care and firewood',discover:'Explore and learn'})[role.proposal])) : '')+
    (role.visit ? personRow(w.people[role.visit.person],tr('Visit to {0}',w.tribes[role.visit.host].name)+' · '+date(role.visit.at)) : '')+
    para(tr('Leadership depends on trust, experience, care and supplies brought home.')) : '') +
    (c.assembly ? para(tr('Gathering for a move')) : '') +
    (host ? btn('camp:'+host.from,tr('Inspect'),tr('Welcomed {0} from {1}',host.n,html(w.tribes[host.from].name)),'wide') : '')+
    (!localPairs(w,members) ? para(tr('No unrelated pairs here')) : '')+
    line(tr('Visits leading to settlement'),c.newcomers??0)+
    line(tr('Parents born in different camps'),c.crossBirths??0)
}

function tribeView() {
  const family = familyStats(w, tribe)
  const offspring = w.tribes.filter((c) => c.parent === tribe)
  const c = w.tribes[tribe],
    members = w.people.filter((p) => p.tribe === tribe && !p.died)
  return (
    sub(html(c.name) + ' · ' + originName(c)) +
    historyButton('camp',c.id) +
    btn('nearby:' + c.id, tr('Explore surroundings'), tr('Explore surroundings'), 'wide') +
    bandPanel(c,members) +
    (w.living && c.plan ? line(tr('Camp priority'),tr(({provision:'Secure food',shelter:'Care and firewood',discover:'Explore and learn'})[c.plan.pick]))+
      para(date(c.plan.at)+' · '+hour(c.plan.at)+' · '+tr(({teacher:'Gemini Decision 2',student:'Learned locally',local:'Local choice',outcome:'Learned from outcomes'})[c.plan.source])) : '') +
    (!lab && !timeline.reviewing && c.size
      ? btn('rename', tr('Rename this camp'), tr('Rename camp'), 'wide')
      : '') +
    (!lab && c.size ? fateActions(timeline, c.id, true) : '') +
    (c.ashAt
      ? line(tr('Volcanic ashfall'), date(c.ashAt) + ' · ' + tr('Food lost') + ' ' + (c.diet ? kcal(c.ashLost) : c.ashLost))
      : '') +
    line(tr('Founded'), date(c.founded)) +
    (w.setup?.region ? line(tr('Location'), formatPoint(coordinates(w.setup.region, c.x, c.z))) : '') +
    (c.closed != null && c.mergedInto==null ? line(tr('Abandoned'), date(c.closed)) : '') +
    (c.parent != null
      ? btn(
          'camp:' + c.parent,
          tr('Visit parent camp'),
          tr('Parent camp') + ' · ' + html(w.tribes[c.parent].name),
          'wide',
        )
      : '') +
    pack([
      [tr('People'), members.length],
      c.diet ? ['kcal', totalKcal(c.diet.stock)] : [tr('Food'), Math.floor(c.food)],
      [tr('Water'), Math.floor(c.water)],
    ]) +
    (c.relocation ? para(tr('Camp on the move')) : '') +
    (c.outpost ? sub(tr(c.outpost.established ? 'Hunting camp' : 'Hunting expedition')) +
      members.filter(p=>p.expedition).map(p=>personRow(p)).join('') : '') +
    treeButton('camp') +
    (c.diet ? campDiet(c) + btn('eco:3', tr('Food & packs'), tr('Food & packs'), 'wide') : '') +
    line(tr('Members born elsewhere'), members.filter((p) => p.birthCamp !== tribe).length) +
    line(tr('Hearth'), c.fire > 0 ? tr('Burning') : tr('Out')) +
    line(tr('Firewood'), c.wood) +
    (w.fieldSites??[]).filter(s=>s.tribe===c.id).map(s=>
      line(tr('Field camp'),tr(s.reported?'Help requested':'Calling for help')+' · '+s.cut+' kg')+
      (s.sled?line(tr('Travois'),(s.sled.active?.length??0)+' · '+loadWeight(s.sled.cargo)+' kg'+(s.sled.waiting?' · '+tr('Waiting for help'):'')):'')).join('') +
    (c.fieldReturns?
      line(tr('Game delivered'),c.fieldReturns.kg+' kg')+
      line(tr('Including fat'),c.fieldReturns.fat.toFixed(1)+' kg')+
      line(tr('Cured meat'),c.fieldReturns.cured+' kg')+
      line(tr('Hide'),c.fieldReturns.hide+' kg')+
      line(tr('Ivory'),c.fieldReturns.ivory+' kg')+
      line(tr('Travois'),c.fieldReturns.teamKg+' kg'):'') +
    mineralLink(c) +
    line(tr('Living generations'), new Set(members.map((p) => p.generation)).size) +
    line(tr('Potential pairs in camp'), family.pairs) +
    line(
      c.lastBirth ? tr('Years since last birth') : tr('Years without births'),
      family.years.toFixed(1),
    ) +
    offspring
      .map((a) =>
        btn(
          'camp:' + a.id,
          tr('Inspect') + ' ' + html(a.name),
          tr('Founded') + ' ' + html(a.name) + ' · ' + (a.size || tr('Abandoned')),
          'wide',
        ),
      )
      .join('') +
    tabs([tr('People'), tr('Culture')], campTab, 'culture') +
    (campTab
      ? culture(members,c)
      : sub(tr('Follow a person')) +
        (members.map((p) => personRow(p)).join('') || para(tr('The camp is empty.'))))
  )
}
function lastDay(){
  const last=w.people.reduce((a,b)=>a.died>=b.died?a:b)
  return '<div class="fateBox">'+sub(tr('No one remains on the island.'))+
    '<b>'+html(last.name)+' · '+date(last.died)+' · '+hour(last.died)+'</b>'+
    line(tr('Cause of death'),html(recordText(last.reason)))+
    (last.died>timeline.start ? btn('lastDay:'+last.id,tr('Rewind one day'),tr('Rewind one day'),'wide'):'')+
    btn('continueWild',tr('Watch wildlife'),tr('Watch wildlife'),'wide')+'</div>'
}
function stopAtEnd(){
  if(lab || w.counts.deaths!==w.people.length || !w.people.some(p=>p.died===w.time))return false
  paused=true
  watching=null
  acc=0
  speed=1
  v.before(w)
  openPanel('people',true)
  update(true)
  save(0)
  return true
}
function population() {
  const alive = w.people.filter((p) => !p.died)
  const active = w.tribes.filter((c) => c.size)
  const favourites = watched(w)
  const all = w.series.concat([{ n: w.tribes.map((c) => c.size) }])
  const max = Math.max(20, ...all.map((a) => Math.max(...a.n)))
  return (
    (!alive.length && w.people.length ? lastDay() : '') +
    (favourites.length
      ? sub('★ ' + tr('My people')) +
        favourites
          .map((p) =>
            personRow(
              p,
              p.died
                ? tr('Died') + ' · ' + date(p.died)
                : danger(w, p)
                  ? tr('Needs help')
                  : w.tribes[p.tribe].name + ' · ' + tr(actions[p.action]),
            ),
          )
          .join('')
      : '') +
    pack([
      [tr('People'), alive.length],
      [tr('Births'), w.counts.births],
      [tr('Deaths'), w.counts.deaths],
    ]) +
    historyButton('world') +
    line(tr('Rules'), experiment(w)) +
    treeButton('world') +
    btn('evolution', tr('Evolution'), tr('Evolution · E'), 'wide') +
    btn('lab', tr('Open the family investigation'), tr('Field lab · Follow a family'), 'wide') +
    sub(tr('Population by year')) +
    `<svg width="100%" viewBox="0 0 300 94" class="chart"><path d="M0 30H300M0 60H300M0 90H300" stroke="#ffffff22"/>${w.tribes.map((c) => '<polyline points="' + all.map((a, j) => [(j * 300) / (all.length - 1), 90 - ((a.n[c.id] || 0) * 85) / max].join(',')).join(' ') + '" stroke="' + c.color + '" stroke-width="2.5" fill="none"/>').join('')}</svg>` +
    line(
      tr('Year') + ' ' + (1 + Math.floor(w.series[0].at / yearHours(w))),
      tr('Year') + ' ' + (1 + Math.floor(w.time / yearHours(w))),
    ) +
    sub(tr('{0} occupied camps', active.length)) +
    (active
      .map(
        (c) =>
          `<button class="person" style="--c:${c.color}" data-a="camp:${c.id}">${icon('camp' + dominant(c), 23)}<span>${html(c.name)}<small>${originName(c)}</small></span>${c.size}${icon('next', 16)}</button>`,
      )
      .join('') || para(tr('No one remains on the island.'))) +
    sub(tr('Settlement history')) +
    w.tribes.filter(c=>!c.size).map(c=>btn('journal:camp:'+c.id,tr('Camp history'),icon('rewind',16)+
      (c.mergedInto==null ? html(c.name)+' · '+tr('Abandoned') :
        html(tr('{0} merged with {1}',c.name,w.tribes[c.mergedInto].name))),'wide')).join('') +
    line(tr('New camps'), w.tribes.filter((c) => c.parent != null).length) +
    (w.region || w.seasonalMoves ? line(tr('Camp moves'), (w.region ?? w.seasonalMoves).moves) : '') +
    (w.seasonalMoves ? btn('watchMove', tr('Follow the next camp move'), tr('Follow the next camp move'), 'wide') : '') +
    line(tr('Individual moves'), w.movements.filter((m) => m.kind === 'migration').length) +
    (w.bands ? line(tr('Camp mergers'),w.bands.stats.fusions) : '') +
    line(tr('Abandoned'), w.tribes.filter((c) => c.closed != null && c.mergedInto==null).length) +
    events(
      w.movements
        .slice(-movementLimit)
        .reverse()
        .map((m) => ({
          at: m.at,
          tribe: m.to ?? m.from,
          id: m.ids[0],
          type:m.kind,
          display:
            m.kind==='seasonal'
              ? tr('{0} moved {1} km', w.tribes[m.from].name, m.km.toFixed(1))
              : m.kind === 'abandonment'
              ? tr('{0} is empty', w.tribes[m.from].name)
              : m.kind === 'migration'
                ? tr(
                    '{0} joined {1} from {2}',
                    w.people[m.ids[0]].name,
                    w.tribes[m.to].name,
                    w.tribes[m.from].name,
                  )
                : tr(
                    '{0} left {1} to found {2}',
                    m.ids.length,
                    w.tribes[m.from].name,
                    w.tribes[m.to].name,
                  ),
        })),
      true,
    ) +
    (w.movements.length > movementLimit
      ? btn('moreMoves', tr('Earlier moves'), tr('Earlier moves'), 'wide')
      : '') +
    btn(
      'region',
      tr('Regional history · 5,000 years'),
      tr('Regional history · 5,000 years'),
      'wide',
    ) +
    line(tr('Mixed ancestry'), alive.filter(mixed).length) +
    sub(tr('Average family origins')) +
    (alive.length ? originsCard(average(alive)) : empty()) +
    para(
      tr(
        'A child takes half of each parent’s family tree. These percentages describe ancestry in the model. A person can move to another camp without changing them.',
      ),
    ) +
    sub(tr('Shared knowledge')) +
    line(tr('First contact'), w.contact ? tr('Yes') : tr('Not yet')) +
    line(tr('Using signals'), alive.filter((p) => Object.keys(p.words).length).length) +
    btn('ecology', tr('Resources and wildlife'), tr('Resources and wildlife'), 'wide')
  )
}
const research = launch === 'research' && (location.protocol==='file:' || location.pathname.endsWith('/Genesis.html'))
const ideaLaunch=launch==='ideas'
const seasonLaunch = launch === 'seasons' && (localGame || location.pathname === '/view/demo')
const annualLaunch = launch === 'annual' && (localGame || location.pathname === '/view/demo')
const fieldLaunch = launch === 'fieldwork' && (localGame || location.pathname === '/view/demo')
const calorieLaunch = launch === 'calories' && (localGame || location.pathname === '/view/demo')
const wildlifeLaunch = launch === 'wildlife' && localGame
const chaseLaunch = launch === 'chase' && localGame
// Keep the offline Watch now shortcut separate from the player's sandbox.
// Embedded snapshots must keep their server-injected slot prefix.
const storageName = mammothLesson ? 'genesis-mammoths-v1' : fieldReplay ? 'genesis-scout-v1-'+studySeed : localGame && liveWatch ? 'genesis-living-v1' : studyLaunch ? 'genesis-persistence-v1-'+studySeed+'-'+studyArm : localGame && launch === 'watch' ? 'genesis-watch-v1' : chaseLaunch ? 'genesis-chase-v1' : seasonLaunch ? 'genesis-seasons-v1' : annualLaunch ? 'genesis-annual-v1' : fieldLaunch ? 'genesis-fieldwork-v1' : calorieLaunch ? 'genesis-calories-v1' : wildlifeLaunch ? 'genesis-wildlife-v1' : ideaLaunch ? 'genesis-ideas-v1' : research ? 'genesis-research-v1' : launch === 'fate' ? 'genesis-fate-v1' : 'genesis-observer-en-v7'
const prefix = storageName === 'genesis-observer-en-v7' ? 'genesis-en-v7-' : storageName + '-'
// Larger manual snapshots go into IndexedDB. Slot 0 remains synchronous on pagehide.
const manual = new Map()
let database,
  ready = false
function prepareSlots() {
  try {
    const open = indexedDB.open(storageName, 1)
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
  if (lab) return false
  // Study links always start at the common opening census. Keep manual
  // snapshots, but don't fill local storage with unused study autosaves.
  if ((studyLaunch || fieldReplay) && !slot) return true
  const snapshot = timeline.snapshot(!!slot)
  if (speed < 0.25 && !reverse && !timeline.pending && (slot || !timeline.reviewing))
    snapshot.playback = { fraction: clamp(acc, 0, 0.999999999), speed }
  if (w.foodWeb && target === 'animal' && (slot || !timeline.reviewing))
    snapshot.playback = { ...snapshot.playback, animal: animalId }
  if (timeline.origin.gameId && target === 'person' && snapshot.people[selected]?.star &&
      !snapshot.people[selected].died && (slot || !timeline.reviewing)) {
    snapshot.playback = { ...snapshot.playback, person: selected }
  }
  const pages = sketches(timeline,snapshot.time)
  if (pages.length) snapshot.playback = { ...snapshot.playback, sketches:pages }
  const reports = archived(timeline,snapshot.time)
  if (reports.length) snapshot.playback = { ...snapshot.playback, reports }
  if (slot && database) {
    const copy = structuredClone(snapshot)
    const tx = database.transaction('snapshots', 'readwrite')
    tx.objectStore('snapshots').put(copy, slot)
    tx.oncomplete = () => {
      manual.set(slot, copy)
      note(tr('Snapshot saved'))
      if (mode === 'save') refresh()
    }
    tx.onabort = () => note(tr('Snapshot failed'))
    return false
  }
  try {
    try {
      localStorage.setItem(prefix + slot, JSON.stringify(snapshot))
    } catch (error) {
      if (!snapshot.replayPoint && !reports.length) throw error
      if (snapshot.playback) delete snapshot.playback.reports
      delete snapshot.replayPoint
      localStorage.setItem(prefix + slot, JSON.stringify(snapshot))
    }
    if(timeline.remote){
      const saving=timeline.store(slot,snapshot.time)
      if(slot){
        saving.then(()=>{note(tr('Snapshot saved'));refresh()})
        return false
      }
    }
    return true
  } catch {
    note(tr('Unable to save. Check the available storage in your browser.'))
    return false
  }
}
function readClock(stored) {
  const c = stored?.playback
  if (c && Number.isFinite(c.fraction) && Number.isFinite(c.speed)) {
    speed = clamp(c.speed, realTime, 0.25)
    acc = clamp(c.fraction, 0, 0.999999999)
  }
}
function resumeHero(stored) {
  if (w.foodWeb && Number.isInteger(stored?.playback?.animal)) {
    const subject = w.animals.find((a) => !a.dead && a.uid === stored.playback.animal)
    if (subject) {
      kind = subject.kind
      animalId = subject.uid
      target = 'animal'
      v.focus(subject, true)
      track()
      return
    }
  }
  const id = stored?.playback?.person
  if (!timeline.origin.gameId || !Number.isInteger(id)) return
  const p = w.people[id]
  if (!p?.star || p.died) return
  followActor(p)
  track()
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
  if (!ready) return para(tr('Loading snapshots…'))
  return (
    para(
      tr(
        'Snapshots keep the world and its memories in this browser. Load one to resume, or branch to explore another possible future.',
      ),
    ) +
    (timeline.origin.gameId ? para(tr('Names and favourites return to the saved hour. Crystals and decisions are shared across saves of this game.')):'')+
    (timeline.reviewing
      ? para(tr('Saving or exporting captures the hour on screen. Autosave keeps the latest hour.'))
      : '') +
    btn(
      'fork',
      tr('Explore choices'),
      timeline.origin.gameId
        ? tr('Make a decision') + ' · ◆ ' + balance(timeline)
        : tr('A/B experiment from this hour'),
      'wide',
    ) +
    btn('export', tr('Save world data to a file'), tr('Export JSON for Prometheus'), 'wide') +
    [0, 1, 2, 3]
      .map((i) => {
        const a = read(i)
        return (
          sub(i ? tr('Snapshot') + ' ' + i : tr('Autosave')) +
          line(
            a ? date(a.time) + ' · ' + hour(a.time) : tr('Empty'),
            a ? tr('Seed') + ' ' + a.origin : '',
          ) +
          '<div class="tabs">' +
          (a
            ? btn('load:' + i, tr('Load'), tr('Load')) +
              (a.replay?.gameId
                ? ''
                : btn('branch:' + i, tr('Change future random events'), tr('Branch')))
            : '') +
          (i ? btn('store:' + i, tr('Save'), a ? tr('Overwrite') : tr('Save')) : '') +
          '</div>'
        )
      })
      .join('') +
    btn('wizard', tr('Customize geography and population'), tr('New world wizard'), 'wide') +
    line(
      tr('Geography'),
      w.setup?.region
        ? tr('Earth') + ' · ' + tr('{0} km', w.setup.region.km)
        : tr(geographies[w.setup?.geo ?? 'rivers'][0]),
    ) +
    (w.setup?.region ? line(tr('Center'), formatPoint(w.setup.region)) : '') +
    line(
      tr('Climate'),
      tr(zoneFor(w).name) + (w.setup?.region ? '' : ' · ' + zoneFor(w).latitude),
    ) +
    line(tr('Magic'), tr(w.magic ? 'Magic on' : 'Magic off')) +
    line(tr('Resource abundance'), tr(supplies[w.setup?.supply ?? 'normal'][0])) +
    sub(tr('Matched experiments')) +
    line(tr('Current rules'), experiment(w)) +
    para(
      tr(
        'Restart with this seed and a fixed weather sequence. The field trial adds uphill travel, load and pregnancy costs, full feeding transfers and local soil depletion.',
      ),
    ) +
    '<div class="tabs">' +
    btn('control:' + w.origin, tr('Matched control'), tr('Control') + ' · ' + w.origin) +
    btn('trial:' + w.origin, tr('Field trial'), tr('Field trial') + ' · ' + w.origin) +
    '</div>' +
    sub(tr('New island')) +
    para(
      tr(
        'Restart in the sandbox with the same map, starting camps and rules. Choose a new seed or repeat the original one.',
      ),
    ) +
    '<div class="tabs">'+
    btn('restart', tr('New world'), tr('Random seed')) +
    btn('restart:' + w.origin, tr('World seed'), tr('Seed')+' '+w.origin) +
    '</div>' + sub(tr('Standard island')+' · 6 × 12') +
    '<div class="tabs">' +
    btn('reset:731', tr('Default island'), tr('Seed') + ' 731') +
    btn('reset:331', tr('Second island'), tr('Seed') + ' 331') +
    '</div>' +
    (confirm
      ? '<div class="confirm">' +
        para(
          tr(confirm.startsWith('store') ? 'Replace the snapshot?' : 'Replace the current world?'),
        ) +
        btn('yes', tr('Yes'), tr('Confirm')) +
        btn('no', tr('No'), tr('Cancel')) +
        '</div>'
      : '')
  )
}
function help() {
  return (
    (!lab && !timeline.pending && nextSubject(w)
      ? btn('welcome', tr('How to play'), tr('How to play') + icon('next',16), 'wide') : '') +
    (!lab ? btn('changes',tr('What changed?'),tr('What changed?')+icon('next',16),'wide') : '') +
    (timeline.origin.gameId
      ? sub(tr('Decisions · B')) + para(tr(
          'Start with ◆ 10 and save up to ◆ 20. Open a person for a lesson or first aid and a camp for ashfall. Decisions survive reloads.',
        ))
      : sub(tr('A/B experiments · B')) + para(tr('Use A/B to change one condition, compare two futures and keep one.'))) +
    sub(tr('Time zoom · T')) +
    para(
      tr(
        'Drag the speed dial from real time to years per second. Actual speed depends on the number of people and the device. Decisions occur hourly. The map animates movement between decisions.',
      ),
    ) +
    para(
      tr(
        'Scan recorded population, narrow the chart to a year or day, then open the selected hour. Golden marks show new camps. Follow next looks for a hunt, wood gathering or a supply run for up to one model year, then slows to real time.',
      ),
    ) +
    sub(tr('Camera')) +
    para(
      tr(
        'Select a camp banner and choose a person to follow. You can also click a figure directly on the island.',
      ),
    ) +
    line(tr('Field journal'), 'J') +
    btn('cinema',tr('Cinema · H'),filmIcon+tr('Cinema · H'),'wide') +
    para(tr('The camera follows events as they happen. Switch scenes with →. Exit with H or Esc.')) +
    para(tr('Press P to stay with one character. Use → for another angle or P again to follow other stories.')) +
    btn('cleanView',tr('Hide controls · Shift + H'),carving('frame',18)+tr('Hide controls · Shift + H'),'wide') +
    line(tr('Zoom'), tr('Scroll or pinch')) +
    line(tr('Pan'), tr('Drag')) +
    line(tr('Orbit'), tr('Right drag or Shift + drag')) +
    para(tr('With two fingers, twist or slide sideways to orbit. Slide up or down to tilt. Pinch to zoom.')) +
    line(tr('While following'), tr('Drag with one finger or the left mouse button to stop following')) +
    line(tr('Jump one month'), '[ / ]') +
    para(tr('Select an event to watch the lead-up. Select the replay caption to see related people and camps.')) +
    line(tr('Island view'), 'Esc') +
    btn('boxes',tr('Collision boxes'),tr('Collision boxes')+' · C') +
    sub(tr('Time')) +
    line(tr('Pause or resume'), tr('Space')) +
    line(tr('Step back or forward'), '← / →') +
    line(tr('Jump one day'), 'Shift + ← / →') +
    line(tr('Play backwards'), 'R') +
    line(tr('Return to latest'), 'End') +
    para(
      tr(
        'Drag the timeline to inspect an earlier hour. Use the clock beside a chronicle entry to stop one hour before it. Replay stops at the latest hour. Press play again to continue the simulation.',
      ),
    ) +
    para(
      tr(
        w.yearDays ? 'A year has 365 days of 24 hours. Speed depends on your device.' : 'At 1×, one second passes per second. A year has 48 simulated days. Maximum speed depends on your device.',
      ),
    ) +
    sub(tr('Wildlife')) +
    para(
      tr(
        'Open the paw menu to follow an animal, inspect its breeding cycle or check remaining food, water and wood. The simulation year starts in March.',
      ),
    ) +
    sub(tr('Experiment design')) +
    historyButton('world') +
    line(tr('Rules'), experiment(w)) +
    para(
      tr(
        'Use Memory to compare the last three highest action scores. World snapshots offers a matched weather control and a field trial for the same seed.',
      ),
    ) +
    para(
      tr(
        'You can choose Homo sapiens, Neanderthals and Denisovans. All start with fire, shelters, spears and shared supplies. Adults can join other camps after repeated contact. Under pressure, groups can move to a clearing they have explored. Open Population to revisit a move.',
      ),
    ) +
    para(
      tr(
        'Names are observer labels. In this experiment, people begin without a shared vocabulary. They associate sounds with situations through experience.',
      ),
    ) +
    para(
      tr(
        'Open Population → Regional history to compare migration scenarios across 5,000 years. The island is a separate local experiment.',
      ),
    ) +
    para(
      tr(
        'Use the paw to track wildlife, stocks and injuries. Open Encounters in the chronicle to review aid, attacks and raids. Select a person and open Memory to see their fear, anger and grievances.',
      ),
    ) +
    para(
      tr(
        'Your observations stay on this device. This is a simplified simulation. See the README for assumptions and sources.',
      ),
    )
  )
}
function exchangePanel() {
  if (!w.exchange) return ''
  const s = w.exchange.stats
  const outbound = w.people.filter(p => p.errand && !p.errand.cache && !p.died)
  const stages = {
    outbound: 'Seeking help from another camp', shortage: 'Neighbors had no surplus',
    missed: 'Returned without reaching a host', refusal: 'Request declined',
    barter: 'Exchanged firewood for food', gift: 'Received food from neighbors',
    arrival: 'Brought food from neighbors',
  }
  const ties = w.alliances?.stats
  return (ties ? sub(tr('Alliances')) +
    line(tr('Active agreements'), Object.entries(w.alliances.ties).filter(([key,a])=>a.until>w.time && key.split('/').every(id=>w.tribes[id].size)).length) +
    line(tr('Reports brought home'), ties.reports) +
    line(tr('Joint hunts'), ties.jointHunts) +
    line(tr('Guest stays'), ties.stays) +
    line(tr('Groups returned'), ties.returns) +
    line(tr('Early mergers'), ties.earlyMergers) +
    w.people.filter(p=>!p.died && p.stay).map(p=>personRow(p,
      w.tribes[p.stay.home].name+' → '+w.tribes[p.tribe].name)).join('') : '') +
    sub(tr('Food between camps')) +
    pack([[tr('Requests made'), s.requests], [tr('Gifts received'), s.gifts], [tr('Barter'), s.trades]]) +
    line(tr('No surplus'), s.unavailable) +
    line(tr('Requests declined'), s.refused) +
    line(tr('Gifts reciprocated'), s.returnedGifts) +
    line(tr('Food delivered'), kcal(s.delivered)) +
    line(tr('In transit'), kcal(s.sent - s.delivered - s.lost)) +
    line(tr('Lost or spoiled'), kcal(s.lost)) +
    outbound.map(p => personRow(p, (p.errand.back ?
      (p.errand.kcal ? kcal(p.errand.kcal) : tr('Returning to camp')) : tr('Requesting food')) +
      ' → ' + w.tribes[p.errand.back ? p.tribe : p.errand.host].name)).join('') +
    w.exchange.history.slice(0, 4).map(e => personRow(w.people[e.id], date(e.at) + ' · ' +
      tr(stages[e.stage]) + ' · ' + w.tribes[e.camp].name + ' ↔ ' + w.tribes[e.other].name)).join('')
}
function encounters() {
  const r = relations(w)
  return (
    btn(
      'alert',
      tr('Toggle automatic pause on an attack between camps'),
      pauseOnAttack
        ? tr('Pause on intergroup attack · On')
        : tr('Pause on intergroup attack · Off'),
      'wide',
    ) +
    btn(
      'danger',
      tr('Pause on a predator pursuit'),
      tr('Pause on predator pursuit') + ' · ' + (pauseOnPredator ? tr('On') : tr('Off')),
      'wide',
    ) +
    sub(tr('Predators')) +
    line(
      tr('Pursuits'),
      w.tribes.reduce((n, c) => n + c.ledger.pursuits, 0),
    ) +
    line(
      tr('Attacks on people'),
      w.tribes.reduce((n, c) => n + c.ledger.attacks, 0),
    ) +
    sub(tr('Between camps')) +
    pack([
      [tr('Contacts'), r.meetings],
      [tr('Aid given'), r.aid],
      [tr('Attacks'), r.external],
    ]) +
    line(tr('Successful raids'), r.raids) +
    line(tr('Food taken'), r.taken) +
    exchangePanel() +
    sub(tr('Across the island')) +
    line(tr('Attacks within camps'), r.internal) +
    line(tr('Withdrawals'), r.retreats) +
    para(
      tr(
        'Contacts count nearby exchanges, including repeated meetings. A raid counts when food changes hands. An attack counts even if the defender wins.',
      ),
    ) +
    sub(tr('Recent encounters')) +
    (events(r.history, true) || empty())
  )
}
let panelHTML = ''
function refresh() {
  if (!mode) return
  const eco = ecologyPanels(w, { tabs, sub, pack, line, para, btn, gauge, date, referenceCopy, seasonalCopy, agentLines })
  const title = {
    evolution: tr('Evolution'),
    lab: tr('Field lab'),
    magic: tr('Magic'),
    ecology: tr('Ecosystem'),
    animal: tr('Wildlife'),
    camp: w.tribes[tribe]?.name || tr('Camp'),
    people: tr('Population'),
    region: tr('Regional history'),
    supply: tr('Camp supplies'),
    album: tr('Field journal'),
    journal: tr('Explore history'),
    book: tr('Island chronicle'),
    save: tr('World snapshots'),
    person: tr('Following'),
    changes: tr('What changed?'),
    help: tr('Field guide'),
  }[mode]
  const body = {
    evolution: () =>
      evolution(w, evolutionTab, focusScore, watching, {
        line,
        para,
        btn,
        tabs,
        sub,
        pack,
        date,
        hour,
        start: timeline.start,
        training: !!lab,
      }),
    lab: () => lesson(timeline.latest, lab, { btn, line, para, date, hour, sub }),
    magic: mineralPanel,
    ecology: () => mineralLink() + eco.overview(ecoTab),
    animal: () => (target==='animal' && w.animals.some(a=>a.uid===animalId && !a.dead)
      ? followMovie() : '') + eco.detail(kind, animalId),
    camp: tribeView,
    people: population,
    region,
    supply: supplyPanel,
    album: () => journal.body(timeline),
    changes: () => changePanel(timeline, date, hour, launch === 'watch' && !timeline.origin.gameId),
    journal: historyView.body,
    book: () =>
      historyButton('world') +
      tabs([tr('Events'), tr('Milestones'), tr('Encounters')], bookTab, 'history') +
      (bookTab === 2
        ? encounters()
        : events(bookTab ? w.milestones.slice().reverse() : w.events, true)),
    person,
    help,
    save: saves,
  }[mode]()
  const scroll = panel.scrollTop
  const nextHTML =
    '<div class="ptop">' +
    (mode === 'animal'
      ? tool('ecology', tr('All species'), 'back')
      : mode === 'person'
        ? tool(
            w.people[selected] ? 'camp:' + w.people[selected].tribe : 'people',
            tr('Back to camp'),
            'back',
          )
        : mode === 'camp'
          ? tool('people', tr('All camps'), 'back')
          : '') +
    details.heading(title, target === mode) +
    tool('close', tr('Close')) +
    '</div><div class="inner" id="panelContent">' +
    body +
    '</div>'
  if (nextHTML === panelHTML) return
  const focused = panel.contains(document.activeElement) && document.activeElement.dataset.a
  const screen = [mode, mode === 'person' ? selected : mode === 'camp' ? tribe : mode === 'animal' ? animalId : '',
    mode === 'camp' ? campTab : mode === 'book' ? bookTab : mode === 'ecology' ? ecoTab : ''].join(':')
  panel.innerHTML = panelHTML = nextHTML
  if (focused && panel.dataset.screen === screen)
    Array.from(panel.querySelectorAll('[data-a]')).find(el => el.dataset.a === focused)?.focus({preventScroll:true})
  if (panel.dataset.screen !== screen && !reduceMotion.matches) {
    $('#panelContent').animate([{opacity:0.3, transform:'translateY(7px)'},{opacity:1,transform:'none'}],
      {duration:185,easing:'ease-out'})
  }
  panel.dataset.screen = screen
  panel.scrollTop = scroll
}
const rename = document.body.appendChild(document.createElement('dialog'))
rename.id = 'rename'
rename.setAttribute('aria-labelledby', 'renameTitle')
rename.innerHTML = `<form><h2 id="renameTitle">Rename camp</h2>
  <input id="campName" dir="auto" aria-label="Camp name" autocomplete="off" maxlength="${nameLimit}" required>
  <p>Earlier records keep the name used at the time.</p>
  <div class="setupFoot"><button type="button">Cancel</button><button type="submit">Save name</button></div></form>`
const labelRename = bindLabels(rename)
const nameInput = $('#campName')
rename.querySelector('button').onclick = () => rename.close()
nameInput.oninput = () =>
  nameInput.setCustomValidity(campName(nameInput.value) ? '' : tr('Enter a camp name.'))
localForm(rename.querySelector('form'), () => {
  if (!timeline.rename(tribe, nameInput.value)) return
  rename.close()
  update(true)
  refresh()
  save(0)
})
async function action(a, yes = false) {
  if (welcome.open) return
  if (a === 'welcome') return welcomeWorld(true)
  if (a.startsWith('deliberation:')) {
    const [,id,at]=a.split(':').map(Number)
    if (w.people[id]?.deliberations?.some(d=>d.at===at) || w.people[id]?.lastEncounter?.at===at ||
        w.living?.record[at]?.['s'+id] || w.living?.record[at]?.['p'+id]) {
      openPanel('')
      seek(at,{id,memory:true})
    }
    return
  }
  if (a === 'playNature' && launch === 'watch') {
    if (localGame) location.assign('?launch=nature')
    else if (location.pathname === '/view/demo') parent.postMessage('evosim:nature:v1:start','*')
    return
  }
  if (a === 'bioVision' && target === 'animal' && v.firstPerson) {
    v.setBioVision(!v.bioVision)
    syncFpvHint()
    return
  }
  if (a === 'fpv' && (target === 'person' || target === 'animal')) {
    const next = v.setFirstPerson(!v.firstPerson)
    if (next && mode) openPanel('')
    details.setFpv(next)
    syncFpvHint()
    refresh()
    return
  }
  if (a === 'pinCinema' && (target === 'person' || target === 'animal')) return cinema(true,false,true)
  if (a === 'cinema' || a === 'cleanView') return cinema(!movie.active, a==='cleanView')
  if (a === 'album' && (lab || timeline.pending || $('#album').hidden)) return
  if (fastForward && !['plus','minus','north'].includes(a)) {
    fastForward = null
    paused = true
    acc = 0
    controls()
    if (a === 'pause') return
  }
  if (replayEvent && !['returnHistory','pause','plus','minus','north'].includes(a) && !a.startsWith('speed:')) replayEvent=null
  if (a.startsWith('stock:')) {
    const k=a.slice(6)
    return action(k==='camps'?'journal:world:0':k==='animals'?'eco:0':k==='living'?'people':'supply')
  }
  if (a.startsWith('tree:')) {
    if (!timeline.pending && !tree.visible) tree.open(w, a.slice(5), target === 'person' ? selected : null, tribe, date(w.time))
    return
  }
  if (a==='boxes') {
    v.toggleBoxes()
    return
  }
  if (['wild', 'move', 'visit', 'pulse', 'expedition'].includes(watching?.kind) && !['plus', 'minus', 'north'].includes(a)) {
    watching = null
    paused = true
    speed = 1
    acc = 0
    controls()
    if (a === 'pause') return
  }
  if(idea && !['ideaLesson','nextIdea','plus','minus','north'].includes(a))idea=null
  if(watching?.kind==='ideas' && !['plus','minus','north'].includes(a)){
    endIdeas()
    controls()
    if(a==='pause'||a==='endIdeas')return
  }
  if (a === 'zoomTime') {
    zoom.toggle()
    return
  }
  zoom.close()
  if (lab?.running && a !== 'runLab') {
    lab.running = false
    paused = true
    refresh()
    controls()
    if (a === 'pause') return
  }
  if (lab && ['save', 'wizard'].includes(a)) {
    openPanel('lab')
    note(tr('Return to your world to change setup or save.'))
    return
  }
  if (a === 'realtime') {
    changeSpeed(realTime)
    refresh()
    return
  }
  if (['step', 'pause', 'reverse'].includes(a)) watching = null
  const [k, n, personId] = a.split(':'),
    i = Number(n)
  switch (k) {
    case 'changes':
      if (timeline.pending || lab) return
      if (mode === 'changes') return openPanel('')
      paused = true
      reverse = false
      watching = null
      openPanel('changes')
      return
    case 'findSketch':
    case 'sketch':
      return watchSketch(n, k === 'findSketch')
    case 'album':
      openPanel(mode === 'album' ? '' : 'album')
      return
    case 'journal':
      if (timeline.pending) return
      paused=true
      reverse=false
      watching=job=guideHunt=replayEvent=null
      historyView.start(timeline,n,Number(personId))
      openPanel('journal')
      return
    case 'past':
      if (mode !== 'journal') return
      historyView.open(n,personId)
      if(n!=='more') panel.scrollTop=0
      refresh()
      return
    case 'returnHistory':
      if(!replayEvent || timeline.pending) return
      paused=true
      replayEvent=null
      openPanel('journal')
      return
    case 'scene':
      return replay(historyView.event(i))
    case 'watchEvent': {
      const [, , id, camp, type] = a.split(':')
      const scope=camp===''?'world':'camp'
      historyView.start(timeline,scope,+camp)
      const event=historyView.find(i,id,type)
      if (event) {
        historyView.open('event',event.index)
        return replay(event)
      }
      return seek(i-1,id===''?null:+id)
    }
    case 'endIdeas':
      endIdeas()
      controls()
      return
    case 'ideas': {
      if(!w.innovation){
        if(location.protocol==='file:')window.open('./Discoveries.html','_blank','noopener')
        return
      }
      const current=moments(w).filter(e=>e.at>=timeline.start).at(-1)
      if(!current)runIdeas()
      else if(current.at===w.time)showIdea(current)
      else {
        // Keep the latest hour intact while inspecting the last milestone.
        speed=1
        seek(current.at,null,current.at)
      }
      return
    }
    case 'pastIdea':
      if (mode === 'changes') openPanel('')
      seek(i, null, personId ? { at:i, tech:personId } : i)
      return
    case 'newTool':
      return runIdeas(null, 'invent')
    case 'nextIdea':
      runIdeas()
      return
    case 'ideaLesson':
      runIdeas(idea?.tech)
      return
    case 'inspect':
      speed = 1
      seek(i, Number(personId))
      return
    case 'evo':
      evolutionTab = i
      panel.scrollTop = 0
      refresh()
      return
    case 'inventions':
      evolutionTab = 1
      openPanel('evolution')
      return
    case 'score':
      focusScore = n
      panel.scrollTop = 0
      refresh()
      return
    case 'watchEvolution':
      if (lab || timeline.pending) return
      changeSpeed(3*yearHours(w))
      watching = { kind: n, until: w.time + 20 * yearHours(w), initial: w.people.length }
      refresh()
      return
    case 'fork':
      if (mode === 'changes') openPanel('')
      if (lab) {
        note(tr('Return to your own world to experiment.'))
        return
      }
      if (timeline.pending) {
        note(tr('Finish seeking before opening a decision.'))
        return
      }
      paused = true
      reverse = false
      watching = null
      controls()
      experiments.show(timeline)
      return
    case 'lab':
      if (!lab) return openLab()
      lab.running = false
      paused = true
      reverse = false
      openPanel('lab')
      return
    case 'retryLab':
      return openLab()
    case 'leaveLab':
      return leaveLab()
    case 'predict':
      lab.predictions[lab.step] = i
      refresh()
      return
    case 'runLab':
      seek(timeline.latest.time)
      lab.running = true
      changeSpeed(3*yearHours(w))
      openPanel('lab')
      return
    case 'labPerson': {
      const clue = evidence(timeline.latest, lab.step)
      if (!clue) return
      speed = 1
      seek(clue.at, clue.id)
      if (!timeline.pending) {
        tab = 2
        refresh()
      }
      return
    }
    case 'nextLab':
      lab.step++
      panel.scrollTop = 0
      refresh()
      return
    case 'conclude':
      lab.answer = i
      refresh()
      return
    case 'nameHero':
      if (!lab) heroes.name(timeline, w.people[selected])
      return
    case 'star': {
      const p = w.people[selected]
      if (!lab && p && editHero(timeline, p.id, !p.star)) {
        save(0)
        update(true)
        refresh()
        note((p.star ? '★ ' : '☆ ') + p.name)
      }
      return
    }
    case 'fate':
      if (!lab) heroes.spend(timeline, n, Number(personId))
      return
    case 'rename':
      if (timeline.reviewing || timeline.pending) return
      nameInput.value = w.tribes[tribe].name
      nameInput.setCustomValidity('')
      rename.showModal()
      nameInput.select()
      return
    case 'wizard':
      wizard.show(w, false, !!beforeRandom)
      return
    case 'moreMoves':
      movementLimit += 24
      refresh()
      break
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
      if (mode !== 'ecology') {
        openPanel('ecology')
        break
      }
      panel.scrollTop = 0
      refresh()
      break
    case 'watchPulse':
      if (w.magic && w.deposits.some(d => d.available)) {
        release()
        openPanel('')
        changeSpeed(300)
        watching = {kind: 'pulse', until: w.time + 7 * DAY}
        note(tr('Looking for a pulse · up to seven days'))
      }
      break
    case 'watchExpedition':
    case 'watchVisit':
    case 'watchMove':
      if (a==='watchVisit' ? w.links?.visits : a==='watchExpedition' ? w.expeditions : (w.region?.mobile || w.seasonalMoves)) {
        job=null
        openPanel('')
        changeSpeed(3*yearHours(w))
        const kind = a==='watchVisit' ? 'visit' : a==='watchExpedition' ? 'expedition' : 'move'
        watching={kind,initial:kind==='move' ? (w.region ?? w.seasonalMoves).moves : w.time,until:w.time+yearHours(w)}
        note(tr('Finding the next scene · up to one year'))
      }
      break
    case 'watchWild':
      watchWild(n)
      break
    case 'species': {
      const group = w.animals.filter((a) => a.kind === i && !a.dead)
      const best =
        group.find((a) => a.pregnancy) ||
        group.find(
          (a) =>
            a.adult(w.time) && !group.some((b) => a !== b && dist(a, b) < a.profile.scale * 2.35),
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
    case 'mineral':
      inspectMineral(i)
      break
    case 'ecology':
      ecoTab = w.nutrition ? 3 : 0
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
    case 'nearby':
      v.focusArea(w.tribes[i])
      openPanel('')
      break
    case 'vocabulary':
    case 'camp':
      tribe = i
      campTab = k === 'vocabulary' ? 1 : 0
      target = 'camp'
      v.focus(w.tribes[i])
      openPanel('camp')
      break
    case 'toggleDetails':
      details.toggle()
      break
    case 'reopen':
      if (target) openPanel(target, true)
      break
    case 'release':
      release()
      break
    case 'home':
      release()
      v.home()
      openPanel('')
      break
    case 'close':
      openPanel('')
      break
    case 'supply':
    case 'region':
    case 'evolution':
    case 'people':
    case 'book':
    case 'save':
    case 'help':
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
      changeSpeed(playbackFor(i))
      return
    case 'pause':
      if (mode==='journal') openPanel('')
      if (replayEvent?.done) replayEvent=null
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
      if (mode==='journal') openPanel('')
      seek(timeline.latest.time)
      return
    case 'lastDay':
      seek(w.people[i].died-DAY,i)
      return
    case 'continueWild':
      action('home')
      changeSpeed(25)
      return
    case 'yesterday':
      seek(timeline.target - DAY)
      return
    case 'month':
      jumpTo(shiftMonth(w,timeline.target,i))
      return
    case 'tomorrow':
      jumpTo(timeline.target + DAY)
      return
    case 'previous':
      seek(timeline.target - 1)
      return
    case 'before':
      speed = 1
      seek(i - 1, personId === '' ? null : Number(personId))
      return
    case 'step':
      if(timeline.remote){
        paused=true
        reverse=false
        acc=0
        timeline.seek(timeline.target+1,true)
        finishSeek()
        return
      }
      if(mode==='journal') openPanel('')
      replayEvent=null
      if (timeline.pending) {
        seek(timeline.target + 1)
        return
      }
      paused = true
      reverse = false
      v.before(w)
      prepareJob(w, job)
      timeline.advance()
      archive(timeline)
      w = timeline.current
      playJob()
      collectAwards()
      if (stopAtEnd()) return
      if (speed > 1) v.before(w)
      acc = 0
      refresh()
      break
    case 'export': {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([JSON.stringify(timeline.snapshot(true))], { type: 'application/json' }))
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
    case 'restart':
    case 'reset':
    case 'trial':
    case 'control':
    case 'store':
      if (!yes && (k !== 'store' || read(i))) {
        confirm = a
        refresh()
        panel.scrollTop = panel.scrollHeight
        break
      }
      if (k === 'store') {
        if (save(i)) note(tr('Snapshot saved'))
        refresh()
        break
      }
      acc = 0
      speed = 1
      if (k === 'restart') {
        const seed = Number.isFinite(i) ? i : crypto.getRandomValues(new Uint32Array(1))[0]
        timeline = timeline.remote ? await timeline.restartRemote(seed) : timeline.restart(seed)
      } else if (k === 'reset' || k === 'trial' || k === 'control')
        timeline = newWorld(
          Number.isFinite(i) ? i : Math.floor(Math.random() * 999999),
          k,
          k === 'reset' ? null : w.setup,
          !!w.magic,
        )
      else {
        const stored = read(i)
        if (!stored) {
          note(tr('Snapshot unavailable'))
          return
        }
        const branchSeed =
          k === 'branch' ? (stored.seed + Math.floor(1 + Math.random() * 1e8)) >>> 0 : undefined
        timeline = timeline.remote ? await timeline.restoreSlot(i,branchSeed) : restoreSession(stored, branchSeed)
        readClock(stored)
      }
      w = timeline.current
      syncScene()
      jumpPerson = null
      reverse = false
      v.before(w)
      paused = true
      action('home')
      if (k === 'load') resumeHero(read(i))
      save(0)
      note(k === 'branch' ? tr('New branch created') : tr('World loaded'))
      break
  }
  controls()
  update(true)
}
// Floating labels belong to the map. A gesture can start with one
// finger on a name and the other on bare terrain.
for (const layer of [$('#tasks'), $('#markers')]) {
  // The camera dispatches a single tap on release. Suppress the browser's
  // extra compatibility click, which can land on a different moving label.
  layer.addEventListener('touchstart', e => {
    if (!movie.directing && e.target.closest('button[data-a]')) e.preventDefault()
  }, { passive: false })
  layer.addEventListener('pointerdown', e => {
    if (!movie.directing && e.pointerType === 'touch' && e.target.closest('button[data-a]'))
      $('#world').onpointerdown?.(e)
  })
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-a]')
  if (b) action(b.dataset.a)
})
document.addEventListener('change', (e) => {
  if (!e.target.matches('[data-language]')) return
  setLanguage(e.target.value)
  labelHud()
  refreshAudio()
  labelBrand()
  labelRename()
  zoom.relabel()
  wizard.relabel()
  welcome.relabel()
  $('#notice').classList.remove('show')
  controls()
  update(true)
  refresh()
})
addEventListener('keydown', (e) => {
  if (e.target.closest('[data-language]')) return
  if (welcome.open || tree.visible || raceFrame || heroes.open || wizard.open || rename.open || experiments.open || story.reading)
    return
  if (e.altKey || e.ctrlKey || e.metaKey) return
  if (movie.keyboard(e)) return
  if (e.repeat && (e.code === 'KeyH' || e.code === 'KeyJ')) return
  if (e.code === 'Escape' && v.firstPerson) {
    e.preventDefault()
    action('fpv')
    return
  }
  if (e.code === 'Escape' && !$('#timeZoom').hidden) {
    zoom.close()
    return
  }
  if (e.target.closest('#timeZoom') && e.code !== 'KeyT') return
  if (
    e.target === $('#seek') &&
    ['ArrowUp', 'ArrowDown', 'Home', 'PageUp', 'PageDown'].includes(e.code)
  )
    return
  const a = {
    BracketLeft: 'month:-1',
    BracketRight: 'month:1',
    KeyH: e.shiftKey ? 'cleanView' : 'cinema',
    KeyV: target === 'person' || target === 'animal' ? 'fpv' : '',
    KeyJ: 'album',
    KeyT: 'zoomTime',
    KeyG: target === 'person' ? 'tree:person' : target === 'camp' ? 'tree:camp' : 'tree:world',
    KeyE: 'evolution',
    KeyL: 'lab',
    KeyB: 'fork',
    KeyC: 'boxes',
    Space: 'pause',
    Escape: idea || watching?.kind==='ideas' ? 'endIdeas' : 'home',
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
let lastRecent = ''
let lastTime = -1,
  lastMinute = -1
function supplyPanel() {
  const amounts = c => {
    const people = w.people.filter(p=>!p.died && p.tribe===c.id)
    return { c, hungry:people.filter(p=>p.hunger>95).length,
      deficit: Math.round(people.reduce((n,p)=>n+p.hunger*hungerKcal,0)) }
  }
  const camps=w.tribes.filter(c=>c.size).map(amounts).sort((a,b)=>b.hungry-a.hungry || b.deficit-a.deficit)
  const data=resources(w)
  return '<div class="stockDetail">'+
    line(tr('In storage'),w.nutrition?kcal(data.food):data.food)+
    (w.nutrition?line(tr('Food deficit'),kcal(data.deficit))+para(tr('Deficit adds up current hunger, even if food is stored.')):'')+
    line(tr('Severely hungry'),data.hungry)+
    sub(tr('Camps'))+
    camps.map(({c,hungry,deficit})=>
      `<button class="person" data-a="camp:${c.id}" style="--c:${c.color}">${icon('camp'+dominant(c),18)}
      <span>${html(c.name)}<small>${tr('Food')} · ${c.diet?kcal(totalKcal(c.diet.stock)):Math.floor(c.food)} · ${tr('Water')} ${Math.floor(c.water)}</small></span>
      <em>${w.nutrition?'−'+kcal(deficit):''}<small class="loss">${hungry?'⚠ '+hungry:''}</small></em>${icon('next',14)}</button>`).join('')+
    (data.hungry?sub(tr('Severely hungry'))+w.people.filter(p=>!p.died&&p.hunger>95).map(p=>personRow(p,w.tribes[p.tribe].name)).join(''):'')+'</div>'
}
function updateStocks() {
  const data = resources(w)
  const bar=$('#stocks')
  // Keep the same buttons under the pointer during accelerated playback.
  function metric(key,symbol,label,value,tone) {
    let node=bar.querySelector('[data-a="stock:'+key+'"]')
    if(!node) {
      node=document.createElement('button')
      node.dataset.a='stock:'+key
      node.innerHTML=carving(key,17)+'<b></b><span class="unit"></span>'
      bar.append(node)
    }
    const short=value>=1e6 ? +(value/1e6).toFixed(1)+'M' : value>=10000 ? +(value/1e3).toFixed(1)+'k' : value
    const title=tr(label)+' · '+value.toLocaleString()
    node.className='metric '+tone
    node.title=title
    node.setAttribute('aria-label',title)
    const unit=node.querySelector('.unit')
    unit.hidden=!w.nutrition || !['fire','food'].includes(symbol)
    if(!unit.hidden)unit.textContent=tr('kcal')
    node.querySelector('b').textContent=(symbol==='fire' && w.nutrition && value>0 ? '−':'')+short
  }
  metric('living','people','People',data.living,'population')
  metric('camps','camp0','Camps',data.camps,'sites')
  metric('animals','paw','Wildlife',data.animals,'animals')
  metric('stores','food',w.nutrition?'Stored food (kcal)':'Food',data.food,'stores')
  metric('debt','fire',w.nutrition?'Total food deficit (kcal)':'Severely hungry',data.deficit??data.hungry,'debt'+(data.hungry?' critical':''))
}
function update(force = false) {
  const n = w.time + (reverse ? 0 : Math.min(acc, 0.9999))
  const precise = speed < 0.25
  const stamp = Math.floor(n * (precise ? 3600 : 60))
  if (force || stamp !== lastMinute) {
    lastMinute = stamp
    const calendar = $('#calendar')
    const symbol = speed >= stillSky || fastForward ? 'clock' : w.weather ? 'rain' :
      w.time % 24 < 6 || w.time % 24 >= 21 ? 'moon' : 'sun'
    if (symbol !== calendar.dataset.symbol) {
      calendar.dataset.symbol = symbol
      calendar.innerHTML = carving(symbol,24)+'<b></b><span></span><em></em>'
    }
    const fields = [hour(n)+(precise ? ':'+two(stamp%60) : ''), date(w.time), tr(zoneFor(w).seasons[season(w)])]
    fields.forEach((text,i) => {
      const field = calendar.children[i+1]
      if (field.textContent !== text) field.textContent = text
    })
  }
  if (!force && lastTime === w.time) {
    if (strikeDue===w.time && acc>=0.31) track()
    return
  }
  lastTime = w.time
  markChanges($('#progressButton'), timeline, mode === 'changes')
  track()
  caption()
  updateTimeline()
  updateStocks()
  const recent = $('#recent')
  if (force || !recent.matches(':hover, :focus-within')) {
    const rows = events(w.events.slice(0,3))
    if (lastRecent !== rows) {
      recent.innerHTML = lastRecent = rows
      if (recent.firstChild && !reduceMotion.matches && speed < stillSky && !fastForward && !reverse)
        recent.firstChild.animate([{opacity:0,transform:'translateX(-10px)'},{opacity:1,transform:'none'}],240)
    }
  }
  const active = w.tribes.filter((c) => c.size)
  const markers = $('#markers'),
    key = JSON.stringify(active.map(c => [c.id, c.name, c.color, dominant(c), originName(c)]))
  if (markers.dataset.key !== key) {
    markers.dataset.key = key
    markers.innerHTML = active
      .map(
        (c) =>
          `<button hidden class="marker" id="camp${c.id}" style="--c:${c.color}" data-a="camp:${c.id}" title="${html(c.name)} · ${originName(c)}"><strong>${icon('camp' + dominant(c), 21)}</strong><span>${html(c.name)}</span><b></b></button>`,
      )
      .join('')
  }
  const net=campDeltas(w,timeline.start)
  for (const c of active) {
    const marker=$('#camp'+c.id)
    marker.querySelector('b').textContent=c.size
    const n=net[c.id]
    let badge=marker.querySelector('.netChange')
    if(!n) badge?.remove()
    else {
      if(!badge) badge=marker.appendChild(document.createElement('em'))
      badge.className='netChange '+(n>0?'gain':'loss')
      badge.textContent=(n>0?'+':'')+n
      badge.title=tr('Change over the past month')
    }
  }
  if (mode && mode !== 'save' && mode !== 'help' && !force && !panel.matches(':active')) refresh()
}
function markers() {
  $('#compass').style.transform = 'rotate(' + v.angle + 'rad)'
  const layer = $('#markers')
  const hidden = v.metresAway < 80 || v.firstPerson
  const ruler = $('#mapRuler')
  const scale = !mode && !movie.active && !v.firstPerson && v.ruler()
  if (ruler.hidden !== !scale) ruler.hidden = !scale
  if (scale) {
    const label = '≈ ' + (scale.km >= 1 ? tr('{0} km', scale.km) : tr('{0} m', +(scale.km * 1000).toPrecision(2)))
    if (ruler.textContent !== label) ruler.textContent = label
    ruler.style.width = scale.pixels + 'px'
  }
  if (layer.hidden !== hidden) layer.hidden = hidden
  if (hidden) return
  const bar = $('#worldBar').getBoundingClientRect()
  const watch = $('#watchNow').getBoundingClientRect()
  const dock = $('#playback').getBoundingClientRect()
  const placed = []
  for (const c of w.tribes) {
    if (!c.size) continue
    const el = $('#camp' + c.id)
    if (!el) continue
    const [x, y, visible] = v.projectSite(c)
    el.hidden =
      x < 0 || x > innerWidth || !visible || y < 115 || y > innerHeight - 35
    if (el.hidden) continue
    const half = el.offsetWidth / 2 + 4,
      h = el.offsetHeight + 5
    const left = clamp(x, half, innerWidth - half)
    const stem = innerWidth < 700 ? 14 : 23
    let bottom = y - 8 - stem
    for (const box of placed) {
      if (Math.abs(box.left - left) < half + box.half && Math.abs(box.bottom - bottom) < h)
        bottom = box.bottom - h
    }
    const blocked = (box) =>
      box.width && bottom - h < box.bottom + 4 && left + half > box.left && left - half < box.right
    // In a short embedded view, a label stacked above its neighbours can
    // hit the clock. Try the other side of the pin before dropping it.
    const below = bottom < h + 64 || blocked(bar) || blocked(watch)
    if (below) {
      bottom = y - 8 + stem + h
      for (let i = placed.length - 1; i >= 0; i--) {
        const box = placed[i]
        if (Math.abs(box.left - left) < half + box.half && Math.abs(box.bottom - bottom) < h)
          bottom = box.bottom + h
      }
      if (bottom > dock.top - 6 || blocked(bar) || blocked(watch)) {
        el.hidden = true
        continue
      }
    }
    placed.push({ left, half, bottom })
    placed.sort((a, b) => b.bottom - a.bottom)
    el.classList.toggle('below', below)
    el.style.setProperty('--stem', (below ? bottom - h - y + 8 : y - 8 - bottom) + 'px')
    el.style.left = left + 'px'
    el.style.top = y - 8 + 'px'
  }
}
// At neighbourhood scale residents are only a few pixels high. Keep a
// separate click target without changing the model or its footprint.
const residentDots = []
function neighbourhood() {
  let n = 0
  if (v.metresAway >= 90 && v.metresAway <= 8000 && !v.inFlight && !v.firstPerson &&
      !movie.active && !$('#showTasks').checked) {
    const placed = []
    for (const p of w.people) {
      if (p.died) continue
      const [x,y,visible] = v.locate(p, clamp(acc), 1)
      if (!visible || x < 20 || x > innerWidth - 20 || y < 100 || y > innerHeight - 120 ||
          (mode && innerWidth > 760 && x > innerWidth - 410) ||
          placed.some(q => Math.abs(x-q.x) < 20 && Math.abs(y-q.y) < 20)) continue
      if (!residentDots[n]) {
        const node = document.createElement('button')
        node.className = 'residentDot'
        $('#tasks').appendChild(node)
        residentDots.push(node)
      }
      const node = residentDots[n++]
      node.hidden = false
      node.dataset.a = 'person:' + p.id
      node.title = p.name + ' · ' + (travelLabel(p) || tr(actions[p.action] || p.action))
      node.setAttribute('aria-label', node.title)
      node.style.setProperty('--dot', color(p.tribe))
      node.style.left = x + 'px'
      node.style.top = y + 'px'
      placed.push({ x, y })
    }
  }
  for (; n < residentDots.length; n++) residentDots[n].hidden = true
}
const taskNodes = []
const preyTag = document.createElement('button')
preyTag.hidden = true
preyTag.id = 'preyTag'
$('#tasks').append(preyTag)
function tasks() {
  preyTag.hidden = true
  if (target === 'animal' && kind === 7 && w.foodWeb && !mode) {
    const wolf = w.animals.find((a) => a.uid === animalId && !a.dead)
    const prey = wolf && (chased(w, wolf) || escapingPrey(wolf))
    if (prey) {
      const [x, y, visible] = v.locate(prey, clamp(acc), 1.65 * prey.profile.scale)
      const inFrame=visible && y>=105 && y<innerHeight-125 && x>=0 && x<=innerWidth
      preyTag.hidden = false
      preyTag.dataset.a = 'animal:' + prey.uid
      preyTag.textContent = tr(localSpecies(w,prey.kind).name) +
        (inFrame ? '' : ' · '+displayDistance(w,v.separation(wolf,prey,clamp(acc))))
      preyTag.style.left = (inFrame ? clamp(x,65,innerWidth-65) : innerWidth/2)+'px'
      preyTag.style.top = (inFrame ? y : 114)+'px'
    }
  }
  const show = $('#showTasks').checked && !v.inFlight
  const spots = show && !$('#markers').hidden
    ? Array.from(document.querySelectorAll('.marker:not([hidden])'), (el) => {
        const box = el.getBoundingClientRect()
        return { x: box.x + box.width / 2, y: box.bottom }
      })
    : []
  let count = 0
  if (show) {
    for (const p of w.people) {
      if (
        p.died ||
        ![
          'wood',
          'butcher',
          'hunt',
          'home',
          'fish',
          'fetch',
          'forage',
          'care',
          'fire',
          'flee',
          'raid',
          'request',
          'attack',
          'invent',
          'settle',
        ].includes(p.action)
      )
        continue
      const [x, y, visible] = v.locate(p, clamp(acc))
      if (
        !visible ||
        x < 51 ||
        x > innerWidth - 51 ||
        y < 105 ||
        y > innerHeight - 115 ||
        spots.some((s) => Math.abs(s.x - x) < 112 && Math.abs(s.y - y) < 33)
      )
        continue
      if (mode && innerWidth > 760 && x > innerWidth - 425) continue
      let node = taskNodes[count]
      if (!node) {
        node = document.createElement('button')
        $('#tasks').appendChild(node)
        taskNodes.push(node)
      }
      node.hidden = false
      node.dataset.a = 'person:' + p.id
      node.title = p.name + ' · ' + (travelLabel(p) || tr(actions[p.action]))
      node.style.left = x + 'px'
      node.style.top = y + 'px'
      node.style.borderColor = color(p.tribe)
      node.textContent = p.fieldTrip || p.retrieve ? tr(p.reason) : {
        wood: tr('Firewood'),
        hunt: tr('Hunting'),
        home: tr('Carrying') + ' ' + tr(p.cargo || 'stores'),
        butcher: tr('Butchery'),
        forage: tr('Foraging'),
        fetch: tr('Water'),
        fish: travelLabel(p) || tr('Fishing'),
        care: tr('Care'),
        fire: tr('Fire'),
        invent: tr(actions.invent),
        settle: tr('Moving'),
        flee: tr('Fleeing'),
        attack: tr('Fighting'),
        raid: tr('Raiding'),
        request: tr('Requesting food'),
      }[p.action]
      spots.push({ x, y })
      if (++count >= 22) break
    }
  }
  for (let i = count; i < taskNodes.length; i++) taskNodes[i].hidden = true
}
let last = performance.now(),
  lastHUD = 0
document.addEventListener('visibilitychange', () => {
  last = performance.now()
})
function drawWorld(dt) {
  if (movie.directing) {
    movie.frame(w,dt,paused,null,acc)
    v.draw(w,clamp(acc),dt,clock,null,0,0,true,undefined,false,!paused)
    return
  }
  v.draw(
    w,
    clamp(acc),
    dt,
    clock,
    target === 'person' ? selected : null,
    ...details.offset(),
    speed <= 1 && !reverse && !fastForward,
    target === 'animal' && kind === 7 ? escapingPrey(w.animals.find(a => a.uid === animalId)) : undefined,
    (!movie.directing && speed >= stillSky) || !!fastForward,
    !paused && !reverse && !fastForward && (movie.directing || speed < playbackFor(25)) && !welcome.open,
  )
  const cast=target==='person' && v.catchProgress(w.people[selected])
  if (cast || (target==='person' && w.people[selected]?.action==='fish')) {
    story.fishing(w.people[selected],cast)
  }else if(target==='person' && w.people[selected]?.work?.throwRange){
    const p=w.people[selected]
    story.thrown(p,v.huntOutcome(p))
  }else if(target==='person' && w.people[selected]?.action==='explore'){
    const p=w.people[selected]
    story.survey(p,speed<stillSky && !fastForward ? v.surveyProgress(p) : null)
  }
  if (fieldOfView && v.firstPerson) {
    const value = Math.round(v.fieldOfView) + '°'
    if (fieldOfView.textContent !== value) fieldOfView.textContent = value
  }
}
let welcomeFrame = 0
addEventListener('resize', () => { welcomeFrame = 0 })
function frame(now) {
  if (
    document.hidden ||
    tree.visible ||
    heroes.open ||
    wizard.open ||
    rename.open ||
    experiments.open ||
    story.reading
  ) {
    pauseSound()
    last = now
    requestAnimationFrame(frame)
    return
  }
  const dt = clamp((now - last) / 1000, 0, speed < 0.25 && !movie.directing ? 2 : 0.18)
  if (raceFrame) {
    last = now
    raceFrame(dt)
    requestAnimationFrame(frame)
    return
  }
  if (welcome.open) {
    // Let the first frame and camera settle behind the paused dialog.
    // No model ticks, searches, job changes or earned sketches here.
    last = now
    if (welcomeFrame < 1 || v.inFlight) {
      drawWorld(dt)
      welcomeFrame += dt
    }
    requestAnimationFrame(frame)
    return
  }
  welcomeFrame = 0
  zoom.update(now, dt)
  last = now
  if (timeline.pending) {
    pauseSound()
    finishSeek()
    // Leave the last complete frame visible during long jumps. Yield for
    // input and progress updates instead of redrawing the same 3D scene.
    if (timeline.pending) {
      setTimeout(() => frame(performance.now()), timeline.remote?16:0)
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
    const pace = movie.directing ? movie.rate : speed
    clock += dt * clamp(Math.sqrt(pace), 1, 3)
    acc = fastForward ? fastForward.to-w.time : acc+(dt * pace)/3
    const start = performance.now()
    // Cut the idle remainder only in the scripted guide. A free observer
    // can keep the clock at 1× and inspect the scene for the entire hour.
    if(guideHunt?.cut && !movie.directing && !fastForward && target==='animal' &&
        animalId===guideHunt.wolf.uid && acc>=guideHunt.cut)acc=Math.max(1,acc)
    const fast = !!fastForward || pace > 1000
    while (acc >= 1) {
      const stride=fast && !watching && !job && !replayEvent && !movie.directing ?
        Math.min(24,Math.floor(acc)):1
      if(timeline.remote && !timeline.ready(stride)){
        acc=Math.min(24,acc)
        break
      }
      if (!fast) v.before(w)
      const previousAttacks = w.relations?.external || 0
      // The director tracks handoffs separately without replacing the user's
      // selected person, or pausing a film for the introductory quiz.
      if (movie.directing) job = guidedHunt = guideHunt = null
      prepareJob(w, job)
      const protect = !timeline.reviewing && timeline.origin.heroes
      const safe = protect ? w.people.filter((p) => p.star && !p.died && !danger(w, p)) : []
      const fromHour=w.time
      const reached = timeline.advance()
      if (!reached) archive(timeline)
      w = timeline.current
      playJob()
      if (!movie.directing && !fastForward && w.people[selected]?.star && speed===0.5 && !job) speed=1
      acc=Math.max(0,acc-(w.time-fromHour))
      collectAwards()
      if (job?.stage === 'done' && job === guidedHunt && speed <= 1 && !fastForward) {
        paused = true
        acc = 0
        v.before(w)
        controls()
        update(true)
        break
      }
      if (replayEvent && w.time >= replayEvent.event.at) {
        replayEvent.done=true
        paused=true
        acc=0
        v.before(w)
        update(true)
        controls()
        break
      }
      if (stopAtEnd()) break
      if (protect) {
        const p = w.people.find((p) => p.star && p.died === w.time) ?? safe.find((p) => danger(w, p))
        if (p) {
          paused = true
          speed = 1
          acc = 0
          watching = null
          v.before(w)
          const warning = '★ ' + p.name + ' · ' + tr(p.died ? 'Died' : 'Needs help')
          if (movie.pinned) movie.announce(warning)
          else {
            select(p.id)
            openPanel('person', true)
            update(true)
            note(warning)
          }
          save(0)
          break
        }
      }
      if (guideHunt) {
        const { wolf, pack, until } = guideHunt
        const result = w.foodWeb?.outcomes?.[pack]
        if (target !== 'animal' || wolf.uid !== animalId || w.time > until ||
            !w.animals.includes(wolf)) {
          guideHunt = null
        } else {
          if (result?.at === w.time) {
            guideHunt=null
            paused = true
            acc = 0
            v.before(w)
            controls()
            update(true)
            break
          }
        }
      }
      if (stopAtClue() || watchActivity()) break
      const pursuit = pauseOnPredator && w.events.find((e) => e.at === w.time && e.type === 'pursuit')
      if (pursuit) {
        paused = true
        acc = 0
        v.before(w)
        if (movie.pinned) movie.announce(recordText(pursuit.text, pursuit.type))
        else {
          select(pursuit.id)
          note(recordText(pursuit.text, pursuit.type))
        }
        break
      }
      if (pauseOnAttack && w.relations?.external > previousAttacks) {
        paused = true
        acc = 0
        v.before(w)
        const attack = w.relations.history.find((e) => e.type === 'external')
        if (movie.pinned) movie.announce(recordText(attack.text, attack.type))
        else {
          select(attack.id)
          note(recordText(attack.text, attack.type))
        }
        break
      }
      if (fastForward?.sketch) {
        const actor = subject(w,fastForward.sketch)
        if (actor) {
          startSketch(fastForward.sketch,actor)
          break
        }
      }
      if (fastForward && w.time >= fastForward.to) {
        const missed = fastForward.sketch
        fastForward=null
        paused=true
        acc=0
        v.before(w)
        if (missed) {
          openPanel('album')
          note(sceneTitle(missed)+' · '+tr('Scene not seen in this period'))
        } else controls()
        update(true)
        break
      }
      if (reached) {
        paused = true
        acc = 0
        v.before(w)
        controls()
        update(true)
        refresh()
        note(tr('Latest hour reached'))
        break
      }
      if (performance.now() - start > (fast ? 60 : 14)) {
        acc = Math.min(0.99, acc)
        break
      }
    }
    if (paused && fastForward) {
      fastForward = null
      controls()
    }
    if (fast) v.before(w)
  }
  drawWorld(dt)
  if (movie.directing) {
    requestAnimationFrame(frame)
    return
  }
  chart(now,w,!!mode || movie.active || !!lab || !!watching)
  const observing = !paused && !mode && !watching && !idea && !lab && !reverse && !timeline.pending &&
    !fastForward && speed <= 1 && !v.inFlight && v.metresAway < 80 && !movie.active
  journal.observe(timeline, observing && (target === 'person' ? w.people[selected] :
    target === 'animal' && kind === 7 ? w.animals.find(a => a.uid === animalId) : null), dt)
  tasks()
  neighbourhood()
  ideas.position(w,v)
  if (
    now - lastHUD > 140 ||
    $('#markers').childElementCount !== w.tribes.filter((c) => c.size).length
  ) {
    update()
    lastHUD = now
  }
  markers()
  requestAnimationFrame(frame)
}
const previous = studyLaunch || liveWatch || fieldReplay ? null : read(0)
const encounter = fieldReplay && scoutReplay(studySeed, studyParams.get('withhold')==='1')
// The guest guide and the offline chase use the normal model and pause
// on the observed outcome. Saved sessions keep their own playback state.
const guide = !previous && (location.pathname === '/view/demo' || chaseLaunch) ? launch : null
function escapingPrey(wolf) {
  const prey = wolfEncounter(w,wolf)
  if (prey?.flee > w.time) return prey
}
if (guide === 'chase' || guide === 'tree') {
  timeline = guide === 'chase'
    ? newWorld(145, 'annual')
    : newWorld(6648, 'generations', defaultSetup())
  if (guide === 'chase') while (timeline.latest.time < 9) timeline.advance()
  w = timeline.current
  paused = true
  syncScene()
  v.before(w)
}
if ((wildlifeLaunch || calorieLaunch || annualLaunch || fieldLaunch) && !previous) {
  timeline = newWorld(731, annualLaunch ? 'annual' : fieldLaunch ? 'calibrated' : calorieLaunch ? 'calories' : 'wildlife')
  while (timeline.latest.time < (annualLaunch ? 86 : fieldLaunch ? 158 : calorieLaunch ? 201 : 56)) timeline.advance()
  w = timeline.current
  syncScene()
  v.before(w)
}
if (studyLaunch) {
  const riverCare=Object.hasOwn(riverVariants,studyArm)
  const arm=riverCare?riverVariants[studyArm]:Object.hasOwn(hourlyVariants,studyArm)?hourlyVariants[studyArm]:studyArm
  timeline=Timeline.fresh(rangeStudy ? rangeTrial(studySeed,studyArm) : annualIsland(studySeed,arm,{riverCare,deepRest:riverCare||resilienceVariants.includes(studyArm)}))
  w=timeline.current
  syncScene()
  v.before(w)
}
if(seasonLaunch && !previous){
  timeline=newWorld(731,'regional')
  w=timeline.current
  syncScene()
  v.before(w)
}
if(research && !previous){
  timeline=newWorld(1131,'combined',defaultSetup())
  while(timeline.latest.time<128)timeline.advance()
  w=timeline.current
  paused=true
  syncScene()
  v.before(w)
}
if(encounter){
  timeline=encounter.timeline
  w=timeline.current
  paused=true
  syncScene()
  v.before(w)
}
if (previous) {
  timeline = restoreSession(previous)
  readClock(previous)
  w = timeline.current
  syncScene()
  paused = true
  v.before(w)
  resumeHero(previous)
}
controls()
update(true)
// The authenticated viewer may pin one server event in its isolated copy.
const pinned = previous?.playback?.event
if(encounter){
  seek(encounter.at,{id:encounter.id,memory:true})
} else if (launch === 'gemini' && previous?.playback?.decision) {
  const d=previous.playback.decision
  if (w.living?.record[d.at]?.['p'+d.id]) seek(d.at,{id:d.id,memory:true})
} else if (pinned && w.time >= pinned.at && pinned.at >= timeline.start) {
  historyView.start(timeline, 'world', 0)
  const entry = historyView.find(pinned.at, pinned.id ?? '', pinned.type, pinned.text)
  if (entry) {
    historyView.open('event', entry.index)
    replay(entry)
  }
} else if (guide === 'lab') openLab()
else if (guide === 'tree') {
  const child = w.people[6]
  followActor(child)
  tree.open(w, 'person', child.id, child.tribe, date(w.time))
} else if (guide === 'cord') runIdeas('cord', 'use')
else if (guide === 'chase') {
  watchWild('wolf')
} else if(studyLaunch){
  if(rangeStudy)watchPerson()
  else watchWild('wolf')
  note(tr('Annual study')+' · '+studySeed+' · '+(studyArm==='control'?tr('A · Control'):experiment(w)))
} else if(seasonLaunch){
  if(!previous){watchPerson();changeSpeed(.5)}
} else if (annualLaunch || calorieLaunch || fieldLaunch) {
  if (!previous) watchWild('wolf')
} else if (wildlifeLaunch) {
  if (!previous) watchWild('deer')
} else if (ideaLaunch) {
  const present=moments(w).find(e=>e.at===w.time)
  if(present)showIdea(present)
  else if(!previous)runIdeas()
} else if (research && !timeline.origin.gameId) {
  experiments.show(timeline,w.origin===1131 && w.time===128)
} else if (launch === 'race') enterRace()
else if (launch === 'watch') {
  if(mammothLesson && liveWatch){
    while(!timeline.remote && timeline.latest.time<mammothScene.at)timeline.advance()
    w=timeline.current
    syncScene()
    v.before(w)
    const hunter=w.people.find(p=>p.work?.throwRange && p.driveHunt && p.work.at===w.time)
    if(hunter){followActor(hunter);openPanel('')}
    else watchPerson()
  } else watchPerson()
  changeSpeed(w.riverside ? realTime : 0.5)
  const intervention=studyParams.get('experiment')
  if(Object.hasOwn(interventions,intervention) && timeline.remote){
    paused=true
    drawWorld(0)
    experiments.show(timeline,false,intervention)
    controls()
  }else if (new URLSearchParams(location.search).get('cinema')==='1') cinema(true)
  else if (!previous) welcomeWorld()
} else if (!previous) {
  wizard.show(w, true)
  if (launch === 'fate') wizard.startFate()
}
requestAnimationFrame(frame)
setInterval(() => {
  if (!raceFrame && !paused && !wizard.open && !welcome.open) save(0)
}, 30000)
addEventListener('pagehide', () => {
  if (raceFrame && launch === 'race') return
  if (!welcome.open && (!wizard.open || previous || w.time > 8)) save(0)
})
