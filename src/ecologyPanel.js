import { html } from './names.js'
import { species, month, monthNames, windowOf, YEAR } from './species.js'
import { icon } from './icons.js'
import { dist } from './island.js'

const range = (min, max) => (min === max ? min : min + '–' + max)
export function ecologyPanels(w, ui) {
  const { tabs, sub, pack, line, para, btn, gauge, date } = ui
  const herd = (k) => w.animals.filter((a) => a.kind === k && !a.dead)
  const jump = (a, t) => btn('animal:' + a.uid, t, t, 'choice')
  function overview(index) {
    const menu = tabs(['Wildlife', 'Resources', 'Risks'], index, 'eco')
    if (index === 1) return menu + stores()
    if (index === 2) return menu + hazards()
    const living = w.animals.filter((a) => !a.dead)
    return (
      menu +
      pack([
        ['Land animals', living.length],
        ['Young', living.filter((a) => !a.adult(w.time)).length],
        ['Expecting', living.filter((a) => a.pregnancy).length],
      ]) +
      sub('Species · ' + monthNames[month(w.time) - 1]) +
      [2, 6, 4, 7, 0, 1, 5, 8, 3, 9]
        .map((k) => {
          const group = herd(k),
            expecting = group.filter((a) => a.pregnancy)
          const s = species[k]
          const note = group.length
            ? expecting.length
              ? expecting.length + ' expecting'
              : s.party
                ? 'Hunting party · ' + s.party + '+'
                : 'Predator'
            : 'Locally extinct'
          return (
            '<button class="species" data-a="species:' +
            k +
            '"><span>' +
            s.name +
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
  function stores() {
    const gaugeFor = (name, group) => {
      const n = group.reduce((sum, g) => sum + g.available, 0),
        cap = group.reduce((sum, g) => sum + g.capacity, 0)
      return gauge(name + ' · ' + n + ' / ' + cap, cap ? (100 * n) / cap : 0, '#83cbb0')
    }
    return (
      (w.field
        ? sub('Field trial') +
          gauge(
            'Available soil nutrients',
            (100 * w.groves.reduce((s, g) => s + g.soil, 0)) / w.field.initialSoil,
            '#a4d793',
          ) +
          line('Nutrients from decay', w.field.decay.toFixed(1)) +
          line('Nutrients used for growth', w.field.uptake.toFixed(1)) +
          sub('Cumulative food demand') +
          line('Travel', Math.round(w.field.travel / 62) + ' portions') +
          line('Pregnancy', Math.round(w.field.pregnancy / 62) + ' portions') +
          line('Feeding children', Math.round(w.field.feeding / 62) + ' portions') +
          para(
            'Food equivalents describe demand. Feeding transfers a child’s hunger to a caregiver. The soil budget tracks local regeneration and losses.',
          )
        : '') +
      sub('Accessible stocks on the island') +
      gaugeFor('Edible plants', w.groves) +
      gaugeFor('Fresh water', w.springs) +
      gaugeFor('Adult brown trout', w.fish) +
      line(
        'Young trout',
        w.fish.reduce((n, r) => n + r.young.reduce((a, b) => a + b, 0), 0),
      ) +
      line(
        'Reaches without adults',
        w.fish.filter((r) => !r.available).length + ' / ' + w.fish.length,
      ) +
      para(
        'Trout spawn in November. Fry hatch in February and mature three years later. Fishing takes two hours and a catch yields two portions.',
      ) +
      gaugeFor('Deadwood', w.wood) +
      line(
        'Meat left in the field',
        w.carcasses.reduce((n, a) => n + a.available, 0),
      ) +
      line('Young plants', w.groves.filter((g) => g.mature > w.time).length) +
      para(
        'Water refills with runoff and rain. Winter stops plant growth and raises food needs. Daily checks use one portion per resident as a low-stock threshold.',
      ) +
      w.tribes
        .filter((c) => c.size)
        .map((c) => {
          const nearby = w.groves.filter((g) => dist(c, g) <= 14)
          const spring = c.spring && w.springs.find((s) => s.x === c.spring.x && s.z === c.spring.z)
          return (
            sub(html(c.name)) +
            pack([
              ['Food', Math.floor(c.food)],
              ['Water', Math.floor(c.water)],
              ['Firewood', c.wood],
            ]) +
            gaugeFor('Local plants', nearby) +
            (spring ? gaugeFor('River water', [spring]) : line('Mapped fresh water', 'None')) +
            gaugeFor(
              'Trout near camp',
              w.fish.filter((r) => dist(c, r) <= 14),
            ) +
            line('Fish portions delivered', c.ledger.fish) +
            line('Days under one portion each', c.ledger.leanDays + ' / ' + c.ledger.monitored) +
            line('Longest low-stock spell', c.ledger.longestLean + ' days') +
            line('Days with severe hunger', c.ledger.hungryDays) +
            line('Empty patches', nearby.filter((g) => !g.available).length + ' / ' + nearby.length) +
            line('Food spoiled or wasted', c.ledger.spoiled) +
            line('Days short of food or water', c.ledger.shortages)
          )
        })
        .join('')
    )
  }
  function hazards() {
    return (
      para(
        'Totals since the start of resource tracking. Injuries include falls, cuts, attacks and hunting accidents. Meat only counts when it reaches camp.',
      ) +
      w.tribes
        .map((c) => {
          const l = c.ledger
          return (
            sub(html(c.name)) +
            pack([
              ['Attempts', l.attempts],
              ['Escapes', l.escapes],
              ['Kills', l.kills],
            ]) +
            line('Nearby predator · person-hours', l.predatorHours) +
            line('Predator pursuits', l.pursuits) +
            line('Attacks by predators', l.attacks) +
            line('Wounds from predators', l.maulings) +
            line('Deaths from attacks', l.predatorDeaths) +
            line('Injuries', l.injuries) +
            line('Meat delivered', l.meat) +
            line('Spearfishing attempts', l.casts) +
            line('Trout caught', l.caught) +
            line('Fish portions delivered', l.fish) +
            line('Plant food delivered', l.fruit) +
            line('Water delivered', l.water) +
            line('Wood delivered', l.wood)
          )
        })
        .join('') +
      sub('Field conditions') +
      para(
        'Wolves can pursue isolated people. Bears can charge near cubs. Fire and nearby adults reduce danger. Rain makes slopes and riverbanks slippery. Wounds slow travel. Hunters must stay close to the same animal through a stalk. A failed strike can provoke a charge. Fresh meat spoils fastest in summer.',
      )
    )
  }
  function detail(k, id) {
    const s = species[k],
      group = herd(k),
      record = w.wildlife[k],
      a = group.find((b) => b.uid === id)
    const next = (step) => group[(group.indexOf(a) + step + group.length) % group.length]
    const expecting = group.filter((b) => b.pregnancy)
    const nav = a
      ? '<div class="animal-nav">' +
        jump(next(-1), 'Previous') +
        '<b>#' +
        a.uid +
        '</b>' +
        jump(next(1), 'Next') +
        '</div>'
      : ''
    const kin = a?.parents.map((i) => group.find((b) => b.uid === i)).filter(Boolean) || []
    return (
      '<h2>' +
      s.name +
      '</h2>' +
      nav +
      (a
        ? line(
            a.sex ? 'Female' : 'Male',
            ((w.time - a.born) / YEAR).toFixed(1) + ' yr · Gen ' + a.generation,
          ) +
          line(
            'Life stage',
            a.dependent(w.time)
              ? 'Dependent'
              : !a.adult(w.time)
                ? 'Growing'
                : a.pregnancy
                  ? 'Expecting'
                  : a.canMate(w.time)
                    ? 'Breeding season'
                    : 'Adult',
          ) +
          (a.pregnancy
            ? '<div class="focus">Due · ' +
              date(a.pregnancy.due) +
              '<small>Gestation · ' +
              a.pregnancy.days +
              ' biological days</small></div>'
            : '') +
          (a.pursuit ? line('Pursuing', w.people[a.pursuit.id].name) : '') +
          gauge('Condition', a.condition * 100, '#85ceac') +
          (expecting.length && !a.pregnancy
            ? btn(
                'animal:' + expecting[0].uid,
                'Follow expecting female',
                'Follow expecting female',
                'wide',
              )
            : '')
        : para(
            group.length
              ? 'This animal is no longer alive.'
              : 'No survivors. This species cannot return without immigration.',
          ) + (group.length ? jump(group[0], 'Follow another') : '')) +
      sub('Reproductive cycle') +
      line('Mating', windowOf(s)) +
      line('Breeding age · F / M', s.female + ' / ' + s.male + ' mo') +
      line('Gestation', range(s.minDays, s.maxDays) + ' days') +
      line('Typical litter', range(s.minYoung, s.maxYoung)) +
      line(
        'Frequency',
        k === 9
          ? 'Every 3–9 years'
          : k === 8
            ? 'Every 2–4 years'
            : s.quota === 2
              ? 'Up to twice a year'
              : 'Once a year',
      ) +
      para(
        k === 9
          ? 'An extinct species. Breeding estimates use the African elephant as a proxy.'
          : 'Biological days scale to a 48-day simulation year.',
      ) +
      sub('Island population') +
      pack([
        ['Living', group.length],
        ['Born', record.born],
        ['Hunted', record.hunted],
      ]) +
      line('Other losses', record.lost) +
      line('Hunting party', s.party ? s.party + '+' : 'Avoided') +
      line(
        'Risk',
        s.risk > 0.7 ? 'Extreme' : s.risk > 0.36 ? 'High' : s.risk > 0.1 ? 'Moderate' : 'Low',
      ) +
      (a
        ? sub('Inherited traits') +
          line('Parents', a.parents.map((n) => '#' + n).join(' · ') || 'Founder') +
          (kin.length
            ? '<div class="animal-nav">' +
              kin.map((p) => jump(p, p.sex ? 'Mother' : 'Father')).join('') +
              '</div>'
            : '') +
          Object.entries(a.genes)
            .map(([name, n]) => gauge(name[0].toUpperCase() + name.slice(1), 100 * n, '#d7b574'))
            .join('')
        : '')
    )
  }
  return { overview, detail }
}
