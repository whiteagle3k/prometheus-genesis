import { gait, strain } from './running.js'
import { translate as tr } from './i18n.js'
import { html } from './names.js'
import { localSpecies, month, monthNames, windowOf, yearHours } from './species.js'
import { icon } from './icons.js'
import { browseIndex } from './foodWeb.js'
import { foodPanel, kcal, territories } from './nutritionPanel.js'
import { totalKcal, gameKcal } from './nutrition.js'
import { dist } from './island.js'

const range = (min, max) => (min === max ? min : min + '–' + max)
export function ecologyPanels(w, ui) {
  const { tabs, sub, pack, line, para, btn, gauge, date } = ui
  const herd = (k) => w.animals.filter((a) => a.kind === k && !a.dead)
  const jump = (a, t) => btn('animal:' + a.uid, t, t, 'choice')
  function overview(index) {
    const items = [tr('Wildlife'), tr('Resources'), tr('Risks')]
    if (w.nutrition) items.push('kcal')
    const menu = tabs(items, index, 'eco')
    if (index === 3 && w.nutrition) return menu + foodPanel(w, ui)
    if (index === 1) return menu + stores()
    if (index === 2) return menu + hazards()
    const living = w.animals.filter((a) => !a.dead)
    return (
      menu +
      pack([
        [tr('Land animals'), living.length],
        [tr('Young'), living.filter((a) => !a.adult(w.time)).length],
        [tr('Expecting'), living.filter((a) => a.pregnancy).length],
      ]) +
      (w.foodWeb ? movements() : '') +
      sub(tr('Species') + ' · ' + tr(monthNames[month(w.time,w) - 1])) +
      [2, 6, 4, 7, 0, 1, 5, 8, 3, 9]
        .map((k) => {
          const group = herd(k),
            expecting = group.filter((a) => a.pregnancy)
          const s = localSpecies(w,k)
          const note = group.length
            ? expecting.length
              ? tr('{0} expecting', expecting.length)
              : s.party
                ? tr('Hunting party') + ' · ' + s.party + '+'
                : tr('Predator')
            : tr('Locally extinct')
          return (
            '<button class="species" data-a="species:' +
            k +
            '"><span>' +
            tr(s.name) +
            '<small>' +
            note +
            '</small></span><b>' +
            group.length +
            '</b>' +
            icon('next', 16) +
            '</button>'
          )
        })
        .join('')
    )
  }
  function movements() {
    const deer = herd(0).filter((a) => a.range)
    const { trips, arrivals } = w.foodWeb
    return (
      sub(tr('Foragers · Food web')) +
      (deer.length ? btn('watchWild:deer', tr('Deer migration'), tr('Deer migration'), 'wide') : '') +
      (herd(7).length ? btn('watchWild:wolf', tr('Wolf chase'), tr('Wolf chase'), 'wide') : '') +
      para(tr('If the scene is missing, time speeds up for up to one year.')) +
      line(tr('Deer on the move'), deer.filter((a) => a.migrating).length) +
      line(tr('Arrivals / departures'), arrivals + ' / ' + trips) +
      line(tr('Early escapes'), w.foodWeb.flights)
    )
  }
  function food() {
    const sum = (k) =>
      w.tribes.reduce(
        (n, c) => n + (c.diet ? c.diet.delivered[{ fruit: 0, meat: 1, fish: 2 }[k]] : c.ledger[k]),
        0,
      )
    const total = sum('fruit') + sum('meat') + sum('fish')
    const share = (k) =>
      (w.nutrition ? kcal(sum(k)) : sum(k)) +
      (total ? ' · ' + ((100 * sum(k)) / total).toFixed(1) + '%' : '')
    return (
      sub(tr('Delivered to all camps')) +
      line(tr('Plant food delivered'), share('fruit')) +
      line(tr('Meat delivered'), share('meat')) +
      line(tr(w.nutrition ? 'Fish catch' : 'Fish portions delivered'), share('fish')) +
      gauge(tr('Foliage left for herbivores'), 100 * browseIndex(w), '#83cbb0') +
      line(tr('Young prey killed by wolves'), w.foodWeb.juvenileKills)
    )
  }
  function competition() {
    if (!w.packs) return ''
    const { meat, kills, wolfFirst, humanFirst } = w.packs
    const taken = (n) => w.nutrition ? kcal(n * gameKcal(w)) : n
    return (
      sub(tr('Who got the meat?')) +
      line(tr('Kills by people'), w.counts.hunts) +
      line(
        tr('Kills by wolves'),
        kills.reduce((sum, n) => sum + n, 0),
      ) +
      line(tr('Same target · wolves first'), wolfFirst) +
      line(tr('Same target · people first'), humanFirst) +
      line(tr('People took from wolf kills'), taken(meat.wolf.human)) +
      line(tr('Wolves took from human kills'), taken(meat.human.wolf)) +
      line(tr('Foxes took from human kills'), taken(meat.human.fox)) +
      line(tr('People took from natural deaths'), taken(meat.natural.human)) +
      para(
        tr(
          w.nutrition
            ? 'Meat taken in the field is measured before transport and storage losses.'
            : 'A kill counts once. Meat counts in portions taken in the field. Some may never reach camp.',
        ),
      ) +
      btn('species:7', tr('Gray wolf'), tr('Gray wolf'), 'wide')
    )
  }
  function stores() {
    const gaugeFor = (name, group) => {
      const n = group.reduce((sum, g) => sum + g.available, 0),
        cap = group.reduce((sum, g) => sum + g.capacity, 0)
      return gauge(name + ' · ' + n + ' / ' + cap, cap ? (100 * n) / cap : 0, '#83cbb0')
    }
    return (
      (w.foodWeb ? food() : '') +
      competition() +
      (w.field
        ? sub(tr('Field trial')) +
          gauge(
            tr('Available soil nutrients'),
            (100 * w.groves.reduce((s, g) => s + g.soil, 0)) / w.field.initialSoil,
            '#a4d793',
          ) +
          line(tr('Nutrients from decay'), w.field.decay.toFixed(1)) +
          line(tr('Nutrients used for growth'), w.field.uptake.toFixed(1)) +
          sub(tr('Cumulative food demand')) +
          line(tr('Travel'), Math.round(w.field.travel / 62) + ' ' + tr('portions')) +
          line(tr('Pregnancy'), Math.round(w.field.pregnancy / 62) + ' ' + tr('portions')) +
          line(tr('Feeding children'), Math.round(w.field.feeding / 62) + ' ' + tr('portions')) +
          para(
            tr(
              'Food equivalents describe demand. Feeding transfers a child’s hunger to a caregiver. The soil budget tracks local regeneration and losses.',
            ),
          )
        : '') +
      sub(tr('Accessible stocks on the island')) +
      gaugeFor(tr('Edible plants'), w.groves) +
      gaugeFor(tr('Fresh water'), w.springs) +
      (w.balance ? gaugeFor(tr('Adult brown trout'), w.fish.filter(r=>!r.grayling)) +
        gaugeFor(tr('Adult grayling'), w.fish.filter(r=>r.grayling)) :
        gaugeFor(tr('Adult brown trout'), w.fish)) +
      line(
        tr(w.balance?'Young river fish':'Young trout'),
        w.fish.reduce((n, r) => n + r.young.reduce((a, b) => a + b, 0), 0),
      ) +
      line(
        tr('Reaches without adults'),
        w.fish.filter((r) => !r.available).length + ' / ' + w.fish.length,
      ) +
      para(
        tr(
          w.timedFishing && !w.balance ? 'Fish abundance affects opportunities. Skill affects accuracy.' :
          w.balance ? 'Grayling spawn in spring and trout in autumn. Each catch removes an adult.' :
          w.nutrition
            ? 'A trout catch brings 3,100 kcal before storage losses.'
            : 'Trout spawn in November. Fry hatch in February and mature three years later. Fishing takes two hours and a catch yields two portions.',
        ),
      ) +
      gaugeFor(tr('Deadwood'), w.wood) +
      line(
        tr('Meat left in the field'),
        w.nutrition
          ? kcal(w.carcasses.reduce((n, a) => n + a.available * gameKcal(w), 0))
          : w.carcasses.reduce((n, a) => n + a.available, 0),
      ) +
      line(tr('Young plants'), w.groves.filter((g) => g.mature > w.time).length) +
      para(
        tr(
          w.nutrition
            ? 'Low stock means fewer than 2,400 kcal per resident. Actual demand varies with body size and activity.'
            : 'Water refills with runoff and rain. Winter stops plant growth and raises food needs. Daily checks use one portion per resident as a low-stock threshold.',
        ),
      ) +
      w.tribes
        .filter((c) => c.size)
        .map((c) => {
          const nearby = w.groves.filter((g) => dist(c, g) <= 14)
          const spring = c.spring && w.springs.find((s) => s.x === c.spring.x && s.z === c.spring.z)
          return (
            sub(html(c.name)) +
            pack([
              c.diet ? ['kcal', totalKcal(c.diet.stock)] : [tr('Food'), Math.floor(c.food)],
              [tr('Water'), Math.floor(c.water)],
              [tr('Firewood'), c.wood],
            ]) +
            gaugeFor(tr('Local plants'), nearby) +
            (spring
              ? gaugeFor(tr('River water'), [spring])
              : line(tr('Mapped fresh water'), tr('None'))) +
            gaugeFor(
              tr(w.balance?'River fish near camp':'Trout near camp'),
              w.fish.filter((r) => dist(c, r) <= 14),
            ) +
            line(
              tr(c.diet ? 'Fish catch' : 'Fish portions delivered'),
              c.diet ? kcal(c.diet.delivered[2]) : c.ledger.fish,
            ) +
            line(
              tr(c.diet ? 'Days under 2,400 kcal each' : 'Days under one portion each'),
              c.ledger.leanDays + ' / ' + c.ledger.monitored,
            ) +
            line(tr('Longest low-stock spell'), c.ledger.longestLean + ' ' + tr('days')) +
            line(tr('Days with severe hunger'), c.ledger.hungryDays) +
            line(
              tr('Empty patches'),
              nearby.filter((g) => !g.available).length + ' / ' + nearby.length,
            ) +
            line(
              tr('Food spoiled or wasted'),
              c.diet ? kcal(totalKcal(c.diet.waste) + c.diet.spill) : c.ledger.spoiled,
            ) +
            line(tr('Days short of food or water'), c.ledger.shortages)
          )
        })
        .join('')
    )
  }
  function expeditions() {
    if (!w.fieldcraft) return ''
    const f = w.fieldwork, e = w.expeditions
    return sub(tr('Hunting expeditions')) +
      (f.hunting ? line(tr('Tracks followed'), f.tracks) + line(tr('Ambushes'), f.ambushes) : '') +
      (f.reports ? line(tr('Carcass locations shared'), f.porters) : '') +
      (e ? line(tr('Shelters built'), e.opened) +
        line(tr('Overnight stays'), e.nights) +
        line(tr('Meat loads from expeditions'), e.delivered) +
        btn('watchExpedition', tr('Follow a hunting party'), tr('Follow a hunting party'), 'wide') : '') +
      (w.seasonalMoves ? line(tr('Camp moves'), w.seasonalMoves.moves) +
        btn('watchMove', tr('Follow the next camp move'), tr('Follow the next camp move'), 'wide') : '')
  }
  function hazards() {
    return (
      expeditions() +
      para(
        tr(
          'Totals since the start of resource tracking. Injuries include falls, cuts, attacks and hunting accidents. Meat only counts when it reaches camp.',
        ),
      ) +
      w.tribes
        .map((c) => {
          const l = c.ledger
          return (
            sub(html(c.name)) +
            pack([
              [tr('Attempts'), l.attempts],
              [tr('Escapes'), l.escapes],
              [tr('Kills'), l.kills],
            ]) +
            line(tr('Nearby predator · person-hours'), l.predatorHours) +
            line(tr('Predator pursuits'), l.pursuits) +
            line(tr('Attacks by predators'), l.attacks) +
            line(tr('Wounds from predators'), l.maulings) +
            line(tr('Deaths from attacks'), l.predatorDeaths) +
            line(tr('Injuries'), l.injuries) +
            line(tr('Meat delivered'), c.diet ? kcal(c.diet.delivered[1]) : l.meat) +
            line(tr('Spearfishing attempts'), l.casts) +
            line(tr(w.balance?'River fish caught':'Trout caught'), l.caught) +
            line(
              tr(c.diet ? 'Fish catch' : 'Fish portions delivered'),
              c.diet ? kcal(c.diet.delivered[2]) : l.fish,
            ) +
            line(tr('Plant food delivered'), c.diet ? kcal(c.diet.delivered[0]) : l.fruit) +
            line(tr('Water delivered'), l.water) +
            line(tr('Wood delivered'), l.wood)
          )
        })
        .join('') +
      sub(tr('Field conditions')) +
      para(
        tr(
          'Wolves can pursue isolated people. Bears can charge near cubs. Fire and nearby adults reduce danger. Rain makes slopes and riverbanks slippery. Wounds slow travel. Hunters must stay close to the same animal through a stalk. A failed strike can provoke a charge. Fresh meat spoils fastest in summer.',
        ),
      )
    )
  }
  function detail(k, id) {
    const s = localSpecies(w,k),
      group = herd(k),
      record = w.wildlife[k],
      a = group.find((b) => b.uid === id)
    const next = (step) => group[(group.indexOf(a) + step + group.length) % group.length]
    const expecting = group.filter((b) => b.pregnancy)
    const nav = a
      ? '<div class="animal-nav">' +
        jump(next(-1), tr('Previous')) +
        '<b>#' +
        a.uid +
        '</b>' +
        jump(next(1), tr('Next')) +
        '</div>'
      : ''
    const kin = a?.parents.map((i) => group.find((b) => b.uid === i)).filter(Boolean) || []
    return (
      '<h2>' +
      tr(s.name) +
      '</h2>' +
      nav +
      (a
        ? line(
            a.sex ? tr('Female') : tr('Male'),
            tr('{0} yr', ((w.time - a.born) / yearHours(w)).toFixed(1)) +
              ' · ' +
              tr('Gen') +
              ' ' +
              a.generation,
          ) +
          line(
            tr('Life stage'),
            a.dependent(w.time)
              ? tr('Dependent')
              : !a.adult(w.time)
                ? tr('Growing')
                : a.pregnancy
                  ? tr('Expecting')
                  : a.canMate(w.time)
                    ? tr('Breeding season')
                    : tr('Adult'),
          ) +
          (ui.agentLines?.(a)??'') +
          (a.pregnancy
            ? '<div class="focus">' +
              tr('Due') +
              ' · ' +
              date(a.pregnancy.due) +
              '<small>' +
              tr('Gestation') +
              ' · ' +
              tr('{0} biological days', a.pregnancy.days) +
              '</small></div>'
            : '') +
          (a.pursuit ? line(tr('Pursuing'), w.people[a.pursuit.id].name) : '') +
          gauge(tr('Condition'), a.condition * 100, '#85ceac') +
          (w.metricWildlife ? line(tr('Travel / burst'),tr('{0} / {1} km/h',
            (gait(w,a).walk*3.6).toFixed(1),(gait(w,a).run*3.6).toFixed(1))) +
            gauge(tr('Exertion'),strain(w,a)*100,'#d7a159') : '') +
          (expecting.length && !a.pregnancy
            ? btn(
                'animal:' + expecting[0].uid,
                tr('Follow expecting female'),
                tr('Follow expecting female'),
                'wide',
              )
            : '')
        : para(
            group.length
              ? tr('This animal is no longer alive.')
              : tr('No survivors. This species cannot return without immigration.'),
          ) + (group.length ? jump(group[0], tr('Follow another')) : '')) +
      (k === 7 && w.packs
        ? sub(tr('Wolf families')) +
          (a
            ? line(
                tr('Pack'),
                '#' + (a.pack + 1) + ' · ' + group.filter((b) => b.pack === a.pack).length,
              )
            : '') +
          (w.ranges ? territories(w, ui) : '') +
          line(tr('Litters born'), w.packs.litters) +
          line(tr('Moves between packs'), w.packs.dispersals) +
          line(tr('Kills shared at once'), w.packs.shared) +
          btn('eco:1', tr('Who got the meat?'), tr('Who got the meat?'), 'wide')
        : '') +
      (k < 6 && w.packs ? line(tr('Kills by wolves'), w.packs.kills[k]) : '') +
      sub(tr('Reproductive cycle')) +
      line(
        tr('Mating'),
        windowOf(s)
          .split(' – ')
          .map((v) => tr(v))
          .join(' – '),
      ) +
      line(tr('Breeding age · F / M'), s.female + ' / ' + s.male + ' ' + tr('mo')) +
      line(tr('Gestation'), range(s.minDays, s.maxDays) + ' ' + tr('days')) +
      line(tr('Typical litter'), range(s.minYoung, s.maxYoung)) +
      line(
        tr('Frequency'),
        k === 9
          ? tr('Every 3–9 years')
          : k === 8
            ? tr('Every 2–4 years')
            : s.quota === 2
              ? tr('Up to twice a year')
              : tr('Once a year'),
      ) +
      para(
        k === 9
          ? tr('An extinct species. Breeding estimates use the African elephant as a proxy.')
          : w.yearDays ? tr('A year has 365 days of 24 hours.') : tr('Biological days scale to a 48-day simulation year.'),
      ) +
      sub(tr('Island population')) +
      pack([
        [tr('Living'), group.length],
        [tr('Born'), record.born],
        [tr('Hunted'), record.hunted],
      ]) +
      line(tr('Other losses'), record.lost) +
      line(tr('Hunting party'), s.party ? s.party + '+' : tr('Avoided')) +
      line(
        tr('Risk'),
        s.risk > 0.7
          ? tr('Extreme')
          : s.risk > 0.36
            ? tr('High')
            : s.risk > 0.1
              ? tr('Moderate')
              : tr('Low'),
      ) +
      (a
        ? sub(tr('Inherited traits')) +
          line(tr('Parents'), a.parents.map((n) => '#' + n).join(' · ') || tr('Founder')) +
          (kin.length
            ? '<div class="animal-nav">' +
              kin.map((p) => jump(p, p.sex ? tr('Mother') : tr('Father'))).join('') +
              '</div>'
            : '') +
          Object.entries(a.genes)
            .map(([name, n]) => gauge(tr(name[0].toUpperCase() + name.slice(1)), 100 * n, '#d7b574'))
            .join('')
        : '')
    )
  }
  return { overview, detail }
}
