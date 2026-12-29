import { bindStories, shelf } from './inventions.js'
import { expeditions, guide, bindGuide } from './guide.js'
import { choose, languages, language, localize, tr } from './language.js'
const { mode, other } = document.documentElement.dataset
const dev = mode === 'dev'
const root = document.querySelector('#app')
const esc = (v) =>
  String(v).replace(
    /[&<>"']/g,
    (s) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[s],
  )
const action = (href, label, style = 'btn') => `<a href="${href}" class="${style}">${label}</a>`
const worlds = { solo: 'Solo study', balance: 'Balance bot', frontier: 'Frontier bot' }
const diets = {
  control: 'Original calorie model',
  local: 'Nursing and camp visits',
  open: 'Camp visits and outside arrivals',
  family: 'Camp visits and shared travel food',
  packed: 'Camp visits and packed child meals',
  protected: 'Child meals and foster care',
  shared: 'Shared childcare',
  generations: 'Three generations',
  nuclear: 'Parents and children',
}
const maps = { rivers: 'Three rivers', ridge: 'High range', inlets: 'Deep inlets' }
const climates = { temperate: 'Temperate', tropics: 'Tropical', subarctic: 'Subarctic' }
const abundance = { normal: 'Balanced', scarce: 'Sparse', rich: 'Abundant' }
const species = ['Homo sapiens', 'Neanderthals', 'Denisovans']
const logo = `<a class="brand" href="#home" aria-label="EvoSim home"><svg width="37" height="37" viewBox="0 0 42 42" fill="none" stroke="currentColor" stroke-width="2.3"><circle cx="21" cy="21" r="19"/><path d="M4 28 16 11 28 29M17 29 28 15 38 29M9 33H32"/><circle cx="25" cy="9" r="2" fill="currentColor" stroke="none"/></svg>EvoSim${dev ? '<i>.dev</i>' : ''}</a>`
let user,
  gemini,
  journal,
  release,
  timer,
  epoch = 0
async function api(path, body) {
  const res = await fetch(
    '/api/' + path,
    body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : {},
  )
  const result = await res.json()
  if (!res.ok) {
    if (res.status === 401 && user && !body) {
      user = null
      location.hash = 'login'
    }
    throw Error(result.error || 'Please try again.')
  }
  return result
}
function localizeSite() {
  document.title = 'EvoSim · ' + tr(dev ? 'Research notebook' : 'Early human life and evolution in 3D')
  localize(root)
}
function frame(content) {
  const cross = action(other, dev ? 'Open EvoSim ↗' : 'Research ↗', 'link')
  root.innerHTML = `<header>${logo}<nav>${dev ? action('#blog/1','Blog','link') + action('#methods', 'Methods', 'link') + action('#data', 'Data', 'link') : action('#guide', 'Field guide', 'link')}${action('#sources', 'Sources', 'link')}${cross}<select id="language" aria-label="Language">${options(languages, language)}</select></nav>
 <div class="account">${user ? action('#account', esc(user), 'link handle') + action('#worlds', 'My worlds', 'btn small') : action('#login', 'Log in', 'link') + action('#register', 'Join free', 'btn small')}</div></header>
 <main>${content}</main><footer><span>EvoSim · Experimental model</span>${action('#sources', 'Sources', 'link')}${action('#privacy', 'Privacy', 'link')}${cross}</footer>`
  const toolbar = root.querySelector('.play .flex')
  if (toolbar) {
    toolbar.append(root.querySelector('#language'))
    if (!document.fullscreenEnabled) toolbar.querySelector('[data-action=expand]').hidden = true
  }
  localizeSite()
}
function landing() {
  const rain = '<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 15a4 4 0 0 1-.2-8A6 6 0 0 1 16 6a4.5 4.5 0 1 1 3 9M9 14l-2 4m7-4-3 7m7-4-1.5 3"/></svg>'
  return `<section class="intro"><div class="lead">
 <div class="kicker"><i></i> Late Pleistocene · about 75,000 years ago</div>
 <h1>Simulating life<br><em>and evolution</em></h1>
 <div class="subject">Anthropology and ethnography in 3D</div>
 <p>On a fictional island, 72 hunter-gatherers live in six camps. Homo sapiens and Neanderthals decide for themselves when to hunt, share food or move.</p>
 <p class="role">You control the camera and time. Follow a hunt or trace a trait across generations.</p>
 <div class="launch">
   <div><a class="btn" href="#watch" aria-describedby="watch-hint">Watch now &nbsp; →</a><small id="watch-hint">A fresh world every time</small></div>
   <div><a class="btn nature" href="#nature" aria-describedby="nature-hint">${rain}Play as Nature</a><small id="nature-hint">Optional game · control the weather</small></div>
 </div></div>
 <figure><img src="/island.svg" alt="Two travelers look across a valley toward a riverside camp at sunset"><figcaption>01 &nbsp; / &nbsp; Three rivers</figcaption></figure></section>
 <section class="about-model">
 <div><h2>What helps a camp survive?</h2>
 <p>Explore how food, family ties and shared skills shape survival over generations. Each run stays in the Stone Age. Watch now uses 365-day years and includes fictional minerals.</p>
 ${action('#sources', 'Explore the research →', 'link')}</div>
 <div><div class="kicker">Try a different starting point</div>
 <div class="scenarios">${action('#inventions','Invention stories','link')}${gemini ? action('#gemini','Gemini decision replay','link') : ''}${action('#hunt','Guided hunt','link')}${action('#mammoths','Mammoth hunt','link')}${action('#seasons', 'Seasonal camps', 'link')}${action('#annual', 'Food and wolf packs', 'link')}${action('#ideas', 'First words and inventions', 'link')}${action('#play', 'Set up a world', 'link')}</div></div>
 </section>
 <section class="tiles">
 <a href="#guide"><img src="/docs/hunting.jpg" alt="A hunting party"><b>01 &nbsp; Observe</b><h3>Field guide</h3><p>Follow a wolf pack, trace a family or see how a greeting spreads.</p></a>
 <div><a href="${user ? '#match' : '#register-match'}"><img src="/docs/camp.jpg" alt="A settlement"><b>02 &nbsp; Compete</b><h3>Face a bot</h3><p>Same weather, same population budget. Choose your starting groups.</p></a>
 ${action('#race', 'Race to dusk · vs bot', 'link quick-race')}</div>
 <a href="#fate"><img src="/docs/earned.jpg" alt=""><b>03 &nbsp; Guest trial</b><h3>Fate · 10 crystals</h3><p>Choose who to protect. Leaving or reloading resets your progress and crystals.</p></a>
 </section>`
}
function chart(rows, labels = ['People', 'Rival'], ticks) {
  const peak=Math.max(...rows.flat())
  const max = Math.max(1,peak)
  const ratio=j=>ticks?ticks[j]/Math.max(1,ticks.at(-1)):j/Math.max(1,rows.length-1)
  const colors = ['#d15a36', '#26756e']
  const line = (i) =>
    rows
      .map((r, j) => 12 + ratio(j) * 576 + ',' + (164 - (148 * r[i]) / max))
      .join(' ')
  return `<div class="chart"><div>${labels
    .slice(0, rows[0].length)
    .map((s, i) => '<b>' + s + ' · ' + rows.at(-1)[i] + '</b>')
    .join('')}</div>
 <svg viewBox="0 0 600 180" role="img" aria-label="Trend from start to latest observation. Maximum ${max}.">
 <path d="M12 16H588 M12 90H588 M12 164H588" fill="none" stroke="#adb9a7" stroke-dasharray="4 5"/>
 ${rows[0].map((_, i) => `<polyline points="${line(i)}" stroke="${colors[i]}" stroke-width="4" fill="none" stroke-linejoin="round" ${i ? 'stroke-dasharray="8 5"' : ''}/>`).join('')}</svg>
 <small>Start <span>Peak ${peak} · ${rows.length} samples</span> ${ticks?time(ticks.at(-1)):"Latest"}</small></div>`
}
async function research() {
  const {latestStudy,latestReports} = await import('./blog.js')
  const reports = await (await fetch('/docs/paired.json')).json()
  return `<section class="research"><div><div class="kicker">EvoSim / Methods &amp; data</div><h1>Test the <em>model.</em></h1><p>EvoSim simulates the life and evolution of Late Pleistocene hunter-gatherers. Explore the evidence behind the model and compare how different starting conditions affect survival.</p>
 <div class="actions">${gemini ? action('#gemini','Gemini decision replay','link') : ''}${action('#data', 'Explore datasets →')}${action('#methods', 'How it works', 'btn ghost')}${action('/docs/communities.html', 'Compare historical counts', 'link setup')}${action('/docs/living-knowledge.html', 'A century of inventions', 'link setup')}</div></div>
 ${latestStudy()}</section>
 ${latestReports()}
 <section class="study-resources"><aside><div class="kicker">Archive 01 / 50 model years</div><h3>Population at year 50</h3>
 ${reports.reports.map((r) => `<div class="bar"><span>Seed ${r.seed}</span><div><meter value="${r.control.population}" max="250"></meter> ${r.control.population}<br><meter value="${r.field.population}" max="250"></meter> ${r.field.population}</div></div>`).join('')}
 <div class="key"><b>Control</b> <b>Field trial</b></div></aside>
 <section class="notes"><h2>Read the field notes</h2>${resources()}</section></section>`
}
function resources() {
  return [
    'Inheritance and growth',
    'Resources and predators',
    'Island populations',
    'Terrain and Earth data',
    'Literature review',
    'Calibration',
  ]
    .map(
      (name, i) =>
        `<a href="/docs/${['inheritance', 'ecology', 'islands', 'earth', 'literature', 'calibration'][i]}.md">0${i + 1} &nbsp; ${name} <span>Markdown · EN ↗</span></a>`,
    )
    .join('')
}
function sources(rows) {
  const topics = [...new Set(rows.flatMap(r => r.topics))]
  return `<article class="library"><div class="kicker">EvoSim / <span>Methods</span></div>
    <h1>Sources</h1>
    <p>Explore the studies, datasets and reference materials behind the simulation. Each link lists where we used it.</p>
    <div class="filters"><label>Title, author or DOI<input type="search" id="query" autocomplete="off"></label>
    <label>Topic<select id="topic"><option value="">All topics</option>${topics.map(t =>
      '<option value="' + esc(t) + '">' + esc(t) + '</option>').join('')}</select></label></div>
    <div class="flex"><output id="found" aria-live="polite"></output><a download href="/docs/sources.json">JSON ↓</a></div>
    <ol id="citations"></ol></article>`
}

function bindSources(rows) {
  const query = root.querySelector('#query')
  const topic = root.querySelector('#topic')
  function filter() {
    const words = query.value.toLowerCase().trim().split(/\s+/)
    const matches = rows.filter(r => (!topic.value || r.topics.includes(topic.value)) &&
      words.every(word => [r.title, r.url, r.author, r.year, r.doi, ...r.usedIn, ...r.topics]
        .join(' ').toLowerCase().includes(word)))
    root.querySelector('#found').textContent = tr('Links') + ' · ' + matches.length + ' / ' + rows.length
    root.querySelector('#citations').innerHTML = matches.map(r => {
      const host = new URL(r.url).hostname.replace(/^www\./, '')
      const meta = [r.author, r.year, host, r.doi].filter(Boolean).map(esc).join(' · ')
      const uses = r.usedIn.map(path => path === 'docs/households/care.md' || /^docs\/[a-z0-9-]+(?:\/README)?\.md$/.test(path) && !path.includes('/settlements/')
        ? '<a href="/' + esc(path) + '" target="_blank" rel="noopener">' + esc(path) + '</a>'
        : esc(path)).join(', ')
      return `<li><small>${r.topics.map(t => esc(tr(t))).join(' · ')}</small>
        <a translate="no" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.title)} ↗</a>
        <div translate="no">${meta}</div><small>${esc(tr('Used in'))} · <span translate="no">${uses}</span></small></li>`
    }).join('') || '<li>' + esc(tr('No matching sources')) + '</li>'
  }
  query.oninput = topic.onchange = filter
  filter()
}

async function datasets() {
  const { reports } = await (await fetch('/docs/paired.json')).json()
  return `<article><div class="kicker">Research archive / Downloads</div><h1>Paired trials</h1>
 <h2>Hunting pressure</h2>
 <p>What happens when hunters lose sight of their prey? Track herd memory, changing diets, wolf packs and human survival on twelve islands.</p>
 <div class="actions"><a class="btn" href="/docs/pressure/index.html">Compare hunting grounds</a>
 <a href="/docs/pressure/README.md">Methods and findings</a>
 <a download href="/docs/pressure/paired.csv">paired.csv ↓</a></div>
 <h2>Herds and habitat</h2>
 <p>Can a herd replace what hunters take? Compare births, migration, plant harvests, drying and competition with wolves.</p>
 <div class="actions"><a class="btn" href="/docs/habitat/index.html">Follow the herds</a>
 <a href="/docs/habitat/README.md">Methods and findings</a>
 <a download href="/docs/habitat/paired.csv">paired.csv ↓</a></div>
 <h2>From hunt to hearth</h2>
 <p>How much of a kill reaches a meal? Follow the meat, compare wolf hunts and see when help arrives from another camp.</p>
 <div class="actions"><a class="btn" href="/docs/chain/index.html">Trace the food</a>
 <a href="/docs/chain/README.md">Methods and findings</a>
 <a download href="/docs/chain/paired.csv">paired.csv ↓</a></div>
 <h2>Island food webs</h2>
 <p>Can people and wolves share a herd without exhausting it? Compare food storage, calf survival and hunting on twelve islands.</p>
 <div class="actions"><a class="btn" href="/docs/trophic/index.html">Explore food webs</a>
 <a href="/docs/trophic/README.md">Methods and findings</a>
 <a download href="/docs/trophic/paired.csv">paired.csv ↓</a></div>
 <h2>Food and survival</h2>
 <p>Which changes help a camp survive? Compare wolf travel, hunting, fishing, food stores and childcare across twelve islands.</p>
 <div class="actions"><a class="btn" href="/docs/bottlenecks/index.html">Compare survival</a>
 <a href="/docs/bottlenecks/README.md">Methods and findings</a>
 <a download href="/docs/bottlenecks/paired.csv">paired.csv ↓</a></div>
 <h2>Sharing a valley</h2>
 <p>What happens when people stop hunting deer? Compare milk supply, wolf movements and shared fishing traps across twelve islands.</p>
 <div class="actions"><a class="btn" href="/docs/recovery/index.html">Explore the valley</a>
 <a href="/docs/recovery/README.md">Methods and findings</a>
 <a download href="/docs/recovery/paired.csv">paired.csv ↓</a></div>
 <h2>Families on the move</h2>
 <p>Can a family reach food in time? Follow children, deer herds, wolves and fishing crews on twelve islands.</p>
 <div class="actions"><a class="btn" href="/docs/passage/index.html">Compare family journeys</a>
 <a href="/docs/passage/README.md">Methods and findings</a>
 <a download href="/docs/passage/paired.csv">paired.csv ↓</a></div>
 <h2>Who gets the next meal?</h2>
 <p>Follow deer, wolves and families for ten years. Compare hunting, camp avoidance and access to carcasses one at a time.</p>
 <div class="actions"><a class="btn" href="/docs/field-trial/index.html">Explore shared hunting grounds</a>
 <a href="/docs/field-trial/README.md">Methods and findings</a>
 <a download href="/docs/field-trial/paired.csv">paired.csv ↓</a></div>
 <h2>Who survives winter?</h2>
 <p>Trace herd losses, food deliveries and wolf families. Test the cost of digging separately over ten years.</p>
 <div class="actions"><a class="btn" href="/docs/winter-balance/index.html">Explore winter survival</a>
 <a href="/docs/winter-balance/README.md">Methods and findings</a>
 <a download href="/docs/winter-balance/paired.csv">paired.csv ↓</a></div>
 <h2>What does a meal cost?</h2>
 <p>Compare digging time, hunting, fishing and child care. Track the spring birth pulse and the prey wolves can reach.</p>
 <div class="actions"><a class="btn" href="/docs/foraging-returns/index.html">Compare food returns</a>
 <a href="/docs/foraging-returns/README.md">Methods and findings</a>
 <a download href="/docs/foraging-returns/paired.csv">paired.csv ↓</a></div>
 <h2>Who can reach the food?</h2>
 <p>Follow fish, game, milk and gifts between camps. Compare wolf packs in good months and during their final month.</p>
 <div class="actions"><a class="btn" href="/docs/food-access/index.html">Explore food access</a>
 <a href="/docs/food-access/README.md">Methods and findings</a>
 <a download href="/docs/food-access/paired.csv">paired.csv ↓</a></div>
 <h2>Why did this camp go hungry?</h2>
 <p>Inspect the last 30 days of each hunger death. Compare food, work and wildlife across twelve islands.</p>
 <div class="actions"><a class="btn" href="/docs/shortfalls/index.html">Open the casebook</a>
 <a href="/docs/shortfalls/README.md">Methods and findings</a>
 <a download href="/docs/shortfalls/losses.csv">losses.csv ↓</a></div>
 <h2>How much food lasts through winter?</h2>
 <p>Follow twelve islands for ten years. Compare diets, food stores and the fate of wolf packs.</p>
 <div class="actions"><a class="btn" href="/docs/winter-diet/index.html">Compare winter diets</a>
 <a href="/docs/winter-diet/README.md">Methods and findings</a>
 <a download href="/docs/winter-diet/paired.csv">paired.csv ↓</a></div>
 <h2>What happens when the hunters leave?</h2>
 <p>Compare ten years on twelve islands with people, without people and without either people or wolves.</p>
 <div class="actions"><a class="btn" href="/docs/river-food/index.html">Explore river food and hunting</a>
 <a href="/docs/river-food/README.md">Methods and findings</a>
 <a download href="/docs/river-food/paired.csv">paired.csv ↓</a></div>
 <h2>Can a camp save too much food?</h2>
 <p>Track food from the river and forest to the cache. See what people eat, what spoils and when families move.</p>
 <div class="actions"><a class="btn" href="/docs/stewardship/index.html">Follow the food</a>
 <a href="/docs/stewardship/README.md">Methods and findings</a>
 <a download href="/docs/stewardship/paired.csv">paired.csv ↓</a></div>
 <h2>Who makes it through winter?</h2>
 <p>Compare survival by age, births and the cost of feeding families on twelve islands.</p>
 <div class="actions"><a class="btn" href="/docs/lean-years/index.html">Explore the lean years</a>
 <a href="/docs/lean-years/README.md">Methods and findings</a>
 <a download href="/docs/lean-years/paired.csv">paired.csv ↓</a></div>
 <h2>Where did the food go?</h2>
 <p>Follow the last 30 days of a life and compare how twelve islands weathered 200 winters.</p>
 <div class="actions"><a class="btn" href="/docs/winter-access/index.html">Investigate hunger</a>
 <a href="/docs/winter-access/README.md">Methods and findings</a>
 <a download href="/docs/winter-access/losses.csv">losses.csv ↓</a></div>
 <h2>Can cooperation prevent famine?</h2>
 <p>Explore 200 years on twelve paired islands with new rules for food, movement and care.</p>
 <div class="actions"><a class="btn" href="/docs/cooperation/index.html">Compare the camps</a>
 <a href="/docs/cooperation/README.md">Methods and findings</a>
 <a download href="/docs/cooperation/paired.csv">paired.csv ↓</a></div>
 <h2>How far can a camp reach?</h2>
 <p>Track seasonal moves along three rivers and compare hunger on twelve islands at two scales over 200 years.</p>
 <div class="actions"><a class="btn" href="/docs/range/index.html">Migration map</a>
 <a href="/docs/range/README.md">Methods and findings</a>
 <a download href="/docs/range/paired.csv">paired.csv ↓</a></div>
 <h2>Who keeps a camp together?</h2>
 <p>Compare 50 years of visits, camp mergers and leadership under three sets of rules on the same twelve islands.</p>
 <div class="actions"><a class="btn" href="/docs/bands/README.md">Camp study</a>
 <a download href="/docs/bands/census.csv">census.csv ↓</a>
 <a download href="/docs/bands/comparisons.csv">comparisons.csv ↓</a></div>
 <h2>Would you risk the hunt?</h2>
 <p>Watch two encounters with wild boar. Compare each decision with and without advice, then follow twelve islands for 200 years.</p>
 <div class="actions"><a class="btn" href="/docs/community/index.html">Explore the field study</a>
 <a href="/view/demo?launch=scout&amp;seed=3701">Follow Yari</a>
 <a href="/view/demo?launch=scout&amp;seed=5869">Follow Unkas</a>
 <a href="/docs/community/README.md">Methods</a></div>
 <h2>Can knowledge survive its makers?</h2>
 <p>Compare 200 years on 12 islands with earlier rules, adaptive culture and Gemini Decision 2.</p>
 <div class="actions"><a class="btn" href="/docs/generations/index.html">Compare generations</a>
 <a href="/docs/generations/README.md">Methods</a>
 <a href="/docs/adaptation.md">Evidence and assumptions</a>
 <a download href="/docs/generations/census.csv">census.csv ↓</a>
 <a download href="/docs/generations/comparisons.csv">comparisons.csv ↓</a>
 <a download href="/docs/generations/island-9437.csv">island-9437.csv ↓</a></div>
 <h2>Will food reach the camp in time?</h2>
 <p>Compare 200 years on 12 islands in two climates. Can stored food and help from neighbours keep a camp alive through a shortage? Follow the wolf packs, too.</p>
 <div class="actions"><a class="btn" href="/docs/resilience-trials/index.html">Compare survival</a>
 <a href="/docs/resilience-trials/index.html?compare=water&amp;metric=thirst&amp;seed=2089&amp;year=1&amp;climate=cold#kiran">Follow Kiran to the river</a>
 <a href="/docs/resilience-trials/README.md">Methods</a>
 <a href="/docs/night-rest.md">Sleep and recovery</a>
 <a href="/docs/stamina.md">Energy reserves</a>
 <a href="/docs/cache-trips.md">Trips to food caches</a>
 <a href="/docs/food-outlook.md">Predicting shortages</a>
 <a href="/docs/camp-support.md">Sharing food and joining camps</a>
 <a href="/docs/wolf-resilience.md">Wolf survival</a>
 <a href="/docs/pack-diagnosis.md">Why packs disappear</a>
 <a download href="/docs/resilience-trials/hourly.csv">hourly.csv ↓</a>
 <a download href="/docs/resilience-trials/sleep.json">sleep.json ↓</a>
 <a download href="/docs/resilience-trials/overnight.csv">overnight.csv ↓</a>
 <a download href="/docs/resilience-trials/recovery.json">recovery.json ↓</a>
 <a download href="/docs/resilience-trials/river.csv">river.csv ↓</a>
 <a download href="/docs/resilience-trials/water-losses.json">water-losses.json ↓</a>
 <a download href="/docs/resilience-trials/recovery-year.csv">recovery-year.csv ↓</a>
 <a download href="/docs/resilience-trials/unbounded.csv">unbounded.csv ↓</a>
 <a download href="/docs/resilience-trials/high-strain.csv">high-strain.csv ↓</a>
 <a download href="/docs/resilience-trials/annual.csv">annual.csv ↓</a>
 <a download href="/docs/resilience-trials/paired.csv">paired.csv ↓</a>
 <a download href="/docs/resilience-trials/sensitivity.csv">sensitivity.csv ↓</a>
 <a download href="/docs/resilience-trials/condition.json">condition.json ↓</a>
 <a download href="/docs/resilience-trials/summary.json">summary.json ↓</a></div>
 <h2>Can a camp remember its way through a lean season?</h2>
 <p>Follow 12 islands for 200 years in two climates. See how gathering trips, shared knowledge, protected patches and food storage change survival.</p>
 <div class="actions"><a class="btn" href="/docs/seasonal-trials/index.html">Compare climates</a>
 <a href="/docs/seasonal-trials/README.md">Methods</a>
 <a href="/docs/seasonal-knowledge.md">Seasonal knowledge</a>
 <a href="/docs/seasonal-storage.md">Food storage</a>
 <a href="/docs/seasonal-climate.md">Climate scenarios</a>
 <a download href="/docs/seasonal-trials/annual.csv">annual.csv ↓</a>
 <a download href="/docs/seasonal-trials/paired.csv">paired.csv ↓</a></div>
 <h2>Can small prey sustain a wolf pack?</h2>
 <p>Explore 12 islands over 200 years. Track what pups catch and see how seasonal food and new arrivals affect the camps.</p>
 <div class="actions"><a class="btn" href="/docs/island-trials/index.html">Compare 12 islands</a>
 <a href="/docs/island-trials/README.md">Methods</a><a href="/docs/island-hunting.md">Hunting and small prey</a>
 <a href="/docs/island-herds.md">Herd recovery</a><a href="/docs/island-diet.md">Seasonal foods</a>
 <a href="/docs/island-visitors.md">Camp networks</a>
 <a download href="/docs/island-trials/annual.csv">annual.csv ↓</a>
 <a download href="/docs/island-trials/paired.csv">paired.csv ↓</a>
 <a download href="/docs/island-trials/food.csv">food.csv ↓</a></div>
 <h2>How long can two wolf packs survive?</h2>
 <p>Follow two islands for 200 years of 365 days each. Compare changes to wolf behaviour and seasonal camp moves, separately and together.</p>
 <div class="actions"><a class="btn" href="/docs/annual-persistence/index.html">Compare four scenarios</a>
 <a href="/docs/annual-persistence/README.md">Methods</a><a href="/docs/annual-wolves.md">Wolf studies</a>
 <a href="/docs/annual-mobility.md">Camp mobility studies</a>
 <a download href="/docs/annual-persistence/annual.csv">annual.csv ↓</a></div>
 <h2>Follow the herd or move the camp?</h2>
 <p>Two islands, six starting camps each. Compare hunting parties and whole families on the move, with crystals on and off.</p>
 <div class="actions"><a class="btn" href="/docs/fieldcraft/index.html">Population over 200 short years</a>
 <a href="/docs/fieldcraft/README.md">Methods</a><a href="/docs/field-mobility.md">Sources</a>
 <a download href="/docs/fieldcraft/annual.csv">annual.csv ↓</a></div>
 <h2>Three generations</h2>
 <div class="actions"><a class="btn" href="/docs/founders/index.html">Read the study</a><a href="/docs/founders/README.md">Methods</a><a href="#sources">Sources</a>
 ${['summary','worlds','annual','pedigree'].map(n=>'<a download href="/docs/founders/'+n+'.csv">'+n+'.csv ↓</a>').join('')}</div>
 <h2>Household nutrition</h2>
 <div class="actions"><a href="/docs/households/README.md">Methods</a><a href="/docs/households/care.md">Childcare</a><a href="#sources">Sources</a>
 ${['worlds','annual','losses','lineage','feeding'].map(n=>'<a download href="/docs/households/'+n+'.csv">'+n+'.csv ↓</a>').join('')}</div>
 <h2>Field trial</h2>
 <p>Three seeds, each with a control and a field trial. The trial changes travel and carrying costs, feeding, pregnancy and soil depletion together. Both versions use matched weather within each pair.</p>
 <table><thead><tr><th>Seed</th><th>Control</th><th>Trial</th><th>Δ people</th></tr></thead><tbody>${reports.map(({ seed, control, field }) => `<tr><td>${seed}</td><td>${control.population}</td><td>${field.population}</td><td>${field.population - control.population}</td></tr>`).join('')}</tbody></table>
 <p>These are the final populations after 50 model years in an earlier ruleset. One pair cannot tell us which change mattered. The current model may give different results.</p>
 <a download class="btn" href="/docs/paired.json">Download trial data ↓ JSON</a>
 <h2>Life across generations</h2>
 <a class="btn" href="/docs/refuge/index.html">Alliances and refuge</a>
 <a class="btn" href="/docs/exchange/index.html">Food between camps</a>
 <a class="btn" href="/docs/survival/index.html">Island survival</a>
 <a class="btn" href="/docs/dynasties/index.html">Crystal dynasties</a>
 <a class="btn" href="/docs/affinity.md">Inherited sensitivity</a>
 <h2>Who changes the food web?</h2><p>Compare species counts in a closed island simulation with and without people. Filter the annual records by seed and scenario. Which land animals decline even when there are no hunters?</p>
 <a class="btn" href="/docs/wildlands/index.html">Wolf territories and prey</a>
 <a class="btn" href="/docs/herds/index.html">Herds and wolves</a>
 <a class="btn" href="/docs/access/index.html">Foraging routes</a>
 <a class="btn" href="/docs/networks/index.html">Connected camps</a>
 <a class="btn" href="/docs/seasons/index.html">Seasonal camps</a>
 <a class="btn" href="/docs/annual/index.html">The first winter · 365 days</a>
 <a class="btn" href="/docs/field-data/index.html">Compare field studies and island diets</a>
 <a class="btn" href="/docs/calories/index.html">Explore 5,000 years of island life</a>
 <a download class="btn" href="/docs/island-controls.csv">Download island records ↓ CSV</a>
 <h2>Demography</h2><p>Read the calibration notes before comparing survival rates across models.</p><a download class="btn" href="/docs/benchmarks.json">Download benchmarks ↓ JSON</a><div class="notes">${resources()}</div></article>`
}
function methods() {
  return `<article><div class="kicker">Model notes / ${release}</div><h1>Inside a run</h1>
 <p>Residents weigh local needs and observations. Living worlds add personal goals and camp priorities. Only designated solo trials can consult Gemini Decision 2.</p>
 <h2>Repeat an experiment</h2><p>Turn off magic for historical comparisons.</p><ol><li>In <a href="#new">New world</a>, choose Solo, seed 731, Three rivers, temperate climate and balanced resources. Keep all six groups at 12 and inventions off.</li><li>Run five years. A year is 365 days of 24 hourly decisions. Export the census and the checkpoint.</li><li>Repeat in this model release with the same settings. Compare the rows. Now change one input and repeat across several seeds.</li></ol>
 <h2>What is controlled?</h2><p>Server worlds use matched weather, experimental demography and inheritance tracking. Inventions are optional. A bot picks founding groups once. Both sides simulate independently on the same terrain with the same weather sequence. Their later decisions can consume different random draws.</p>
 <p>Twenty-six trait scores summarize inherited variation. They are abstract model values. Group membership, ancestry and learned behavior are different quantities. Survival in a run cannot establish what happened in prehistory.</p>
 <div class="notes">${resources()}</div></article>`
}
function privacy() {
  return `<article><div class="kicker">Account information</div><h1>What we keep</h1><p>Use a nickname. Leave your real name, school, address and contact information out of names and titles. We do not ask for a birthday or email address.</p>
 <p>The service stores your handle, password verifier, session records and private simulations. One account works on both sites. Each site sets its own session cookie for up to seven days. The application uses network addresses in memory to limit traffic. Results stay private unless you share an export yourself.</p>
 <p>Play as Nature can save your game time and weather choices in this browser. Anyone using the same browser profile can resume the story. Clearing site data removes the bookmark.</p>
 <p>Delete a world from its page or delete your account and all associated worlds from account settings. This removes rows from the live database. Keep your passphrase safe. This version has no email recovery service.</p>${action(user ? '#account' : '#home', user ? 'Account settings' : 'Back home')}</article>`
}
const password = (label, name = 'password', newPass = false) =>
  `<label>${label}<input required type="password" minlength="15" maxlength="128" name="${name}" autocomplete="${newPass ? 'new' : 'current'}-password"></label>`
function auth(register) {
  return `<section class="auth"><div><div class="kicker">EvoSim / Private workspace</div><h1>${register ? 'Join EvoSim' : 'Welcome back'}</h1>
 <form id="auth" data-api="${register ? 'register' : 'login'}">
 <label>Handle<input required name="handle" pattern="[a-zA-Z][a-zA-Z0-9_\\-]{2,23}" minlength="3" maxlength="24" autocomplete="username" autocapitalize="off"></label>
 <small>3–24 characters. Start with a letter. Use a nickname.</small>
 ${password('Passphrase', 'password', register)}
 <small>15–128 characters. Keep it safe. There is no email recovery.</small>
 <button class="btn">${register ? 'Create account' : 'Log in'} →</button></form>
 <p>${register ? 'Already registered? <a href="#login">Log in</a>' : 'New here? <a href="#register">Create account</a>'}</p>
 <small>Use one account across both sites. Sign in on each domain. <a href="#privacy">Privacy</a></small></div>
 <img src="/island.svg" alt=""></section>`
}
function account() {
  return `<article><div class="kicker">Your account</div><h1 translate="no">${esc(user)}</h1>
 <div class="actions">${action('#worlds', 'My worlds')}<button class="btn ghost" data-action="logout">Log out</button></div>
 <h2>Change passphrase</h2><form data-api="password">${password('Current passphrase')}${password('New passphrase', 'next', true)}<button class="btn">Update and sign out other sessions</button></form>
 <details><summary>Delete account</summary><p>All your worlds, including runs in progress, will be deleted permanently.</p>
 <form data-api="delete-account">${password('Confirm passphrase')}<button class="btn danger">Delete account and worlds</button></form></details></article>`
}
const options = (object, selected) =>
  Object.entries(object)
    .map(
      ([v, name]) =>
        `<option value="${v}" ${String(selected) === v ? 'selected' : ''}>${name}</option>`,
    )
    .join('')
const select = (name, label, opts, value) =>
  `<label>${label}<select name="${name}">${options(opts, value)}</select></label>`
function editor(match) {
  const seed = crypto.getRandomValues(new Uint32Array(1))[0]
  return `<div class="subhead"><div class="kicker"><a href="#worlds">My worlds</a> / Setup</div><h1>Set the starting conditions</h1></div>
 <form id="new" class="editor" data-api="worlds"><div class="sheet">
 <h3>01 &nbsp; The island</h3><div class="grid">
 <label>World name<input required maxlength="48" name="title" value="${tr('River valley')}"></label>
 ${select('mode', 'Play mode', worlds, match ? 'balance' : 'solo')}
 ${select('geo', 'Terrain', maps)}${select('zone', 'Climate', climates)}${select('supply', 'Resources', abundance)}
 ${select('years', 'Duration', { 1: '1 year', 5: '5 years', 10: '10 years', 25: '25 years', 50: '50 years', 100:'100 years', 200:'200 years', 500:'500 years', 1000:'1,000 years', 5000:'5,000 years', 10000:'10,000 years' }, 5)}
 <label>Seed<input name="seed" required type="number" min="0" max="4294967295" value="${seed}"></label>
 ${select('count', 'Founding camps', { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6 }, 6)}</div>
 <fieldset class="resolution">
 <legend>Simulation detail</legend>
 <label><input type="radio" name="resolution" value="hourly" required checked><span><b>Detailed · hourly</b>
 <small>Follow individual people and animals. Includes 3D checkpoints and a census each season.</small></span></label>
 <label><input type="radio" name="resolution" value="seasonal"><span><b>Seasonal · experimental</b>
 <small>Track people, families and inheritance. Food and wildlife are estimated by season. Census and CSV only.</small></span></label>
 <small id="costNote" role="status"></small></fieldset>
 <div id="detailedRules">
 <label class="check"><input name="magic" type="checkbox" checked> Magic</label>
 <small>Crystals store sunlight. Inherited sensitivity determines who can release sparks, light or heat.</small>
 <label class="check"><input name="nutrition" type="checkbox" checked> Track calories, camp diets and wolf territories</label>
 ${select('households','Household nutrition',diets,'generations')}
 <small>Experimental rules include nursing up to age three. Only outside arrivals allow new people from beyond the island.</small>
 <label class="check"><input name="living" type="checkbox" checked> Living world</label>
 <small>Personal experience and camp priorities influence close decisions.</small>
 <label class="check"><input name="innovation" type="checkbox" checked> Enable experimental inventions</label>
 <small>All worlds use experimental demography and inheritance tracking. Keep the seed to repeat the run.</small>
 </div><p id="rules"></p></div>
 <div class="sheet"><h3>02 &nbsp; Founding groups</h3><p>Each camp starts with 10–15 people.</p>
 ${[0, 1, 1, 0, 0, 1].map((k, i) => `<div class="camp"><b>0${i + 1}</b>${select('kind' + i, 'Group ' + (i + 1), species, k)}${select('size' + i, 'People', { 10: 10, 11: 11, 12: 12, 13: 13, 14: 14, 15: 15 }, 12)}</div>`).join('')}
 <strong id="budget"></strong><button class="btn">Run in background →</button><small>You can close this tab. The server saves progress automatically.</small></div></form>`
}
function updateEditor(f) {
  const e = f.elements
  const rival = e.mode.value !== 'solo'
  const large=+e.years.value>=100
  // Ask for an explicit choice on long solo runs, retaining an earlier choice.
  if(!f.dataset.chosen || rival)e.resolution[0].checked=rival || !large
  const seasonal=e.resolution.value==='seasonal'
  e.mode.disabled=seasonal
  f.querySelector('[value="seasonal"]').disabled=rival
  f.querySelector('#detailedRules').hidden=seasonal
  const note=!e.resolution.value?'Choose how to simulate this long run. Detailed runs can take days.':seasonal?'Solo only. Start with three generations. Magic, inventions and Gemini are off. Survival can differ substantially from hourly runs.':
    rival?'Bot matches use hourly simulation.':+e.years.value>=100?'Long hourly runs can take days. Check the estimate after the first season.':''
  f.querySelector('#costNote').textContent=tr(note)
  if (rival) e.count.value = 6
  e.count.disabled = rival
  e.households.disabled = !e.nutrition.checked
  const total = camps(f).reduce((s, c) => s + c.size, 0)
  f.querySelectorAll('.camp').forEach((el, i) => (el.hidden = i >= +e.count.value))
  f.querySelector('#budget').textContent = total + (rival ? ' / 72' : '') + ' founders'
  f.querySelector('button').disabled = rival && total !== 72
  f.querySelector('#rules').hidden=seasonal
  f.querySelector('#rules').replaceChildren(
    ...(rival
      ? [
          'Give your six camps exactly 72 people. ',
          e.mode.value === 'balance'
            ? 'Balance assigns 12 to each.'
            : 'Frontier assigns 15, 15, 12, 10, 10 and 10.',
          ' Both bots use three Homo sapiens and three Neanderthal camps. Highest final population wins.',
        ]
      : ['Your groups decide how to survive. Optional experiments test hypothetical behavior.']),
  )
  localize(f)
}
const camps = (f) =>
  Array.from({ length: +f.elements.count.value }, (_, i) => ({
    kind: +f.elements['kind' + i].value,
    size: +f.elements['size' + i].value,
  }))
const time = (n) => n / 4 + ' yr'
const status = (g) => `<span class="state ${g.state}">${g.state}</span>`
const progress = (g) =>
  `<progress value="${g.elapsed}" max="${g.target}"></progress><small>${time(g.elapsed)} / ${time(g.target)} · ${worlds[g.config.mode]}</small>`
function dashboard(items) {
  return `<div class="subhead"><div class="kicker"><span>Private workspace</span> / <span translate="no">${esc(user)}</span></div><h1>My worlds</h1>
 <div class="actions">${action('#new', '＋ New world')}${action('#match', 'Play a bot', 'btn ghost')}</div></div>
 <div class="list">${items
   .map(
     (
       g,
     ) => `<a href="#world/${g.id}" class="sheet"><div class="flex">${status(g)}<small>Seed ${g.config.seed}</small></div><h3 translate="no">${esc(g.title)}</h3>
 <p>${maps[g.config.geo]} · ${tr(g.config.resolution==='seasonal'?'Seasonal · experimental':'Detailed · hourly')} · ${g.series.length ? g.series.at(-1)[0].population + ' people' : 'Awaiting first sample'}</p>${progress(g)}</a>`,
   )
   .join('')}</div>
 ${items.length ? '<p>Runs continue on the server while you are away. Keep up to 12 worlds and run three at once.</p>' : '<section class="empty"><img src="/island.svg" alt=""><h3>Your first island awaits.</h3><p>Start a solo study or prepare a fair match against a bot.</p></section>'}`
}
const metrics = {
  pulses: 'Crystal pulses',
  schools: 'Active crystal schools',
  familySuccessions: 'Family successions',
  practitioners: 'People with crystal skills',
  mineralStock: 'Mineral stock',
  population: 'Population',
  hungerDeaths:'Deaths from hunger',outbreaks:'Disease outbreaks',clashes:'Conflicts',
  shortageSeasons:'Seasons with a food shortage',relocations:'Moves between camps',
  camps: 'Occupied camps',
  births: 'Births',
  deaths: 'Deaths',
  hunts: 'Successful hunts',
  food: 'Stored food',
  storedKcal: 'Stored food (kcal)',
  jointHunts: 'Joint hunts',
  guestStays: 'Guest stays',
  earlyMergers: 'Early mergers',
  foodRequests: 'Requests made',
  exchangeKcal: 'Food from neighbors (kcal)',
  foodGifts: 'Gifts received',
  barter: 'Barter',
  cachedKcal: 'Food in caches (kcal)',
  crossBirths: 'Parents born in different camps',
  scouts: 'Solo hunting trips',
  reunions: 'Returns to the pack',
  resettled: 'Deer and boar resettled',
  sharedAlarms: 'Warnings from neighbours',
  pastureReturns: 'Returns to pastures',
  wolfKm: 'Wolf travel (km)',
  revisits: 'Patch revisits',
  misses: 'Empty or replaced patches',
  visits: 'Visits started',
  wolfHunger: 'Wolf deaths from hunger',
  campMoves: 'Camp moves',
  defused: 'Disputes defused',
  plantKcal: 'Plants eaten (kcal)',
  meatKcal: 'Meat eaten (kcal)',
  fishKcal: 'Fish eaten (kcal)',
  spentKcal: 'Energy spent (kcal)',
  wolves: 'Living wolves',
  patrols: 'Wolf patrols',
  retreats: 'Retreats from rival scent',
  species: 'Land species',
  mutations: 'Mutations',
  generation: 'Deepest living generation',
  signalUsers: 'Signal users',
  known: 'Techniques still known',
  techniques: 'Distinct techniques discovered',
  lessons: 'Lessons taught',
  discoveries: 'Independent inventions',
  uses: 'Uses of inventions',
}
let plotted = 'population'
function censusChart(series, mode, report) {
  // Earlier releases recorded fewer fields. Leave incomplete series out of the plot.
  const available = Object.keys(metrics).filter(k => series.every(pair => pair.every(l => Number.isFinite(l[k]))))
  if (!available.includes(plotted)) plotted = 'population'
  const options = available.map(k => '<option value="' + k + '"' +
    (plotted === k ? ' selected' : '') + '>' + metrics[k] + '</option>').join('')
  const focus=plotted==="population" && report?.population
  return '<label>Observation<select id="censusMetric">' + options + '</select></label>' +
    chart(focus?focus.map(r=>r[1]):series.map(pair => pair.map(l => l[plotted])),
      [plotted === 'population' ? 'Your population' : 'You', worlds[mode]],focus&&focus.map(r=>r[0]))
}
function reportCard(g){
  if(g.target<=200)return ''
  if(!g.report)return '<p>Running on the server. You can close the tab. The first seasonal checkpoint will include a time estimate.</p>'
  const {remainingMs,summary,stride}=g.report
  const estimate=remainingMs>86400000?Math.ceil(remainingMs/86400000)+' days':remainingMs>3600000?Math.ceil(remainingMs/3600000)+' h':Math.ceil(remainingMs/60000)+' min'
  return '<h3>Server report</h3>'+summary.map((s,i)=>'<p>'+(i?'Bot':'Your camps')+' · '+tr('Peak population')+' '+s.peak+
    (s.generations?' · '+tr('Deepest generation')+' '+s.generations:'')+
    (s.firstEmpty!=null?' · '+tr('First empty census')+' '+time(s.firstEmpty):'')+'</p>').join('')+
    (g.state==='running'?'<p>Estimated compute time left · '+estimate+'. This excludes queue delays. You can close the tab.</p>':'')+
    (stride>1?'<small>Charts show selected seasons. The CSV includes all seasons.</small>':'')
}
function result(g) {
  const { config: c, id, state, series } = g
  const last = series.at(-1),
    bot = c.mode !== 'solo',
    seasonal=c.resolution==='seasonal',
    current = release === g.release
  const diff = bot && last ? last[0].population - last[1].population : 0
  const outcome = diff > 0 ? 'Your camps win' : diff < 0 ? worlds[c.mode] + ' wins' : 'Draw'
  const control = ['running', 'paused'].includes(state)
    ? state === 'running'
      ? 'pause'
      : 'resume'
    : ''
  const route = '/api/worlds/' + id + '/'
  return `<div class="subhead"><div class="kicker"><a href="#worlds">My worlds</a> / ${worlds[c.mode]}</div><h1 translate="no">${esc(g.title)}</h1></div>
 <div class="editor"><div class="sheet"><div class="flex">${status(g)}${control ? '<button class="btn small ghost" data-action="' + control + '">' + (control === 'pause' ? 'Pause' : 'Resume') + '</button>' : ''}</div>
 ${progress(g)}
 <p><b>${seasonal?'Seasonal · experimental':'Detailed · hourly'}</b></p>
 ${seasonal?'<small>Solo only. Start with three generations. Magic, inventions and Gemini are off. Survival can differ substantially from hourly runs.</small>':''}
 ${reportCard(g)}
 ${state === 'failed' ? '<p>The worker stopped. The latest committed sample is preserved.</p>' : ''}
 ${!current ? '<p>Archived release. Export the recorded data or start a new run.</p>' : ''}
 ${bot && state === 'finished' ? '<h2>' + outcome + '</h2>' : ''}
 ${
   last
     ? censusChart(series,c.mode,g.report) +
       '<table><thead><tr><th>Observation</th><th>You</th>' +
       (bot ? '<th>Bot</th>' : '') +
       '</tr></thead><tbody>' +
       Object.entries(metrics)
         .filter(([k]) => k in last[0])
         .map(
           ([k, v]) =>
             '<tr><td>' + v + '</td>' + last.map((l) => '<td>' + l[k] + '</td>').join('') + '</tr>',
         )
         .join('') +
       '</tbody></table>'
     : '<h3>Preparing the first season…</h3><p>Each sample covers a quarter of a year.</p>'
 }
 </div><aside class="sheet">
 <h3>${maps[c.geo]}</h3><p>Seed ${c.seed} · ${climates[c.zone]} · ${abundance[c.supply]}${seasonal?'':`<br>${c.magic ? 'Magic on' : 'Magic off'}<br>${c.nutrition ? esc(tr(diets[c.households || 'control'])) + '<br>' : ''}Inventions ${c.innovation ? 'on' : 'off'}${c.adaptation ? '<br>Seasonal camps' : c.cycle ? '<br>Foragers · 365 days' : c.calibration ? '<br>Foragers · Field data' : c.nutrition ? '<br>Calories and territories' : ''}`}</p>
 ${c.camps.map(({ kind, size }, i) => '<small>0' + (i + 1) + ' &nbsp; ' + species[kind] + ' · ' + size + '</small>').join('')}
 <small>Model ${g.release}</small>
 ${bot ? '<p>The bot uses the same weather, terrain and initial number of people. The larger living population at the end wins.</p>' : ''}
 ${last && seasonal ? '<button data-action="csv">Census ↓ CSV</button>' : last ? '<div class="actions">' + (journal ? action('#archive/' + id, 'Event archive','btn ghost') : '') + (current ? action('#view/' + id + '/snapshot', 'Open 3D copy') + (bot ? action('#view/' + id + '/rival', 'View bot in 3D', 'btn ghost') : '') : '') + '</div><p>Browser copies are temporary. Server runs continue independently.</p><div class="downloads"><button data-action="csv">Census ↓ CSV</button><a href="' + route + 'snapshot" download>Checkpoint ↓ JSON</a>' + (bot ? '<a href="' + route + 'rival" download>Bot checkpoint ↓ JSON</a>' : '') + '</div>' : ''}
 <button class="remove" data-action="delete">Delete world</button></aside></div>`
}
async function eventArchive(path) {
  const [id, search] = path.slice(8).split('?')
  const params = new URLSearchParams(search)
  const [g,page,{recordText},{setLanguage,translate}] = await Promise.all([
    api('worlds/'+id),api('worlds/'+id+'/events?'+params),
    import('/src/recordText.js'),import('/src/i18n.js'),
  ])
  setLanguage(language,false)
  const bot=params.get('lane')==='1'
  const days=g.config.yearDays || 48
  const stamp=at=>[translate('Year')+' '+(1+Math.floor(at/(days*24))),translate('Day')+' '+(1+Math.floor(at/24)%days),
    String(at%24).padStart(2,'0')+':00'].join(' · ')
  function link(fields,label,active=false) {
    const next=new URLSearchParams(params)
    next.delete('before')
    for(const [key,value] of Object.entries(fields)){
      if(value==null)next.delete(key)
      else next.set(key,value)
    }
    return action('#archive/'+id+'?'+esc(next.toString()),label,active?'btn small':'btn small ghost')
  }
  const who=(e,i)=>e.names[i] || '#'+e.ids[i]
  function title(e) {
    if(e.text)return recordText(e.text,e.type)
    if(e.type==='death')return who(e,0)+' · '+translate('Died')+' · '+recordText(e.reason)
    if(e.type==='birth')return translate('{0} and {1} · welcomed {2}',who(e,1),who(e,2),who(e,0))
    if(e.type==='arrival')return translate('{0} arrived from outside',who(e,0))
    if(e.type==='seasonal')return translate('{0} moved {1} km',e.sites[0],e.km.toFixed(1))
    if(e.type==='abandonment')return translate('{0} is empty',e.sites[0])
    if(e.type==='founding')return translate('{0} left {1} to found {2}',e.ids.length,...e.sites)
    return translate('{0} → {1} · {2} people',...e.sites,e.ids.length)
  }
  const reset={person:null,camp:null,kind:null,until:null}
  const filters=[['death','Deaths'],['birth','Births'],['migration','Migration'],['founding','New camps']]
    .map(([kind,label])=>link({kind:params.get('kind')===kind?null:kind},label,params.get('kind')===kind)).join('')
  const ids=['camp','person'].filter(k=>params.has(k)).map(k=>link({[k]:null},
    esc(translate(k==='camp'?'Camp':'Person')+' #'+params.get(k))+' ×',true)).join('')
  const controls=g.config.mode==='solo'?'':link({...reset,lane:0},'You',!bot)+link({...reset,lane:1},'Bot',bot)
  const rows=page.rows.map(({id:ref,detail:e})=>{
    const people=e.ids.map((n,i)=>link({person:n},'<span translate="no">'+esc(who(e,i))+'</span>',params.get('person')===String(n)))
    const camps=e.camps.map((n,i)=>link({camp:n},'<span translate="no">⌂ '+esc(e.sites[i])+'</span>',params.get('camp')===String(n)))
    const replay=g.release===release?action('#view/'+id+'/'+(bot?'rival':'snapshot')+'/'+ref,'Watch event','btn small'):''
    return `<article><div><small>${stamp(e.at)}</small><h3 translate="no">${esc(title(e))}</h3>
      <div class="actions">${camps.join('')}${people.join('')}</div></div>${replay}</article>`
  }).join('')
  return `<section class="eventArchive"><div class="subhead">
    ${action('#world/'+id,'← Return','link')}<h1>Event archive</h1><h2 translate="no">${esc(g.title)}</h2></div>
    <div class="actions">${controls}${link(reset,'All events')}${filters}${ids}</div>
    ${page.pending?'<p>Indexing new events…</p>':''}
    ${rows || '<p>No matching events</p>'}
    <div class="actions">${page.next?link({before:page.next},'Earlier events'):''}
    ${params.has('before')?link({},'Most recent'):''}</div></section>`
}
// The sandbox has an opaque origin and no access to the site's preferences.
// Only a bounded, anonymous replay recipe can cross the Nature boundary.
const welcomeKey = 'evosim:welcome:v1'
const natureKey = 'evosim:nature:v1'
function bookmark(text) {
  if (typeof text !== 'string' || !text || text.length > 32000 ||
      new TextEncoder().encode(text).length > 32000) return ''
  try {
    const data = JSON.parse(text)
    if ((data?.v !== 1 && data?.v !== 2) || Object.keys(data).length !== 4) return ''
    const {hour, choices, person} = data
    if (!Number.isInteger(hour) || hour < 239 || hour >= 115200 ||
        !Number.isInteger(person) || person < 0 || person > 100000 ||
        !Array.isArray(choices) || choices.length !== (hour === 239 ? 0 : Math.floor(hour/288) + 1) ||
        !choices.every(bit => bit === 0 || bit === 1)) return ''
    return JSON.stringify({v:data.v, hour, choices, person})
  } catch {
    return ''
  }
}
// Never let an older tab overwrite a story continued elsewhere.
const natureSeen = new WeakMap()
function natureMessage({data, source}) {
  // An opaque sandbox requires '*' here. The caller checked the exact window
  // and current route. Never return account details or a full world.
  if (data === 'evosim:nature:v1:load') {
    const reply = {type:'evosim:nature:v1:loaded', value:'', available:false}
    try {
      reply.value = bookmark(localStorage.getItem(natureKey))
      natureSeen.set(source, reply.value)
      reply.available = true
    } catch {}
    source.postMessage(reply, '*')
  } else if (data?.type === 'evosim:nature:v1:save') {
    const value = bookmark(data.value)
    let available = false
    if (value) {
      try {
        const current = bookmark(localStorage.getItem(natureKey))
        if (natureSeen.get(source) === current || value === current) {
          localStorage.setItem(natureKey, value)
          natureSeen.set(source, value)
          available = true
        }
      } catch {}
    }
    source.postMessage({type:'evosim:nature:v1:saved', available}, '*')
  }
}
const audioKey = 'evosim:audio:v1'
let mix = ''
try {
  const saved = localStorage.getItem(audioKey)
  if (/^[01]{2}$/.test(saved)) mix = saved
} catch {}
let welcomed = false
try {
  welcomed = localStorage.getItem(welcomeKey) === 'done'
} catch {}
let observerLink
function disconnectObserver(){
  const link=observerLink
  observerLink=null
  link?.socket?.close()
}
addEventListener('hashchange',disconnectObserver)
addEventListener('pagehide',disconnectObserver)
function sendCommand(viewer,{command,seq}){
  if(observerLink?.viewer!==viewer){
    disconnectObserver()
    observerLink={viewer,id:null}
  }
  const link=observerLink
  if(link.pending)return
  link.pending={seq,command}
  const submit=()=>{
    if(observerLink===link && link.pending)link.socket.send(JSON.stringify({id:link.id,...link.pending}))
  }
  function connect(){
    if(observerLink!==link || !link.pending)return
    const url=new URL('/watch-agents',location.href)
    url.protocol=location.protocol==='https:'?'wss:':'ws:'
    const socket=new WebSocket(url)
    link.socket=socket
    socket.binaryType='arraybuffer'
    socket.onopen=submit
    socket.onclose=event=>{
      if(observerLink!==link||socket!==link.socket)return
      if(event.code===1008){
        viewer.contentWindow?.postMessage({type:'evosim:expired'},'*')
        return
      }
      if(link.pending)setTimeout(connect,1000)
    }
    socket.onerror=()=>socket.close()
    socket.onmessage=event=>{
      if(observerLink!==link||socket!==link.socket)return
      if(typeof event.data==='string'){
        link.id=JSON.parse(event.data).id
        return
      }
      const seq=link.pending.seq
      link.pending=null
      viewer.contentWindow?.postMessage({type:'evosim:frame',seq,packet:event.data},'*',[event.data])
    }
  }
  if(link.socket?.readyState===WebSocket.OPEN)submit()
  else connect()
}
addEventListener('message', (event) => {
  if (event.origin !== 'null') return
  const viewer = root.querySelector('.play iframe[sandbox]')
  if (!viewer || event.source !== viewer.contentWindow) return
  if(event.data?.type==='evosim:stories'){
    openStories(viewer,event.data.key)
    return
  }
  if(event.data?.type==='evosim:command'){
    sendCommand(viewer,event.data)
    return
  }
  if (typeof event.data === 'string' && /^evosim:audio:v1:[01]{2}$/.test(event.data)) {
    mix = event.data.slice(-2)
    try { localStorage.setItem(audioKey, mix) } catch {}
    return
  }
  if (event.data === 'evosim:nature:v1:start') {
    location.hash = 'nature'
    return
  }
  if (location.hash === '#nature' && viewer.closest('.play[data-nature]')) return natureMessage(event)
  if (event.data !== 'evosim:welcome:v1:done') return
  welcomed = true
  try {
    localStorage.setItem(welcomeKey, 'done')
  } catch {}
})
async function openStories(viewer,key){
  const host=viewer.closest('.play')
  if(host.querySelector('.storyDialog'))return
  const dialog=document.createElement('dialog')
  dialog.className='storyDialog'
  dialog.setAttribute('aria-label',tr('Invention stories'))
  dialog.innerHTML='<button autofocus>'+tr('Close')+' ×</button><div>…</div>'
  host.append(dialog)
  dialog.onclose=()=>dialog.remove()
  dialog.querySelector('button').onclick=()=>dialog.close()
  try{
    if(document.fullscreenElement===viewer)await document.exitFullscreen()
    dialog.showModal()
    const rows=await shelf()
    if(!dialog.open)return
    bindStories(dialog.querySelector('div'),rows,key,id=>{
      viewer.contentWindow.postMessage({type:'evosim:trial',id:id+'-supplied'},'*')
      dialog.close()
    })
  }catch{
    dialog.querySelector('div').textContent=tr('Could not load sources')
  }
}
function play(path, launch = 'watch', trip, event, seed, trial) {
  const nature = launch === 'nature' && path === 'demo'
  const intro = welcomed || trip || event || nature ? '&amp;intro=off' : ''
  const note = launch==='gemini' ? tr('Recorded Gemini decisions')+' · '+gemini.decisions+' / '+tr('Learned locally')+' · '+gemini.learned : nature ? 'Play as Nature · Choices stay in this browser when storage is available'
    : trip ? trip.clue : 'Temporary copy · Changes stay here until you leave'
  return `<section class="play"${nature ? ' data-nature' : ''}><div class="flex">${action(trial?'#inventions/'+trial:trip ? '#guide' : path === 'demo' ? '#home' : event ? '#archive/'+path.split('/')[0]+'?lane='+Number(path.endsWith('/rival')) : '#world/' + path.split('/')[0], trip ? '← Field guide' : '← Return', 'link')}<small>${note}</small><button data-action="expand">Full screen</button></div><iframe title="3D island" src="/view/${path}?lang=${language}${event ? '&amp;event='+event : ''}${launch ? '&amp;launch=' + launch : ''}${seed!=null ? '&amp;seed='+seed : ''}${trial?'&amp;experiment='+trial+'-supplied':''}${intro}${mix ? '&amp;mix=' + mix : ''}" sandbox="allow-scripts allow-downloads" allowfullscreen></iframe></section>`
}
let active, lastTrip
function error(e) {
  document.querySelector('[role=alert]')?.remove()
  const msg = document.createElement('div')
  msg.role = 'alert'
  msg.textContent = e.message
  root.append(msg)
  localize(msg)
  setTimeout(() => msg.remove(), 6000)
}
async function render(poll = false) {
  const serial = ++epoch
  clearTimeout(timer)
  const path = location.hash.slice(1) || 'home'
  try {
    if (!poll) {
      const who = await api('me')
      if (serial !== epoch) return
      user = who.user
      release = who.release
      journal = who.journal
      gemini = who.gemini
    }
    let rows, html, inventions,
      again = false
    const trip = expeditions.find(item => path === 'guide/' + item.key)
    if (trip) html = play('demo', trip.launch, trip)
    else if (path === 'home') html = dev ? await research() : landing()
    else if (dev && (path==='blog' || path.startsWith('blog/'))) {
      const {blog,readStudy} = await import('./blog.js')
      html = path.startsWith('blog/read/') ? await readStudy(path,esc) : blog(path)
    }
    else if (path === 'gemini' && gemini) html = play('demo','gemini')
    else if (path === 'guide') html = guide()
    else if(path==='inventions'||path.startsWith('inventions/')){
      inventions=await shelf()
      html='<section id="inventions"></section>'
    }
    else if(path.startsWith('try/')){
      const trial=(await shelf()).find(r=>r.trial && path==='try/'+r.id)
      if(serial!==epoch)return
      if(!trial){location.hash='inventions';return}
      if(dev){location.assign(other+'#try/'+trial.id);return}
      html=play('demo','watch',null,null,78,trial.id)
    }
    else if (path === 'sources') {
      const response = await fetch('/docs/sources.json')
      if (!response.ok) throw Error('Could not load sources')
      rows = await response.json()
      html = sources(rows)
    }
    else if (path === 'data') html = await datasets()
    else if (path === 'methods') html = methods()
    else if (path === 'privacy') html = privacy()
    else if (path === 'play') html = play('demo', '')
    else if (path === 'nature') html = play('demo', 'nature')
    else if (!dev && (path==='watch' || /^watch\/\d{1,10}$/.test(path))) {
      const provided=Number(path.split('/')[1])
      const seed=provided<=4294967295 ? provided : crypto.getRandomValues(new Uint32Array(1))[0]
      html=play('demo','watch',null,null,seed)
    }
    else if (!dev && ['hunt', 'mammoths', 'race', 'fate', 'ideas', 'calories', 'fieldwork', 'annual', 'seasons'].includes(path)) html = play('demo', path)
    else if (!user) html = auth(path.startsWith('register'))
    else if (path === 'account') html = account()
    else if (path === 'new' || path === 'match') html = editor(path === 'match')
    else if (path === 'worlds') {
      const rows = await api('worlds')
      html = dashboard(rows)
      again = rows.some((g) => g.state === 'running')
    } else if (/^world\/[a-f0-9-]{36}$/.test(path)) {
      const g = await api('worlds/' + path.slice(6))
      if (serial !== epoch) return
      if (active?.id !== g.id) plotted = 'population'
      active = g
      html = result(g)
      again = g.state === 'running'
    } else if (/^archive\/[a-f0-9-]{36}(?:\?.*)?$/.test(path)) {
      html = await eventArchive(path)
    } else if (/^view\/[a-f0-9-]{36}\/(snapshot|rival)(?:\/\d{1,18})?$/.test(path)) {
      const [,id,lane,event]=path.split('/')
      html=play(id+'/'+lane,'watch',null,event)
    }
    else {
      location.hash = 'worlds'
      return
    }
    if (serial !== epoch) return
    if (!poll || document.activeElement === document.body) frame(html)
    else if (again === false) frame(html)
    if (rows) bindSources(rows)
    if(inventions)bindStories(root.querySelector('#inventions'),inventions,path.split('/')[1])
    if (again) timer = setTimeout(() => render(true), 2400)
    if (!poll) {
      scrollTo(0, 0)
      if (path === 'guide') bindGuide(root, lastTrip)
      lastTrip = trip
    }
    if (document.querySelector('#new')) updateEditor(document.querySelector('#new'))
  } catch (e) {
    if (serial === epoch)
      frame('<article><h2>' + esc(e.message) + '</h2>' + action('#home', 'Home') + '</article>')
  }
}
root.addEventListener('change', (e) => {
  if (e.target.id === 'censusMetric' && active) {
    plotted = e.target.value
    frame(result(active))
    return
  }
  if (e.target.id === 'language') {
    const viewer = root.querySelector('iframe')
    if (
      viewer &&
      !confirm(
        tr('Refresh the 3D copy to change the language? Unsaved changes in this copy will be lost.'),
      )
    ) {
      e.target.value = language
      return
    }
    if (!choose(e.target.value)) {
      e.target.value = language
      return
    }
    // Event titles contain personal names and are localized by the simulator.
    // Rebuild them with the current filters when the language changes.
    if (root.querySelector('.eventArchive,#inventions')) return render()
    localizeSite()
    root.querySelector('#query')?.oninput()
    if (viewer) {
      const url = new URL(viewer.src)
      url.searchParams.set('lang', language)
      if (welcomed) url.searchParams.set('intro', 'off')
      viewer.src = url.href
    }
  }
  if (e.target.form?.id === 'new') {
    if(e.target.name==='resolution')e.target.form.dataset.chosen='1'
    updateEditor(e.target.form)
  }
})
root.addEventListener('submit', async (e) => {
  e.preventDefault()
  const form = e.target
  if (!form.dataset.api) return
  if (
    form.dataset.api === 'delete-account' &&
    !confirm(tr('Delete your account and every world? This cannot be undone.'))
  )
    return
  const values = Object.fromEntries(new FormData(form)),
    btn = form.querySelector('button')
  btn.disabled = true
  try {
    if (form.id === 'new') {
      const { title, seed, years, zone, geo, supply, innovation } = values
      const { id } = await api('worlds', {
        title,
        resolution:values.resolution,
        mode:form.elements.mode.value,
        seed: +seed,
        years: +years,
        zone,
        geo,
        supply,
        innovation: !!innovation,
        living: !!values.living,
        magic: !!values.magic,
        nutrition: !!values.nutrition,
        households: values.households,
        ...(values.resolution==='seasonal'?{innovation:false,living:false,magic:false,nutrition:true,households:'generations'}:{}),
        camps: camps(form),
      })
      location.hash = 'world/' + id
    } else {
      const { user: who } = await api(form.dataset.api, values)
      user = who
      location.hash = who
        ? location.hash === '#register-match'
          ? 'match'
          : location.hash === '#match' || location.hash === '#new'
            ? location.hash.slice(1)
            : 'worlds'
        : 'home'
      await render()
    }
  } catch (e) {
    error(e)
  } finally {
    btn.disabled = false
  }
})
root.addEventListener('click', async (e) => {
  const action = e.target.dataset.action
  if (!action) return
  try {
    if (action === 'expand') return await document.querySelector('iframe').requestFullscreen()
    if (action === 'logout') {
      await api('logout', {})
      user = null
      location.hash = 'home'
      return
    }
    if (!active) return
    if (action === 'csv') {
      const game=active
      const fields = Object.keys(metrics).filter((k) => game.series.some((pair) => k in pair[0]))
      const lines=[['quarter','lane','resolution','seed','release',...fields].join(',')]
      function add(pair,i){
        pair.forEach((l,j)=>lines.push([i,j?'bot':'player',game.config.resolution||'hourly',game.config.seed,game.release,...fields.map(k=>l[k])].join(',')))
      }
      if(game.report){
        for(let after=-1;after<game.elapsed;){
          const page=await api('worlds/'+game.id+'/census?after='+after)
          if(!page.length)throw Error('Missing census')
          for(const [i,pair] of page)if(i<=game.elapsed)add(pair,i)
          after=page.at(-1)[0]
        }
      }else game.series.forEach(add)
      const a = document.createElement('a')
      a.href = URL.createObjectURL(
        new Blob([lines.join('\n')], { type: 'text/csv' }),
      )
      a.download = 'evosim-' + game.id + '.csv'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
      return
    }
    if (action === 'delete' && !confirm(tr('Delete this world and both its history and checkpoint?')))
      return
    await api('worlds/' + active.id + '/' + action, {})
    if (action === 'delete') location.hash = 'worlds'
    else await render()
  } catch (err) {
    error(err)
  }
})
addEventListener('hashchange', () => render())
addEventListener('pageshow', (e) => {
  if (e.persisted) render()
})
render()
