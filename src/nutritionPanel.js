import { patrolRadius } from './dynamics.js'
import { fieldRates } from './access.js'
import { language, translate as tr } from './i18n.js'
import { html } from './names.js'
import { gridFor, bounds } from './island.js'
import { layoutFor } from './earth.js'
import { fieldMeatKcal, wolfReference, berryLoad, nutLoad } from './calibration.js'
import { cached } from './seasons.js'
import { totalKcal } from './nutrition.js'
import { scentLife } from './territory.js'
import { yearHours } from './species.js'
import { mouseCount } from './woodMice.js'

const number = (n) => Math.round(n).toLocaleString('en-US')
export const kcal = (n) => number(n) + ' kcal'
const row = (label, n) => '<div class="line"><span>' + label + '</span><b>' + n + '</b></div>'
const work = (i) => tr(['Foraging', 'Hunting', 'Fishing'][i] ?? 'Mixed strategy')
const food = (i) => tr(['Plant foods', 'Game meat', 'Fish catch'][i])
const colors = ['#92d597', '#f4ac81', '#81ccf4']
function shares(data) {
  const sum = totalKcal(data)
  if (!sum) return ''
  return (
    '<div class="dietBar">' +
    data
      .map((v, i) => '<i style="background:' + colors[i] + ';width:' + (v / sum) * 100 + '%"></i>')
      .join('') +
    '</div>' +
    '<div class="dietLegend">' +
    data
      .map(
        (v, i) =>
          '<span style="color:' +
          colors[i] +
          '">' +
          food(i) +
          ' ' +
          ((v / sum) * 100).toFixed(1) +
          '%</span>',
      )
      .join('') +
    '</div>'
  )
}

export function campDiet(c) {
  const d = c.diet
  return (
    '<div class="campDiet">' +
    row(tr('Current focus'), work(d.focus)) +
    row(tr('In storage'), kcal(totalKcal(d.stock))) +
    shares(d.eaten) +
    row(tr('Eaten since founding'), kcal(totalKcal(d.eaten))) +
    row(tr('Energy spent'), kcal(d.expense)) +
    row(tr('Food spoiled or wasted'), kcal(totalKcal(d.waste) + d.spill)) +
    '<p>' +
    tr('Recent returns per hour of work') +
    '</p>' +
    d.hours.map((hours, i) => row(work(i), hours >= 1 ? kcal(d.returns[i] / hours) : '—')).join('') +
    '</div>'
  )
}

const maps = new WeakMap()
function island(w) {
  const grid = gridFor(layoutFor(w.setup))
  if (maps.has(grid)) return maps.get(grid)
  let path = ''
  const step = 2
  for (let z = -bounds.z; z < bounds.z; z += step) {
    let start
    for (let x = -bounds.x; x <= bounds.x; x += step) {
      const land = x < bounds.x && grid.dry[(z + bounds.z) * (2 * bounds.x + 1) + x + bounds.x]
      if (land && start == null) start = x
      if (!land && start != null) {
        path += 'M' + start + ' ' + z + 'H' + x + 'v' + step + 'H' + start + 'Z'
        start = null
      }
    }
  }
  maps.set(grid, path)
  return path
}
export function territories(w, { btn, sub, para }) {
  const wolves = w.animals.filter((a) => a.kind === 7 && !a.dead)
  let shapes = '<path fill="#2c5146" d="' + island(w) + '"/>'
  if (w.region) {
    for (const m of w.movements.slice(-40)) {
      if (m.kind !== 'seasonal' || w.time - m.at > 24 * 92) continue
      shapes +=
        '<line class="campMove" x1="' +
        Number(m.origin.x) +
        '" y1="' +
        Number(m.origin.z) +
        '" x2="' +
        Number(m.destination.x) +
        '" y2="' +
        Number(m.destination.z) +
        '" stroke="#ffe2a5" stroke-dasharray="2 2" opacity=".8"/>'
    }
    for (const a of w.region.caches) {
      if (totalKcal(a.stock))
        shapes +=
          '<circle class="cache" cx="' +
          Number(a.x) +
          '" cy="' +
          Number(a.z) +
          '" r="4.3" stroke="#bcebdd" fill="none" stroke-width="1.2"/>'
    }
  }
  for (const c of w.tribes)
    if (c.size) shapes += '<path d="M' + c.x + ' ' + (c.z - 3) + 'l3 6h-6Z" fill="#ffe2a5"/>'
  let buttons = ''
  for (const [id, r] of Object.entries(w.ranges.packs)) {
    const group = wolves.filter((a) => a.pack === +id)
    const color = +id % 2 ? '#f89978' : '#80dff3'
    for (const m of r.trail) {
      const weight = 1 - (w.time - m.at) / scentLife
      if (weight > 0)
        shapes +=
          '<circle fill="' +
          color +
          '" opacity="' +
          weight * 0.32 +
          '" cx="' +
          m.x +
          '" cy="' +
          m.z +
          '" r="14"/>'
    }
    if (!group.length) continue
    if (w.dynamics && r.area)
      shapes += '<circle fill="none" stroke="'+color+'" opacity=".65" stroke-dasharray="4 3" cx="'+
        Number(r.center.x)+'" cy="'+Number(r.center.z)+'" r="'+patrolRadius(w,r,true)+'"/>'
    shapes +=
      '<circle stroke="' +
      color +
      '" fill="none" stroke-dasharray="2 2" cx="' +
      r.center.x +
      '" cy="' +
      r.center.z +
      '" r="6"/>'
    for (const a of group)
      shapes +=
        '<circle fill="' +
        color +
        '" stroke="#0d181b" stroke-width=".6" cx="' +
        a.x +
        '" cy="' +
        a.z +
        '" r="2.4"/>'
    const subject = group.find((a) => a.adult(w.time)) ?? group[0]
    const title = tr('Pack') + ' ' + (+id + 1) + ' · ' + group.length
    const area = w.dynamics && r.area ? ' · '+Math.round(r.area)+' km²' : ''
    buttons +=
      '<button class="wide" data-a="animal:' +
      subject.uid +
      '" style="color:' +
      color +
      '">' +
      title + area +
      ' ↗</button>'
  }
  return (
    sub(tr('Wolf territories')) +
    '<svg class="scentMap" viewBox="-140 -104 280 208" role="img" aria-label="' +
    tr('Wolf territories') +
    '">' +
    shapes +
    '</svg>' +
    para(tr('Triangles mark camps. Dots show wolves. Fading patches show scent left over four days.')) +
    (w.region ? para(tr('Rings show food caches. Dashed lines link recent camp locations.')) : '') +
    (w.dynamics && wolves.length
      ? para(tr('Dashed circles show search areas. Actual paths follow the terrain.')) +
        btn('watchWild:scout', tr('Follow a lone hunter'), tr('Follow a lone hunter'), 'wide')
      : '') +
    (w.dynamics && w.animals.some(a => a.kind < 2 && !a.dead)
      ? btn('watchWild:disperse', tr('Follow a young disperser'), tr('Follow a young disperser'), 'wide')
      : '') +
    (w.herds && wolves.length
      ? btn('watchWild:alarm', tr('Follow a herd alarm'), tr('Follow a herd alarm'), 'wide')
      : '') +
    (w.links?.visits
      ? btn('watchVisit', tr('Follow the next visitor'), tr('Follow the next visitor'), 'wide')
      : '') +
    (w.region?.mobile || w.seasonalMoves
      ? btn('watchMove', tr('Follow the next camp move'), tr('Follow the next camp move'), 'wide')
      : '') +
    (buttons || para(tr('Locally extinct'))) +
    row(tr('Patrol routes started'), w.ranges.patrols) +
    row(tr('Retreats from rival scent'), w.ranges.turns) +
    (wolves.length ? btn('watchWild:wolf', tr('Wolf chase'), tr('Wolf chase'), 'wide') : '')
  )
}

export function islandArmTitle(w, seasonalCopy = false) {
  if(w.adaptation){
    const labels={AJ:'Hunting pressure',AJview:'Prey detection',AJmemory:'Herd memory',
      AJchoice:'Prey selection',AJdiet:'Diet switching',AJpack:'Pack response'}
    return w.limits.adaptation+' · '+tr(labels[w.limits.adaptation])
  }
  if(w.habitat){
    const labels={AH:'Herds and habitat',AHherd:'Herd recruitment',AHmove:'Seasonal feeding grounds',
      AHflora:'Wild plant yields',AHstore:'Meat preservation',AHspace:'Competing hunters'}
    return w.limits.habitat+' · '+tr(labels[w.limits.habitat])
  }
  if(w.chain){
    const labels={AG:'From hunt to hearth',AGyield:'Field dressing',AGhaul:'Shared transport',
      AGdiet:'Diet balance',AGwolf:'Wolf meal capacity',AGaid:'Emergency food aid'}
    return w.limits.chain+' · '+tr(labels[w.limits.chain])
  }
  if(w.trophic){
    const labels={AF:'Island food webs',AFcache:'Perishable stores',AFherd:'Deer forage',
      AFpressure:'Hunting pressure',AFprey:'Alternative prey',AFdiet:'Diet switching'}
    return w.limits.foodWeb+' · '+tr(labels[w.limits.foodWeb])
  }
  if(w.limits){
    const labels={travel:'Wolf travel',hunt:'Selective hunting',fish:'River fishing',
      store:'Food stores',child:'Child meals',care:'Nursing help'}
    const active=Object.keys(labels).filter(k=>w.limits[k])
    return active.length===1?'AE'+active[0]+' · '+tr(labels[active[0]]):tr('AE · Food and survival')
  }
  if(w.bands && w.foraging?.variant==='resilient')
    return tr(({A:'A · Original island',B:'B · Larger island and food sharing',
      R:'R · Larger island only',C:'C · Mainland window',
      D:'D · Earlier food transport',E:'E · Finish digging',F:'F · Digging and transport',Q:'Q · 15-minute harvests',
      S:'S · 15-minute harvests on the original island',H:'H · Feed the hungriest first',T:'T · Camp cooperation',W:'W · Winter food access',L:'L · Lean seasons and family care',P:'P · Food stores and resource use',J:'J · Rivers and hunting',K:'K · Winter diets',V:'V · Food shortfalls',X:'X · Food access',Y:'Y · Foraging returns',Z:'Z · Winter survival',AA:'AA · Shared hunting grounds',AB:'AB · Families on the move',AC:'AC · Patrol control',AD:'AD · Sharing a valley'})[w.range?.mode??'A'])
  if(seasonalCopy==='resilience' && w.riverCare && w.resilience)
    return tr(w.foraging.epoch==='cold'?'B · River access · Cold':'B · River access · Mild')
  if(seasonalCopy==='resilience' && w.resilience && !w.nightRest)
    return tr(w.foraging.epoch==='cold'?'A · Hourly decisions · Cold':'A · Hourly decisions · Mild')
  if(seasonalCopy==='resilience' && w.foraging && !w.resilience)
    return tr(w.foraging.epoch==='cold'?'A · Seasonal foraging · Cold':'A · Seasonal foraging · Mild')
  if (w.foraging) return tr({
    resilient: 'B · Resilience · Mild',
    resilientCold: 'B · Resilience · Cold',
    seasonal: 'B · Seasonal foraging · Mild',
    seasonalCold: 'B · Seasonal foraging · Cold',
    coldControl: 'A · Control · Cold',
    transition: 'Gradual cooling',
  }[w.foraging.variant] ?? 'Seasonal foraging')
  if (seasonalCopy && w.frontier?.mode === 'closed') return tr('A · Control · Mild')
  switch (w.frontier?.mode) {
    case 'closed': return tr('B · Closed island')
    case 'open': return tr('C · Occasional arrivals')
    case 'noMice': return tr('D · Closed island without mice')
    default: return tr('A · Previous rules')
  }
}

function islandReadings(w, { sub, para, pack, btn, referenceCopy, seasonalCopy }) {
  const f = w.frontier
  if (!f && !(referenceCopy && w.persistence?.mode === 'combined')) return ''
  const wolves = w.animals.filter(a => a.kind === 7 && !a.dead)
  const pups = wolves.filter(a => w.time - a.born < yearHours(w))
  const m = f?.mice
  const count = n => Math.round(n).toLocaleString(language)
  const pair = (a, b) => count(a) + ' / ' + count(b)
  const mousePopulation = m ? mouseCount(m) : 0
  const watch = (who, text) => btn('watchWild:' + who, text, text, 'wide')
  const stats = w.foraging?.stats
  const r = w.resilience?.stats
  const team=w.subsistence?.stats
  const header = sub(islandArmTitle(w, seasonalCopy) + ' · ' + html(String(w.origin))) +
    (team ? row(tr('Food brought by children'),kcal(team.childKcal)) +
      row(tr('Drive hunts · strikes / kills'),pair(team.driveStrikes,team.driveKills)) +
      row(tr('Early moves completed'),count(team.earlyArrivals)) +
      row(tr('Cache reports / relayed leads'),pair(team.routeReports,team.relays)) +
      row(tr('Guardians within camp / elsewhere'),pair(team.localCare,team.neighborCare)) : '') +
    (w.bands && w.region ? row(tr('Dry land'),count(w.region.area)+' km²')+
      row(tr('Camp moves'),count(w.region.moves))+
      row(tr('Food brought by neighbours'),kcal(w.exchange.stats.delivered)) : '')+
    (r ? row(tr('Cache journeys / deliveries'), pair(r.cacheTrips??0,r.cacheDeliveries??0)) +
      row(tr('Food brought back from caches'),kcal(r.cacheDeliveredKcal??0)) +
      row(tr('Early requests / deliveries'),pair(r.supportAttempts??0,r.supportArrivals??0)) +
      row(tr('Camps joined / people moved'),pair(r.fusions??0,r.fusionPeople??0)) +
      row(tr('Wolves revisiting kills'),tr('{0} kg',count(w.resilience.pack.recoveredKg))) : '') +
    (w.foraging?.trips ?
      row(tr('Plant units / baskets'), pair(stats.plantUnits, stats.baskets)) +
      row(tr('Seasonal visits / empty sites'), pair(stats.seasonalVisits ?? 0, stats.seasonalMisses ?? 0)) +
      row(tr('Lessons / lessons for children'), pair(stats.lessons ?? 0, stats.childLessons ?? 0)) +
      row(tr('Patches spared / reused'), pair(stats.reservesMade ?? 0, stats.reservesUsed ?? 0)) : '') +
    pack([[tr('Wolves'), count(wolves.length)], [tr('Pups under one'), count(pups.length)],
      [tr('Wood mice'), m ? count(mousePopulation) : tr('Off')]]) +
    (pups.length ? watch('pup', tr('Follow a wolf pup')) : '')
  if (!f) return header
  return header +
    (wolves.length && mousePopulation
      ? para(tr('Mice are tracked by colony. The camera follows the wolf pup.')) +
        watch('mouse', tr('Find a pup hunting mice')) : '') +
    sub(tr('Catches / attempts since the start')) +
    (m ? row(tr('Mice · all wolves'), pair(m.caught, m.attempts)) +
      row(tr('Mice · pups only'), pair(m.pupCaught, m.pupAttempts)) : '') +
    row(tr('Hares · pups alone'), pair(f.hareCatches, f.hareAttempts)) +
    row(tr('Food passed to pups'), count(f.sharedKcal) + ' kcal') +
    sub(tr('Hunting and camp visits')) +
    row(tr('Young deer and boar · humans / wolves'), pair(f.youngHuman, f.youngWolf)) +
    row(tr('Carcass preparation · hours'), count(f.dressingHours)) +
    row(tr('Extra summer trips'), count(f.visitors?.trips ?? 0)) +
    (f.open ? row(tr('Arrivals / chances to cross'), pair(f.visitors?.arrivals ?? 0, f.visitors?.attempts ?? 0)) : '')
}

export function foodPanel(w, ui) {
  const { sub, para } = ui
  const eaten = [0, 1, 2].map((i) => w.tribes.reduce((s, c) => s + c.diet.eaten[i], 0))
  return (
    islandReadings(w, ui) +
    sub(tr('Energy from meals')) +
    shares(eaten) +
    row(tr('All camps'), kcal(totalKcal(eaten))) +
    (w.provisioning ?
      row(tr('Shared at the hearth'), kcal(w.provisioning.shared)) +
      row(tr('Body energy reserve'), kcal(w.people.reduce((sum,p) => sum + (p.died ? 0 : p.reserve || 0), 0))) +
      row(tr('Households reunited'), w.provisioning.reunions) +
      (!w.region ? row(tr('All food caches'), kcal(cached(w))) : '') : '') +
    '<div class="campDiets">' +
    w.tribes
      .filter((c) => c.size)
      .map(
        (c) =>
          '<button data-a="camp:' +
          c.id +
          '"><b>' +
          html(c.name) +
          '</b><span>' +
          work(c.diet.focus) +
          '</span><small>' +
          kcal(totalKcal(c.diet.stock)) +
          '</small></button>',
      )
      .join('') +
    '</div>' +
    para(
      tr(
        'Select a camp for its diet. The focus reflects recent returns relative to each task’s benchmark.',
      ),
    ) +
    territories(w, ui) +
    fieldPanel(w, ui)
  )
}

function fieldPanel(w, { sub, para }) {
  const f = w.calibration
  if (!f?.packs || !f.meals) return ''
  const hours = f.adultHours[0] + f.adultHours[1]
  const kg = Object.values(w.packs.meat).reduce((sum, r) => sum + r.wolf, 0)
  return (
    '<div class="fieldReadings">' +
    sub(tr(w.cycle ? 'Foragers · 365 days' : 'Foragers · Field data')) +
    para(
      tr(
        w.cycle
          ? 'A year has 365 days of 24 hours.'
          : 'Cumulative island observations. Model years have 48 days.',
      ),
    ) +
    (w.region ? regionalPanel(w, sub) : '') +
    (w.cycle ? annualPanel(w, sub) : '') +
    row(
      tr('Daily energy per adult'),
      hours ? kcal((24 * (f.adultEnergy[0] + f.adultEnergy[1])) / hours) : '—',
    ) +
    row(tr('Daily intake per wolf'), f.wolfHours ? ((24 * kg) / f.wolfHours).toFixed(2) + ' kg' : '—') +
    row(tr('Reference wolf per day'), kcal(wolfReference(w))) +
    row(tr('Energy per kg of prey'), kcal(fieldMeatKcal)) +
    (f.forest
      ? row(tr('Oak crop years'), f.oakYears + ' / ' + f.years) +
        row(tr('New bilberry stock'), number(f.grown[0] * berryLoad) + ' kg') +
        row(tr('New acorn stock'), number(f.grown[1] * nutLoad) + ' kg')
      : para(tr('Forest yield data only apply in temperate regions.'))) +
    '</div>'
  )
}

function annualPanel(w, sub) {
  const f = w.fieldwork
  const wolves = w.animals.filter((a) => a.kind === 7 && !a.dead)
  const pairs = wolves.filter(
    (a) => a.sex && wolves.some((b) => b.uid === a.partner && b.partner === a.uid),
  )
  const meat = Object.values(w.packs.meat)
  const total = (k) => number(meat.reduce((n, r) => n + r[k], 0)) + ' kg'
  return (
    '<div class="annualStats">' +
    row(tr('Tracks followed'), number(f.tracks)) +
    row(tr('Ambushes'), number(f.ambushes)) +
    row(tr('Group kills / attempts'), number(f.teamKills) + ' / ' + number(f.teamAttempts)) +
    row(tr('Meat cut'), total('human')) +
    row(tr('Meat brought home'), number(f.deliveredKg) + ' kg') +
    row(tr('Lost on the way'), number(f.transitLoss + f.stranded) + ' kg') +
    row(tr('Meat dried'), kcal(f.driedKcal)) +
    row(tr('Meat left to spoil'), total('spoiled')) +
    row(tr('Wolf pairs'), pairs.length) +
    row(tr('New packs'), f.newPacks) +
    row(tr('Pups born'), w.wildlife[7].born) +
    '</div>'
  )
}

function accessPanel(w, sub) {
  const rates = fieldRates(w)
  const percent = n => n == null ? '—' : n.toFixed(1) + '%'
  return sub(tr('Foraging routes')) +
    row(tr('Travel per wolf aged 1+ (km/day)'), rates.wolfKmDay?.toFixed(1) ?? '—') +
    row(tr('Successful attacks · wolves'), percent(rates.wolfSuccess)) +
    row(tr('Successful attacks · hunters'), percent(rates.huntSuccess)) +
    row(tr('Patch revisits'), number(w.access.patchVisits)) +
    row(tr('Empty or replaced patches'), percent(rates.patchMiss)) +
    (w.dynamics ? dynamicsPanel(w, sub) : '') +
    (w.herds ? herdPanel(w.herds, sub) : '')
}

function dynamicsPanel(w, sub) {
  const events = w.dynamics.events
  const total = a => a.reduce((s,n)=>s+n,0)
  const boar = a => total(a) ? (100*a[1]/total(a)).toFixed(1)+'%' : '—'
  return sub(tr('Wolf territories and prey')) +
    row(tr('Solo hunting trips'), number(events.scouts)) +
    row(tr('Returns to the pack'), number(events.rejoined)) +
    row(tr('Pack mergers'), number(events.mergers)) +
    row(tr('Boar in wolf diet · May–Sep'), boar(w.wolfDiet[0])) +
    row(tr('Boar in wolf diet · Oct–Apr'), boar(w.wolfDiet[1])) +
    row(tr('Deer and boar resettled'), number(total(events.relocated))) +
    row(tr('First births after return'), number(total(events.recruited)))
}

function herdPanel(h, sub) {
  const size = s => s.groups ? (s.animals / s.groups).toFixed(1) : '—'
  return sub(tr('Herds and wolves')) +
    row(tr('Deer per group · spring and summer'), size(h.groups[0])) +
    row(tr('Deer per group · autumn and winter'), size(h.groups[1])) +
    row(tr('Warnings from neighbours'), number(h.shared)) +
    row(tr('Returns to pastures'), number(h.revisits)) +
    row(tr('Wolf strikes in refuges'), number(h.sites[0].attacks)) +
    row(tr('Calves and piglets taken'), number(h.age[0].kills+h.age[3].kills))
}
function regionalPanel(w, sub) {
  const f = w.region
  const population = w.people.length - w.counts.deaths
  const stocked = f.caches.filter((a) =>
    w.tribes.some((c) => c.id === a.owner && c.size && c.x === a.x && c.z === a.z),
  )
  return (
    '<div class="seasonStats">' +
    (w.access ? accessPanel(w, sub) : '') +
    sub(tr(w.links?'Connected camps':'Seasonal camps')) +
    (w.links?.visits?
      row(tr('Visits started'),number(w.links.trips)) +
      row(tr('Visitors who stayed'),number(w.links.settled)) +
      row(tr('Parents born in different camps'),number(w.links.crossBirths)+' / '+number(w.counts.births)) : '') +
    (w.links?.wolves?
      row(tr('Wolf deaths from hunger'),number(w.links.wolves.starved)) +
      row(tr('Pups reaching one year'),number(w.links.wolves.yearlings)+' / '+number(w.wildlife[7].born)) : '') +
    row(tr('Foraging area'), number(f.area) + ' km²') +
    row(tr('People per km²'), (population / f.area).toFixed(3)) +
    row(tr('Camp moves'), number(f.moves)) +
    row(tr('Total distance moved'), f.moveKm.toFixed(1) + ' km') +
    row(tr('All food caches'), kcal(cached(w))) +
    row(tr('At occupied sites'), kcal(stocked.reduce((n, a) => n + totalKcal(a.stock), 0))) +
    row(tr('Recovered from caches'), kcal(f.retrieved)) +
    row(tr('Spoiled in caches'), kcal(f.rot)) +
    row(tr('Disputes defused'), number(f.defused) + ' / ' + number(f.disputes)) +
    '</div>'
  )
}
