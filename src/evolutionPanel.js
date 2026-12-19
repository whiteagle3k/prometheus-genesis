import { variants, traitHistory, traitRanking, demographics } from './evolution.js'
import { traits } from './traits.js'
import { techniques } from './innovation.js'
import { html } from './names.js'
import { YEAR } from './species.js'
const num = (n) => (n == null ? '—' : n.toFixed(1))
const delta = (n) => (n == null ? '—' : (n >= 0.05 ? '+' : '') + num(n))
const percentage = (v) => (v == null ? '—' : num(v * 100) + '%')
const source = (url, name) =>
  '<a class="source" href="' + url + '" target="_blank" rel="noopener noreferrer">' + name + ' ↗</a>'
export const knowHow = (p) => Object.keys(p.know ?? {}).map((k) => techniques[k].name)
export function evolution(
  w,
  page,
  focus,
  watching,
  { line, para, btn, tabs, sub, pack, date, hour, start, training },
) {
  const top = tabs(['Inheritance', 'Inventions', 'Evidence'], page, 'evo')
  const live = w.people.filter((p) => !p.died)
  const skip = (at, p, label) =>
    at >= start ? btn('inspect:' + at + ':' + p.id, label, label, 'wide') : para('Before this branch')
  const watch = (kind, label) =>
    training
      ? ''
      : watching
        ? btn('pause', 'Stop', 'Stop observing', 'wide')
        : btn('watchEvolution:' + kind, label, label, 'wide')
  if (page === 2) {
    const d = demographics(w)
    const survival = (label, s, ref) =>
      line(label, percentage(s.share) + ' / ' + ref) +
      '<small>' +
      s.survived +
      ' of ' +
      s.n +
      ' eligible births</small>'
    return (
      top +
      sub('Survival · Island / comparison') +
      survival('To age 15', d.age15, '57%') +
      survival('To age 45', d.age45, '36%') +
      para(
        'Only births far enough in the past count. Founders are excluded. Compare with five documented groups of recent hunter-gatherers. These averages cannot tell us the exact rates on a prehistoric island.',
      ) +
      source(
        'https://gurven.anth.ucsb.edu/sites/default/files/sitefiles/papers/GurvenKaplan2007pdr.pdf#page=7',
        'Gurven & Kaplan · Table 2',
      ) +
      sub('Parent age at birth') +
      line('Mother', num(d.mother) + ' / 23.2 yr') +
      line('Father', num(d.father) + ' / 30.7 yr') +
      line('Births observed', d.births) +
      line('Mean gap between births', num(d.spacing) + ' yr') +
      para(
        'The comparison uses estimates from human DNA across the last 250,000 years. A mixed island with no immigration is a different setting.',
      ) +
      source('https://pubmed.ncbi.nlm.nih.gov/36608127/', 'Wang et al. · Generation times') +
      sub('Check your assumptions') +
      para(
        w.demography
          ? 'This run uses an age pattern based on Hadza data. Part of the comparison comes from the same study. Agreement here is a calibration check.'
          : 'This run uses the earlier survival rules. Check how many children reach adulthood.',
      ) +
      para('Try several seeds. Which gaps stay in the same direction?')
    )
  }
  if (page === 1) {
    const lab = w.innovation
    if (!lab)
      return (
        top +
        sub('How does a skill spread?') +
        para(
          'This world tracks signals and practice only. For invention trials, choose World setup → Launch → Foragers + inventions. Save your world first if you want to keep it.',
        ) +
        (training ? '' : btn('wizard', 'World setup', 'World setup', 'wide')) +
        para(
          'This experimental setting tests how a technique might appear, spread by contact and disappear when its last user dies.',
        )
      )
    const found = Object.entries(lab.first)
    return (
      top +
      sub('Learning by doing') +
      pack([
        ['Trials', lab.attempts],
        ['Failed', lab.failures],
        ['Techniques', found.length],
      ]) +
      line('Lessons', lab.lessons) +
      line('Between camps', lab.crossings) +
      line('Uses', lab.uses) +
      (found.length < Object.keys(techniques).length
        ? watch('invention', 'Watch for a new technique')
        : '') +
      para(
        'Trying an idea takes work, wood and energy. These eight possible techniques are model choices. Their dates and effects are hypothetical.',
      ) +
      (found.length
        ? ''
        : para(
            'People need firsthand experience before experimenting at a lit hearth. Watch a fire keeper or a wood gatherer.',
          )) +
      found
        .reverse()
        .map(([id, e]) => {
          const r = techniques[id],
            p = w.people[e.id],
            s = lab.stats[id],
            carriers = live.filter((a) => a.know?.[id])
          const f = s.firstLesson
          return (
            '<div class="discovery">' +
            sub(r.name) +
            line('First observed', date(e.at)) +
            line(p.name, html(w.tribes[e.tribe].name)) +
            (r.needs.length
              ? para('Builds on ' + r.needs.map((k) => techniques[k].name).join(' and ') + '.')
              : '') +
            para(r.effect) +
            line('Living practitioners', carriers.length || 'Lost') +
            line('Camps with practitioners', new Set(carriers.map((a) => a.tribe)).size) +
            line('Independent discoveries', s.discoveries) +
            line('Uses', s.uses) +
            skip(e.at, p, 'See ' + p.name + ' invent it') +
            (f
              ? skip(f.at, w.people[f.id], w.people[f.teacher].name + ' teaches ' + w.people[f.id].name)
              : '') +
            '</div>'
          )
        })
        .join('') +
      source('https://www.nature.com/articles/s41598-020-61839-w', 'Real evidence · Twisted fibres')
    )
  }
  const { events, ranks } = variants(w),
    ranked = traitRanking(w)
  const chosen = ranked.find((r) => r.key === focus) ?? ranked[0]
  const data = traitHistory(w, chosen.key).filter((s) => s.value != null)
  const min = Math.max(0, Math.floor(Math.min(...data.map((p) => p.value)) - 1))
  const max = Math.min(100, Math.ceil(Math.max(...data.map((p) => p.value)) + 1))
  const route = data
    .map(({ value, at }) =>
      [3 + (294 * (at - 8)) / Math.max(1, w.time - 8), 6 + (57 * (max - value)) / (max - min)].join(
        ',',
      ),
    )
    .join(' ')
  let gen = 0
  for (const p of live) gen = Math.max(gen, p.generation)
  return (
    top +
    sub('Change since the founding camps') +
    pack([
      ['Deepest generation', gen || '—'],
      ['Births', w.counts.births],
      ['Mutations', events],
    ]) +
    watch('mutation', 'Watch for a new mutation') +
    sub(traits[chosen.key]) +
    line('Founders → living today', num(chosen.start) + ' → ' + num(chosen.current)) +
    '<svg class="evoChart" viewBox="0 0 300 70" role="img" aria-label="Mean inherited score over time"><path d="M3 6H297 M3 35H297 M3 63H297" stroke="#ffffff26"/><polyline fill="none" stroke="#82e6d3" stroke-width="2.5" points="' +
    route +
    '"/></svg>' +
    '<small>Score range ' +
    min +
    '–' +
    max +
    ' · ' +
    ((w.time - 8) / YEAR).toFixed(1) +
    ' years since settlement</small>' +
    para(
      'A shift can come from chance, survival or differences in family size. It does not prove that a trait helped.',
    ) +
    (w.genetics?.trace
      ? sub('Follow a changed copy') +
        line('Changes still carried', ranks.length + ' / ' + events) +
        (ranks
          .slice(0, 3)
          .map(({ founder: p, people, change: m }) => {
            const relative = people.find((id) => id !== p.id)
            return (
              '<div class="discovery">' +
              line(traits[m.key], people.length + ' living') +
              line(p.name + ' · ' + date(p.born), num(m.before / 10) + ' → ' + num(m.value / 10)) +
              skip(p.born, p, 'See the birth of ' + p.name) +
              (relative != null
                ? btn(
                    'person:' + relative,
                    'Follow carrier',
                    'Follow descendant · ' + w.people[relative].name,
                    'wide',
                  )
                : '') +
              '</div>'
            )
          })
          .join('') || para('No new copies are carried by living people yet.')) +
        para(
          'The numbers show one copied value. Eight copies contribute to a trait. A new change can die out in a single generation.',
        )
      : '') +
    sub('Pick a score · Change in points') +
    ranked
      .map(({ key, change }) =>
        btn(
          'score:' + key,
          traits[key],
          '<span>' + traits[key] + '</span><b>' + delta(change) + '</b>',
          'rankScore' + (chosen.key === key ? ' active' : ''),
        ),
      )
      .join('')
  )
}
