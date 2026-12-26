import { raceTitle } from './racePanel.js'
import { translate as tr, bindLabels, languagePicker } from './i18n.js'
import { html, nameLimit, campName } from './names.js'
import { globe, rotate } from './globe.js'
import { layoutFor, zoneAt, coordinates, localPoint, formatPoint, terrainFor } from './earth.js'
import { defaults, issue, nearest, suggest, randomSetup } from './placement.js'
import { height, clamp, dist, gridFor } from './island.js'
import { initialSites, settlement } from './settlements.js'
import { defaultSetup, zones, geographies, supplies, validateSetup } from './scenarios.js'
import { icon, logo } from './icons.js'
const names = initialSites.map((s, i) => settlement(i, s, null, 0, 8).name)
import { populations, colors } from './ancestry.js'
export const householdPresets = {
  local: 'Nursing and camp visits',
  open: 'Camp visits and outside arrivals',
  family: 'Camp visits and shared travel food',
  packed: 'Camp visits and packed child meals',
  protected: 'Child meals and foster care',
  shared: 'Shared childcare',
  generations: 'Three generations',
  nuclear: 'Parents and children',
}
const maps = new Map()
// Read the actual height function without switching the active world's path map.
export function terrainMap(setup) {
  const layout = layoutFor(setup)
  const key = layout + setup.zone
  if (!maps.has(key)) {
    const cols = 420,
      rows = 312,
      pixels = new Float32Array(cols * rows)
    const colors =
      setup.zone === 'subarctic'
        ? [
            [126, 151, 117],
            [107, 135, 125],
            [174, 185, 172],
          ]
        : setup.zone === 'tropics'
          ? [
              [104, 162, 100],
              [52, 133, 98],
              [77, 106, 82],
            ]
          : [
              [156, 173, 104],
              [99, 149, 98],
              [72, 110, 87],
            ]
    for (let z = 0; z < rows; z++)
      for (let x = 0; x < cols; x++)
        pixels[z * cols + x] = height((x - cols / 2) / 1.5, (z - rows / 2) / 1.5, layout)
    const mask = setup.geo === 'earth' ? terrainFor(layout).mask : null
    const img = new ImageData(cols, rows)
    for (let i = 0; i < pixels.length; i++) {
      const bank = mask?.[Math.round(Math.floor(i / cols) / 1.5) * 281 + Math.round((i % cols) / 1.5)]
      const h = bank >= 2 ? -0.8 : pixels[i],
        light = clamp(1 + 0.25 * (h - (pixels[i - cols - 1] ?? h)), 0.6, 1.42)
      const color =
        h < 0
          ? [14 + clamp(1 + h / 5) * 17, 51 + clamp(1 + h / 5) * 94, 68 + clamp(1 + h / 5) * 90]
          : h < 0.62
            ? [232, 209, 152]
            : h > 11
              ? [229, 231, 214]
              : h > 6
                ? [139, 133, 109]
                : colors[h < 2 ? 0 : h < 3 ? 1 : 2]
      for (let j = 0; j < 3; j++) img.data[4 * i + j] = color[j] * (h < 0 ? 1 : light)
      img.data[4 * i + 3] = 255
    }
    const layer = document.createElement('canvas')
    layer.width = cols
    layer.height = rows
    layer.getContext('2d').putImageData(img, 0, 0)
    if (maps.size >= 6) maps.delete(maps.keys().next().value)
    maps.set(key, layer)
  }
  return maps.get(key)
}
function paint(canvas, setup, selected) {
  const ctx = canvas.getContext('2d')
  ctx.drawImage(terrainMap(setup), 0, 0, 840, 624)
  ctx.save()
  ctx.translate(420, 312)
  ctx.lineWidth = 4
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 22px system-ui'
  const positions = setup.sites ?? defaults(setup)
  for (const [i, b] of setup.bands.entries()) {
    const pos = positions[i]
    if (!pos) continue
    const { x, z } = pos
    if (i === selected) {
      ctx.beginPath()
      ctx.arc(3 * x, 3 * z, 28, 0, Math.PI * 2)
      ctx.strokeStyle = '#fff9de'
      ctx.stroke()
    }
    ctx.fillStyle = colors[b.kind]
    ctx.strokeStyle = '#112531'
    ctx.beginPath()
    ctx.arc(3 * x, 3 * z, 21, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#13222b'
    ctx.fillText(String(i + 1), 3 * x, 3 * z)
  }
  ctx.restore()
}
const presets = [
  ['Lower Danube', 45.15, 28.5],
  ['Nile valley', 26.1, 32.4],
  ['Amazon', -3.1, -60],
  ['Siberia', 62, 129.7],
  ['Tenerife', 28.3, -16.55],
  ['Rift Valley', -0.8, 36.3],
]
export function builder(start, undo, lab, race) {
  const el = document.body.appendChild(document.createElement('dialog'))
  el.id = 'wizard'
  el.setAttribute('aria-labelledby', 'stepTitle')
  const q = (s) => el.querySelector(s)
  let setup, seed, rules, page, fresh, challenge, living = false, magic = true
  let active, zoom, atlas, region, canUndo, message
  const labels = ['World', 'Camps', 'Launch']
  const earth = () => setup.geo === 'earth'
  const overview = () => earth() && page === 0 && atlas
  const points = () => setup.sites ?? defaults(setup)
  const label = (i) => campName(setup.bands[i].name ?? '') || names[i]
  const title = () =>
    earth() ? tr('Earth') + ' · ' + formatPoint(region) : tr(geographies[setup.geo][0])
  function chooseRegion(r) {
    region = r
    setup.geo = 'earth'
    setup.region = r
    setup.zone = zoneAt(r.lat)
    setup.sites = suggest(setup, [], undefined, true)
    message = ''
    render()
  }
  function changeZoom(factor) {
    zoom = clamp(zoom * factor, 1, 64)
    render()
  }
  function location() {
    return `<div class="earthInputs">
    <label>Latitude<input aria-label="Latitude" id="lat" type="number" step="any" min="-84" max="84" required value="${region.lat}"></label>
    <label>Longitude<input aria-label="Longitude" id="lon" type="number" step="any" min="-180" max="180" required value="${region.lon}"></label>
    <label>Width<select id="widthKm">${opts(
      [70, 140, 280].map((n) => [n, tr('{0} km', n)]),
      region.km,
    )}</select></label>
    </div><div class="seedRow regionPick"><select id="locations" aria-label="Jump to"><option selected disabled>Jump to a region…</option>${opts(
      presets.map(([n], i) => [i, n]),
      -1,
    )}</select><button data-step="locate">Go</button></div>
    <p>${tr(zones[setup.zone].name)} · ${atlas ? tr('Drag to rotate, tap to center or enter coordinates.') : tr('The selected window has closed borders.')} ${tr('Modern terrain from NOAA and Natural Earth.')}</p>`
  }
  function place(p) {
    const why = issue(layoutFor(setup), points(), active, p)
    if (why) {
      q('#feedback').textContent = tr(why)
      return false
    }
    const sites = points()
    sites[active] = p
    setup.sites = sites
    message = ''
    render()
    return true
  }
  function details() {
    const p = points()[active]
    if (!p) return '<p>Select a larger area or fewer camps.</p>'
    const s = nearest(layoutFor(setup), p)
    const coords = earth() ? coordinates(region, p.x, p.z) : { lat: p.x, lon: p.z }
    return `<div class="pinRow"><strong id="pinName" translate="no">${html(label(active))}</strong>
    <input id="pinA" aria-label="${earth() ? tr('Camp latitude') : tr('Camp X')}" type="number" step="${earth() ? 'any' : '1'}" value="${+coords.lat.toFixed(5)}" required>
    <input id="pinB" aria-label="${earth() ? tr('Camp longitude') : tr('Camp Z')}" type="number" step="${earth() ? 'any' : '1'}" value="${+coords.lon.toFixed(5)}" required>
    <button data-step="place">Place</button></div>
    <p>${tr('Click a camp number, then tap the map or enter {0}. {1}', tr(earth() ? 'latitude and longitude' : 'X and Z'), s ? tr('Nearest bank') + ' · ' + tr('{0} cells.', Math.round(dist(p, s))) : tr('No mapped fresh water.'))}</p>`
  }
  const choices = (key, items) =>
    '<div class="picks">' +
    Object.entries(items)
      .map(
        ([v, n]) =>
          `<button data-pick="${key}" value="${v}" aria-pressed="${setup[key] === v}">${n[0]}${n[1] ? '<small>' + n[1] + '</small>' : ''}</button>`,
      )
      .join('') +
    '</div>'
  const opts = (items, v) =>
    items
      .map(([k, label]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${label}</option>`)
      .join('')
  const group = () =>
    setup.bands
      .map(
        (b, i) =>
          `<div class="band"><div class="nameSlot"><button data-camp="${i}" aria-label="${tr('Position camp {0}', i + 1)}" aria-pressed="${i === active}"><span><b class="kind${b.kind}">${i + 1}</b></span></button><input type="text" data-name="${i}" aria-label="${tr('Camp {0} name', i + 1)}" maxlength="${nameLimit}" value="${html(b.name ?? '')}" placeholder="${names[i]}" autocomplete="off" dir="auto"></div><select data-kind="${i}" aria-label="${tr('Camp {0} population', i + 1)}">${opts(
            populations.map((s, j) => [j, s]),
            b.kind,
          )}</select><input type="number" aria-label="${tr('Camp {0} people', i + 1)}" data-size="${i}" required min="4" max="30" value="${b.size}"></div>`,
      )
      .join('')
  function fields() {
    if (page === 0)
      return (
        `<div class="picks modes"><button data-step="island" aria-pressed="${!earth()}">Island</button><button data-step="earth" aria-pressed="${earth()}">Earth</button><button data-step="random" title="Start a random world immediately">Random</button></div>` +
        `<label class="magicSwitch"><input type="checkbox" role="switch" id="magic" ${magic ? 'checked' : ''}>
          <span><b>Magic</b><small>Crystals store sunlight. Inherited sensitivity determines who can release sparks, light or heat.</small></span></label>` +
        (earth()
          ? location()
          : '<h3>Geography</h3>' +
            choices(
              'geo',
              Object.fromEntries(Object.entries(geographies).map(([k, v]) => [k, [v[0]]])),
            ) +
            '<p>' +
            geographies[setup.geo][1] +
            '</p><h3>Latitude</h3>' +
            choices(
              'zone',
              Object.fromEntries(Object.entries(zones).map(([k, v]) => [k, [v.name, v.latitude]])),
            )) +
        '<h3>Resource abundance</h3>' +
        choices(
          'supply',
          Object.fromEntries(
            Object.entries(supplies).map(([k, v]) => [k, [v[0], Math.round(v[1] * 100) + '%']]),
          ),
        ) +
        (canUndo
          ? '<button class="restoreWorld" data-step="undo">↶ Return to previous world</button>'
          : '<p>Random starts immediately. Reopen setup to edit the result.</p>') +
        '<button class="labLaunch" data-step="lab"><b>Field lab</b> Follow a family across camps ' +
        icon('arrow', 16) +
        '</button>'
      )
    if (page === 1)
      return (
        '<div class="bandCount"><label for="numberBands">Starting camps</label><select id="numberBands">' +
        opts(
          [1, 2, 3, 4, 5, 6].map((n) => [n, n]),
          setup.bands.length,
        ) +
        '</select></div><div class="band captions"><span>Camp name</span><span>Population</span><span>People</span></div>' +
        group() +
        details() +
        (earth() || setup.bands.some((b) => b.kind === 2)
          ? '<p>All groups share the starting skills. This is an experimental meeting of populations.</p>'
          : '')
      )
    return (
      '<h3>World seed</h3><div class="seedRow"><input id="worldSeed" aria-label="World seed" type="number" min="0" max="4294967295" required value="' +
      seed +
      '"><button data-step="roll">Randomize</button></div>' +
      '<p>' +
      tr('A seed is a number that lets you repeat a run with the same settings.') +
      '</p>' +
      (challenge ? '' : '<label class="magicSwitch"><input type="checkbox" role="switch" id="living" '+(living?'checked':'')+'><span><b>Living world</b><small>Personal experience and camp priorities influence close decisions.</small></span></label>') +
      '<h3>Play mode</h3><select id="playMode" aria-label="Play mode">' +
      opts(
        [
          ['sandbox', tr('Sandbox · Free A/B experiments')],
          ['challenge', tr('Challenge · 10 crystals')],
        ],
        challenge ? 'challenge' : 'sandbox',
      ) +
      '</select>' +
      (challenge
        ? '<p>Start with ◆ 10 and save up to ◆ 20. Open a person for a lesson or first aid and a camp for ashfall. Decisions survive reloads.</p>'
        : '') +
      '<h3>Rules</h3><select aria-label="Rules" id="ruleSet">' +
      opts(
        [
          ['forager', tr('Foragers · Demography')],
          ['wildlands', tr('Wolf territories and prey')],
          ...Object.entries(householdPresets).map(([id, title]) => [id, tr(title)]),
          ['herds', tr('Herds and wolves')],
          ['spatial', tr('Foraging routes')],
          ['linked', tr('Connected camps')],
          ['valley', tr('Wooded valleys')],
          ['regional', tr('Seasonal camps')],
          ['annual', tr('Foragers · 365 days')],
          ['calibrated', tr('Foragers · Field data')],
          ['calories', tr('Foragers · Calories')],
          ['wildlife', tr('Foragers · Food web')],
          ['packs', tr('Foragers · Wolf packs')],
          ['combined', tr('Foragers + inventions')],
          ['standard', tr('Standard island')],
          ['control', tr('Matched weather · Control')],
          ['trial', tr('Matched weather · Field trial')],
        ],
        rules,
      ) +
      '</select>' +
      '<p>' +
      {
        forager: tr(
          'Explore survival by age, family size and 26 inherited traits. Compare results with recorded populations in Evolution (E).',
        ),
        local: tr('Test nursing, child priority and visits between camps on a closed island.'),
        open: tr('Allow up to six adults from outside the island to settle with camps that can support them.'),
        family: tr('Caregivers share travel rations with young children and try to return when they get hungry.'),
        generations: tr('Children live with parents, grandparents and unrelated adults. Nearby helpers can share care.'),
        nuclear: tr('Same ages and childcare as Three generations. Elders start unrelated to the families.'),
        shared: tr('Nearby relatives and other helpers can nurse, watch and teach children. Only lactating adults can share milk.'),
        protected: tr('An orphan can stay with a nearby caregiver and share food at their camp.'),
        packed: tr('Children aged six months to three years can take a meal from surplus camp stores.'),
        wildlands: tr('Wolves adjust their patrols and hunt separately. Young deer and boar leave to find new homes.'),
        herds: tr('Deer remember pastures. Watch for warning signals and see where wolves catch their prey.'),
        spatial: tr('People remember food patches and weigh the trip home. Wolves patrol and revisit kills.'),
        linked: tr('Camp visits, family ties and hourly energy use in wolf packs.'),
        valley: tr('Connected camps with twice the herd habitat and active searches for browse.'),
        regional: tr('A 365-day year with mobile camps, food caches and conflict resolution.'),
        annual: tr('A full year with tracking, group hunts, food preservation and wolf families.'),
        calibrated: tr('Uses measured adult energy costs and prey mass. Temperate islands also model forest yields and local prey density.'),
        calories: tr('Track calories, local diets and wolf territories. Includes seasonal deer, inventions and learned food preferences.'),
        wildlife: tr('Experimental. Follow seasonal deer migrations and wolf chases. Track what reaches camp. Includes inventions.'),
        packs: tr(
          'Experimental. Wolves hunt together and share kills. Track shared prey and meat taken at carcasses under Resources.',
        ),
        combined: tr(
          'People combine materials, replace worn tools and pass on techniques through practice.',
        ),
        standard: tr(
          'Repeat the original island experiment with 26 inherited traits and the earlier survival rules.',
        ),
        control: tr('Keep weather independent of decisions for a paired comparison.'),
        trial: tr(
          'Use matched weather with terrain costs, pregnancy, feeding transfers and local soil depletion.',
        ),
      }[rules] +
      '</p>' +
      (Object.hasOwn(householdPresets,rules) || ['forager', 'combined', 'packs', 'wildlife', 'calories', 'calibrated','annual','regional','wildlands','herds','spatial','linked','valley'].includes(rules)
        ? '<p>' + tr('Work model · Men start with more spear practice on average, women with more gathering practice. Strength, pregnancy and infant care influence risky hunts. This is a hypothesis.') + '</p>'
        : '') +
      '<div class="review">' +
      tr(magic ? 'Magic on' : 'Magic off') + ' · ' +
      title() +
      ' · ' +
      tr(zones[setup.zone].name) +
      ' · ' +
      tr(supplies[setup.supply][0]) +
      ' ' +
      tr('resources') +
      '<br>' +
      setup.bands.map((b, i) => html(label(i)) + ' (' + b.size + ')').join(' · ') +
      '</div><p>' +
      (fresh
        ? tr('Start on the first morning.')
        : tr('Starting replaces the current autosave. Your manual snapshots stay available.')) +
      '</p>'
    )
  }
  function preview() {
    const totals = [0, 0, 0]
    for (const b of setup.bands) totals[b.kind] += b.size
    q('#founderTotals').innerHTML = totals
      .map(
        (n, i) =>
          '<span class="kind' +
          i +
          '">' +
          icon('camp' + i, 19) +
          tr(populations[i]) +
          ' <b>' +
          n +
          '</b></span>',
      )
      .join('')
    q('#mapCaption').textContent =
      tr('{0} camps', setup.bands.length) + ' · ' + tr('{0} people', totals[0] + totals[1] + totals[2])
    const canvas = q('canvas')
    if (overview()) {
      globe(canvas, region, zoom)
      rotate(canvas, region, zoom, chooseRegion, changeZoom)
    } else paint(canvas, setup, page === 1 ? active : -1)
    if (page === 1)
      canvas.onclick = (e) => {
        if (!valid()) return
        const box = canvas.getBoundingClientRect()
        const p = {
          x: Math.round(((e.clientX - box.left) * 280) / box.width - 140),
          z: Math.round(((e.clientY - box.top) * 208) / box.height - 104),
        }
        const target = points().findIndex((s, i) => i !== active && dist(p, s) < 8)
        if (target >= 0) {
          active = target
          render()
        } else place(p)
      }
  }
  function render() {
    const enough = points().length === setup.bands.length
    const noWater = earth() && !gridFor(layoutFor(setup)).water.length
    el.classList.toggle('placing', page === 1)
    el.classList.toggle('earth', earth())
    el.innerHTML = `<div class="atlas">${languagePicker()}<div class="atlasHead">${logo}<span>GENESIS<small>World setup</small></span></div>
      <div class="relief"><canvas width="840" height="624" aria-label="${overview() ? tr('Rotate Earth') : tr('Terrain and starting camps')}"></canvas><span>N ↑</span></div>
      ${earth() && page === 0 ? `<div class="mapActions">${atlas ? '<button data-step="out" aria-label="Zoom out">−</button><button data-step="in" aria-label="Zoom in">+</button>' : ''}<button data-step="toggle">${atlas ? tr('View terrain') : tr('Show globe')}</button></div>` : ''}
      <div id="mapCaption"></div><div id="founderTotals"></div></div>
      <div class="setupForm"><div class="steps">${labels.map((v, i) => `<button aria-current="${page === i ? 'step' : 'false'}" data-step="${i}">0${i + 1} ${tr(v)}</button>`).join('')}<button data-step="cancel" aria-label="Cancel">${icon('close', 18)}</button></div>
      <div class="stepBody">${page === 0 ? `<button data-step="race">${icon('fire', 18)} ${raceTitle()} · ${tr('Play against the bot')} ${icon('arrow', 16)}</button>${fresh ? '<button data-step="fateQuick">◆ ' + tr('Fate · 10 crystals') + '</button>' : ''}` : ''}<h2 id="stepTitle">${[earth() ? tr('Find a territory') : tr('Shape the island'), tr('Place the camps'), tr('Start a new world')][page]}</h2>${fields()}
      <div id="feedback" role="status">${message || (!enough ? tr('Room for {0} camps. Choose a different area or fewer camps.', points().length) : noWater ? tr('No mapped fresh water. People may die of thirst.') : '')}</div></div>
      <div class="setupFoot">${page ? '<button data-step="back">Back</button>' : fresh ? '<button data-step="quick">Quick start</button>' : '<button data-step="cancel">Cancel</button>'}<button class="launch" data-step="next">${page === 2 ? tr('Start simulation') : page === 1 ? tr('Review') : tr('Choose camps')} ${icon('arrow', 18)}</button></div></div>`
    bindLabels(el)
    preview()
  }
  function valid() {
    return [...el.querySelectorAll('input')].every((i) => i.reportValidity())
  }
  el.oninput = (e) => {
    const t = e.target
    if (!t.validity.valid) return
    if (t.dataset.name != null) {
      const index = +t.dataset.name
      setup.bands[index].name = t.value
      if (index === active && q('#pinName')) q('#pinName').textContent = label(index)
    }
    if (t.dataset.size != null) {
      setup.bands[+t.dataset.size].size = t.valueAsNumber
      preview()
    }
    if (t.id === 'worldSeed') seed = t.valueAsNumber
  }
  el.onchange = (e) => {
    const t = e.target
    if (t.matches('[data-language]')) return
    if (t.id === 'living') { living=t.checked; return }
    if (t.id === 'magic') {
      magic = t.checked
      return
    }
    if (t.id === 'locations') {
      const [, lat, lon] = presets[+t.value]
      return chooseRegion({ lat, lon, km: region.km })
    }
    if (t.id === 'widthKm' && valid())
      return chooseRegion({
        lat: q('#lat').valueAsNumber,
        lon: q('#lon').valueAsNumber,
        km: +t.value,
      })
    if (t.tagName === 'SELECT' && !valid()) {
      t.value = t.querySelector('option[selected]')?.value ?? ''
      return
    }
    if (t.id === 'numberBands') {
      setup.bands = defaultSetup()
        .bands.slice(0, +t.value)
        .map((b, i) => setup.bands[i] ?? b)
      if (setup.sites) setup.sites = suggest(setup, setup.sites, undefined, true)
      active = Math.min(active, setup.bands.length - 1)
    } else if (t.dataset.kind != null) setup.bands[+t.dataset.kind].kind = +t.value
    else if (t.id === 'playMode') challenge = t.value === 'challenge'
    else if (t.id === 'ruleSet') rules = t.value
    else return
    render()
  }
  function startFate() {
    if (start(validateSetup(defaultSetup()), 6648, 'combined', false, true, true, magic) !== false) el.close()
  }
  el.onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    const action = b.dataset.step
    if (action === 'cancel') {
      el.close()
      return
    }
    if (action === 'roll') {
      seed = Math.floor(Math.random() * 1000000)
      render()
      return
    }
    if (action === 'undo') {
      el.close()
      undo()
      return
    }
    if (action === 'fateQuick') {
      startFate()
      return
    }
    if (action === 'race') {
      el.close()
      race(() => el.showModal())
      return
    }
    if (action === 'lab') {
      el.close()
      lab()
      return
    }
    if (action === 'random') {
      const id = crypto.getRandomValues(new Uint32Array(1))[0]
      start(randomSetup(id), id, 'generations', true, false, false, magic, true)
      el.close()
      return
    }
    message = ''
    if (action === 'earth' && !earth()) {
      atlas = true
      return chooseRegion(region)
    }
    if (action === 'island' && earth()) {
      setup.geo = 'rivers'
      delete setup.region
      delete setup.sites
      return render()
    }
    if (!valid()) return
    if (earth() && page === 0) {
      const lat = q('#lat').valueAsNumber,
        lon = q('#lon').valueAsNumber,
        km = +q('#widthKm').value
      if (lat !== region.lat || lon !== region.lon || km !== region.km) chooseRegion({ lat, lon, km })
      if (action === 'locate') {
        atlas = false
        return render()
      }
      if (action === 'in' || action === 'out') return changeZoom(action === 'in' ? 2 : 0.5)
      if (action === 'toggle') {
        atlas = !atlas
        return render()
      }
    }
    if (action === 'earth' || action === 'island') return
    if (page === 1 && q('#pinA') && (action === 'place' || ['next', '2'].includes(action))) {
      const x = q('#pinA').valueAsNumber,
        z = q('#pinB').valueAsNumber
      if (earth() && (Math.abs(x) > 90 || Math.abs(z) > 180)) {
        q('#feedback').textContent = tr('Enter valid latitude and longitude.')
        return
      }
      const p = earth() ? localPoint(region, x, z) : { x, z }
      if ((action === 'place' || dist(points()[active], p) > 0) && !place(p)) return
      if (action === 'place') return
    }
    if (b.dataset.camp != null) {
      active = +b.dataset.camp
      return render()
    }
    if (b.dataset.pick) {
      if (b.dataset.pick === 'geo' && setup.geo !== b.value) delete setup.sites
      setup[b.dataset.pick] = b.value
    } else if (
      points().length !== setup.bands.length &&
      (action === 'quick' || action === '2' || (action === 'next' && page !== 0))
    )
      return
    else if (action === 'quick' || (action === 'next' && page === 2)) {
      if (['generations', 'nuclear'].includes(rules) && setup.bands.some(b => b.size < 5)) {
        q('#feedback').textContent = tr('Family starts need at least five people per camp.')
        return
      }
      if (start(validateSetup(setup), seed, rules, false, challenge, action === 'quick', magic, living) === false)
        return
      el.close()
      return
    } else if (action === 'back') page--
    else if (action === 'next') page++
    else page = Number(action)
    render()
    el.scrollTop = 0
  }
  return {
    startFate,
    get open() {
      return el.open
    },
    relabel() {
      if (!el.open) return
      const top = el.scrollTop
      const inputs = [...el.querySelectorAll('input')].map((i) => i.value)
      render()
      el.querySelectorAll('input').forEach((i, j) => {
        i.value = inputs[j]
      })
      q('[data-language]').focus({ preventScroll: true })
      el.scrollTop = top
    },
    show(w, first = false, previous = false) {
      canUndo = previous
      region = w.setup?.region ? { ...w.setup.region } : { lat: 45.15, lon: 28.5, km: 140 }
      message = ''
      active = 0
      zoom = 1
      atlas = true
      fresh = first
      magic = first || !!w.magic
      challenge = false
      living = !first && !!w.living
      setup = structuredClone(w.setup ?? defaultSetup())
      seed = w.origin
      rules = !first && Object.hasOwn(householdPresets, w.households?.profile) ? w.households.profile : first ? 'generations' : w.dynamics ? 'wildlands' : w.herds ? 'herds' : w.access ? 'spatial' : w.links ? (w.links.mode==='valley'?'valley':'linked') : w.region ? 'regional' : w.cycle ? 'annual' : w.calibration ? 'calibrated' : w.nutrition ? 'calories' : w.foodWeb ? 'wildlife' : w.packs
        ? 'packs'
        : w.innovation
          ? 'combined'
          : w.demography
            ? 'forager'
            : w.field
              ? 'trial'
              : w.climate
                ? 'control'
                : 'standard'
      page = 0
      render()
      el.showModal()
    },
  }
}
