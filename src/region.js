import { translate as tr } from './i18n.js'
import { rand } from './island.js'

// Neutral metapopulation model. A band has an affiliation and a separate
// expected ancestry fraction. No fitness term depends on either value.
export const scenarios = [
  { name: 'Influx', outside: 0.1, source: 0 },
  { name: 'Closed', outside: 0, source: 0 },
  { name: 'Reversed', outside: 0.1, source: 1 },
]
export function regionalRun(
  seed,
  { outside, source, turnover = 12, initial = 90, mixing = 0.1, local = false },
) {
  const random = { seed }
  const group = Array.from({ length: 100 }, (_, i) => Number(i < initial))
  const ancestry = group.slice()
  const series = []
  let arrivals = 0
  for (let gen = 0; gen <= 200; gen++) {
    let n = 0,
      total = 0,
      inSapiens = 0
    for (let i = 0; i < 100; i++) {
      n += group[i]
      total += ancestry[i]
      if (!group[i]) inSapiens += ancestry[i]
    }
    let boundaries = 0
    for (let i = 0; i < 100; i++) if (group[i] !== group[(i + 1) % 100]) boundaries++
    series.push({
      year: gen * 25,
      n,
      boundaries,
      ancestry: total,
      inSapiens: n === 100 ? null : inSapiens / (100 - n),
      arrivals,
    })
    if (gen === 200) break
    for (let i = 0; i < turnover; i++) {
      const empty = Math.floor(rand(random) * 100)
      // Draw the same four variates for all paired scenarios.
      const draw = rand(random)
      const offset = local ? (draw < 0.5 ? 1 : 99) : 1 + Math.floor(draw * 99)
      const donor = (empty + offset) % 100
      const external = rand(random) < outside
      const mix = rand(random) < mixing ? 1 / 30 : 0
      const background = external ? source : ancestry[donor]
      if (external) arrivals++
      // Limited integration of former residents during a change of settlement.
      ancestry[empty] = background * (1 - mix) + ancestry[empty] * mix
      group[empty] = external ? source : group[donor]
    }
  }
  return series
}

export function regionalPanel(series, index, seed, local, { tabs, line, sub, para, pack }) {
  const last = series.at(-1)
  const curve = (key, color) =>
    '<polyline points="' +
    series.map((r, i) => [i * 1.5, 102 - r[key]].join(',')).join(' ') +
    '" fill="none" stroke="' +
    color +
    '" stroke-width="1.8"/>'
  return (
    sub(tr('Europe · 45,000–40,000 years ago')) +
    para(
      tr(
        'A separate demographic experiment with 100 bands. The island has its own clock. Each curve covers 200 generations for seed',
      ) +
        ' ' +
        seed +
        '.',
    ) +
    tabs([tr('Whole region'), tr('Neighbors')], Number(local), 'network') +
    tabs(
      scenarios.map((s) => tr(s.name)),
      index,
      'influx',
    ) +
    para(
      [
        tr('Incoming Homo sapiens bands fill 10% of vacancies on average.'),
        tr('All vacancies are filled within the region.'),
        tr('Incoming Neanderthal bands fill 10% of vacancies on average.'),
      ][index],
    ) +
    '<svg class="chart" viewBox="0 0 300 106" width="100%" role="img" aria-label="' +
    tr('Neanderthal bands and mixed boundaries over five millennia') +
    '"><path d="M0 2H300M0 52H300M0 102H300" stroke="#ffffff30"/>' +
    curve('n', '#64e5d6') +
    curve('boundaries', '#ffad61') +
    '</svg>' +
    line(tr('45,000 years ago'), tr('40,000 years ago')) +
    line('<span style="color:#64e5d6">●</span> ' + tr('Neanderthal bands'), '90 → ' + last.n) +
    line(
      '<span style="color:#ffad61">●</span> ' + tr('Mixed boundaries'),
      '2 → ' + last.boundaries,
    ) +
    sub(tr('After 5,000 years')) +
    pack([
      [tr('Sapiens'), 100 - last.n],
      [tr('Neanderthal'), last.n],
      [tr('Arrivals'), last.arrivals],
    ]) +
    line(
      tr('N. ancestry in sapiens bands'),
      last.inSapiens === null ? '—' : (100 * last.inSapiens).toFixed(2) + '%',
    ) +
    para(
      tr(
        'The 100 bands form a ring. Mixed boundaries count neighboring bands of different affiliations.',
      ) +
        ' ' +
        (local
          ? tr('A vacancy goes to a neighbor unless a band arrives from outside.')
          : tr('Any other band can fill a vacancy unless a band arrives from outside.')),
    ) +
    para(
      tr(
        'Both populations have the same odds of losing a site. Each generation includes 12 resettlements. Limited mixing can preserve ancestry when a band disappears.',
      ),
    ) +
    para(
      tr(
        'Band counts, exchange rates and the starting split are assumptions. This is a test of migration and chance. It cannot determine the historical cause of disappearance.',
      ),
    )
  )
}
