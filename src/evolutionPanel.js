import { translate as tr } from './i18n.js'
import { foundingValues, variants, traitHistory, traitRanking, demographics } from './evolution.js'
import { traits } from './traits.js'
import { techniqueName, effect } from './cultureLabels.js'
import { techniques } from './innovation.js'
import { html } from './names.js'
import { yearHours } from './species.js'
const num = (n) => (n == null ? '—' : n.toFixed(1))
const delta = (n) => (n == null ? '—' : (n >= 0.05 ? '+' : '') + num(n))
const percentage = (v) => (v == null ? '—' : num(v * 100) + '%')
const source = (url, name) =>
  '<a class="source" href="' +
  url +
  '" target="_blank" rel="noopener noreferrer">' +
  name +
  ' ↗</a>'
export const knowHow = (p,w) => Object.keys(p.know ?? {}).map(k => w ? techniqueName(w,k) : techniques[k].name)
export function evolution(
  w,
  page,
  focus,
  watching,
  { line, para, btn, tabs, sub, pack, date, hour, start, training },
) {
  const top = tabs([tr('Inheritance'), tr('Inventions'), tr('Evidence')], page, 'evo')
  const live = w.people.filter((p) => !p.died)
  const skip = (at, p, label) =>
    at >= start
      ? btn('inspect:' + at + ':' + p.id, label, label, 'wide')
      : para(tr('Before this branch'))
  const watch = (kind, label) =>
    training
      ? ''
      : watching
        ? btn('pause', tr('Stop'), tr('Stop observing'), 'wide')
        : btn('watchEvolution:' + kind, label, label, 'wide')
  if (page === 2) {
    const d = demographics(w)
    const survival = (label, s, ref) =>
      line(label, percentage(s.share) + ' / ' + ref) +
      '<small>' +
      tr('{0} of {1} eligible births', s.survived, s.n) +
      '</small>'
    return (
      top +
      sub(tr('Survival · Island / comparison')) +
      survival(tr('To age 15'), d.age15, '57%') +
      survival(tr('To age 45'), d.age45, '36%') +
      para(
        tr(
          'Only births far enough in the past count. Founders are excluded. Compare with five documented groups of recent hunter-gatherers. These averages cannot tell us the exact rates on a prehistoric island.',
        ),
      ) +
      source(
        'https://gurven.anth.ucsb.edu/sites/default/files/sitefiles/papers/GurvenKaplan2007pdr.pdf#page=7',
        tr('Gurven & Kaplan · Table 2'),
      ) +
      sub(tr('Parent age at birth')) +
      line(tr('Mother'), num(d.mother) + ' / ' + tr('{0} yr', 23.2)) +
      line(tr('Father'), num(d.father) + ' / ' + tr('{0} yr', 30.7)) +
      line(tr('Births observed'), d.births) +
      line(tr('Mean gap between births'), num(d.spacing) + ' ' + tr('yr')) +
      para(
        tr(
          'The comparison uses estimates from human DNA across the last 250,000 years. A mixed island with no immigration is a different setting.',
        ),
      ) +
      source('https://pubmed.ncbi.nlm.nih.gov/36608127/', tr('Wang et al. · Generation times')) +
      sub(tr('Check your assumptions')) +
      para(
        w.demography
          ? tr(
              'This run uses an age pattern based on Hadza data. Part of the comparison comes from the same study. Agreement here is a calibration check.',
            )
          : tr(
              'This run uses the earlier survival rules. Check how many children reach adulthood.',
            ),
      ) +
      para(tr('Try several seeds. Which gaps stay in the same direction?'))
    )
  }
  if (page === 1) {
    const lab = w.innovation
    if (!lab)
      return (
        top +
        sub(tr('How does a skill spread?')) +
        para(
          tr(
            'This world tracks signals and practice only. For invention trials, choose World setup → Launch → Foragers + inventions. Save your world first if you want to keep it.',
          ),
        ) +
        (training ? '' : btn('wizard', tr('World setup'), tr('World setup'), 'wide')) +
        para(
          tr(
            'This experimental setting tests how a technique might appear, spread by contact and disappear when its last user dies.',
          ),
        )
      )
    const found = Object.entries(lab.first)
    return (
      top +
      sub(tr('Learning by doing')) +
      pack([
        [tr('Trials'), lab.attempts],
        [tr('Failed'), lab.failures],
        [tr('Techniques'), found.length],
      ]) +
      line(tr('Lessons'), lab.lessons) +
      line(tr('Between camps'), lab.crossings) +
      line(tr('Uses'), lab.uses) +
      (w.community ?
        (w.living ? line(tr('Choices informed by delayed outcomes'),w.community.stats.policyPicks) +
          line(tr('Dangerous encounters with prey'),w.community.stats.strike+w.community.stats.track+w.community.stats.retreat) +
          line('Gemini Decision 2 · '+tr('Dangerous encounters with prey'),w.community.stats.scoutTeacher) : '') +
        (w.foraging?.memory ? line(tr('Visits to places learned at camp'),w.community.stats.storyVisits) : '') +
        (w.exchange ? line(tr('Food delivered between camps'),Math.round(w.exchange.stats.delivered)+' kcal') : '') : '') +
      (w.adaptiveCulture ?
        line(tr('Tools assembled again'), w.adaptiveCulture.repairs) +
        line(tr('Lessons from older generations'), w.adaptiveCulture.generational) +
        line(tr('Signals borrowed across camps'), w.adaptiveCulture.borrowed) +
        line(tr('Phrases inferred from familiar words'), w.adaptiveCulture.inferred) : '') +
      (w.openCulture || found.length < Object.keys(techniques).length
        ? watch('invention', tr('Watch for a new technique'))
        : '') +
      para(
        tr(
          w.adaptiveCulture ? 'People combine materials, replace worn tools and pass on techniques through practice.' :
          w.openCulture ? 'People test ways to shape wood. A design must improve on what they know. Repeated demonstrations can pass it on.' :
          'Trying an idea takes work, wood and energy. These eight possible techniques are model choices. Their dates and effects are hypothetical.',
        ),
      ) +
      (found.length
        ? ''
        : para(
            tr(
              'People need firsthand experience before experimenting at a lit hearth. Watch a fire keeper or a wood gatherer.',
            ),
          )) +
      found
        .reverse()
        .map(([id, e]) => {
          const r = lab.designs?.[id] ?? techniques[id],
            p = w.people[e.id],
            s = lab.stats[id],
            carriers = live.filter((a) => a.know?.[id])
          const f = s.firstLesson
          return (
            '<div class="discovery">' +
            sub(techniqueName(w,id)) +
            line(tr('First observed'), date(e.at)) +
            line(p.name, html(w.tribes[e.tribe].name)) +
            (r.needs.length
              ? para(tr('Builds on {0}.', r.needs.map(k => techniqueName(w,k)).join(' + ')))
              : '') +
            para(effect(r)) +
            line(tr('Living practitioners'), carriers.length || tr('Lost')) +
            line(tr('Camps with practitioners'), new Set(carriers.map((a) => a.tribe)).size) +
            line(tr('Independent discoveries'), s.discoveries) +
            line(tr('Uses'), s.uses) +
            skip(e.at, p, tr('See {0} invent it', p.name)) +
            (f
              ? skip(
                  f.at,
                  w.people[f.id],
                  tr('{0} teaches {1}', w.people[f.teacher].name, w.people[f.id].name),
                )
              : '') +
            '</div>'
          )
        })
        .join('') +
      source(
        'https://www.nature.com/articles/s41598-020-61839-w',
        tr('Real evidence · Twisted fibres'),
      )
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
    sub(tr('Change since the founding camps')) +
    (w.bands ? line(tr('Changed leaders'),w.bands.stats.successions)+
      line(tr('Visits leading to settlement'),w.bands.stats.mutualMoves)+
      line(tr('Camp mergers'),w.bands.stats.fusions)+
      line(tr('Parents born in different camps'),w.bands.stats.crossBirths)+
      (w.genetics ? line(tr('Founding variants still present'),percentage(foundingValues(w)))+
        para(tr('Share of original trait variants still found in living people. Each variant counts once at its own position.')) : '') : '') +
    pack([
      [tr('Deepest generation'), gen || '—'],
      [tr('Births'), w.counts.births],
      [tr('Mutations'), events],
    ]) +
    para(
      tr(
        'A trait is a feature like strength. A mutation is a change in a copy a child inherits. A carrier is someone with that copy.',
      ),
    ) +
    watch('mutation', tr('Watch for a new mutation')) +
    sub(tr(traits[chosen.key])) +
    line(tr('Founders → living today'), num(chosen.start) + ' → ' + num(chosen.current)) +
    '<svg class="evoChart" viewBox="0 0 300 70" role="img" aria-label="' +
    tr('Mean inherited score over time') +
    '"><path d="M3 6H297 M3 35H297 M3 63H297" stroke="#ffffff26"/><polyline fill="none" stroke="#82e6d3" stroke-width="2.5" points="' +
    route +
    '"/></svg>' +
    '<small>' +
    tr('Score range {0}', min + '–' + max) +
    ' · ' +
    tr('{0} years since settlement', ((w.time - 8) / yearHours(w)).toFixed(1)) +
    '</small>' +
    para(
      tr(
        'A shift can come from chance, survival or differences in family size. It does not prove that a trait helped.',
      ),
    ) +
    (w.genetics?.trace
      ? sub(tr('Follow a changed copy')) +
        line(tr('Changes still carried'), ranks.length + ' / ' + events) +
        (ranks
          .slice(0, 3)
          .map(({ founder: p, people, change: m }) => {
            const relative = people.find((id) => id !== p.id)
            return (
              '<div class="discovery">' +
              line(tr(traits[m.key]), tr('{0} living', people.length)) +
              line(p.name + ' · ' + date(p.born), num(m.before / 10) + ' → ' + num(m.value / 10)) +
              skip(p.born, p, tr('See the birth of {0}', p.name)) +
              (relative != null
                ? btn(
                    'person:' + relative,
                    tr('Follow carrier'),
                    tr('Follow descendant') + ' · ' + w.people[relative].name,
                    'wide',
                  )
                : '') +
              '</div>'
            )
          })
          .join('') || para(tr('No new copies are carried by living people yet.'))) +
        para(
          tr(
            'The numbers show one copied value. Eight copies contribute to a trait. A new change can die out in a single generation.',
          ),
        )
      : '') +
    sub(tr('Pick a score · Change in points')) +
    ranked
      .map(({ key, change }) =>
        btn(
          'score:' + key,
          tr(traits[key]),
          '<span>' + tr(traits[key]) + '</span><b>' + delta(change) + '</b>',
          'rankScore' + (chosen.key === key ? ' active' : ''),
        ),
      )
      .join('')
  )
}
