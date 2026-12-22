import { translate as tr } from './i18n.js'
import { populations, shares, dominant } from './ancestry.js'
import { defaultSetup } from './scenarios.js'
import { html } from './names.js'
import { YEAR } from './species.js'

export const labSeed = 6
export const labSetup = () => ({
  ...defaultSetup(),
  bands: [
    { kind: 1, size: 12 },
    { kind: 2, size: 12 },
    { kind: 0, size: 12 },
  ],
  sites: [
    { x: -51, z: 11 },
    { x: -58, z: 26 },
    { x: 60, z: 5 },
  ],
})

// A selected teaching seed. Never create an event or change anyone's decisions.
export function findMove(w) {
  return w.movements.find(
    (m) =>
      m.kind === 'migration' &&
      dominant(w.people[m.ids[0]]) === 1 &&
      dominant(w.tribes[m.to]) === 2,
  )
}
export function findChild(w) {
  const m = findMove(w)
  if (!m) return
  const mover = m.ids[0]
  return w.people.find(
    (p) =>
      p.born > m.at &&
      p.parents.includes(mover) &&
      p.parents.some((id) => w.people[id].denisovan === 1),
  )
}
export function evidence(w, step) {
  const move = findMove(w)
  if (!move) return null
  if (step === 0) return { at: move.at, id: move.ids[0] }
  const p = findChild(w)
  return p ? { at: p.born, id: p.id } : null
}
export function notebook() {
  return { step: 0, predictions: [], running: false, answer: null, limit: 8 + 5 * YEAR }
}
export function originsCard(values) {
  return (
    '<div class="pedigree"><div>' +
    values.map((n, i) => '<i class="kind' + i + '" style="width:' + 100 * n + '%"></i>').join('') +
    '</div>' +
    values
      .map(
        (n, i) =>
          '<span class="kind' +
          i +
          '">' +
          tr(populations[i]) +
          ' <b>' +
          (n * 100).toFixed(1) +
          '%</b></span>',
      )
      .join('') +
    '</div>'
  )
}

const predictions = [
  ['His family origins change too.', 'His home changes. His family origins stay the same.'],
  ['Only the new camp’s founders count.', 'Each parent contributes half of the family tree.'],
]
export function lesson(w, lab, { btn, para, line, date, hour, sub }) {
  const action = (a, s) => btn(a, s, s, 'wide labChoice')
  const step = lab.step,
    choice = lab.predictions[step]
  const move = findMove(w),
    person = move && w.people[move.ids[0]]
  const child = findChild(w)
  const stamp = (at) => date(at) + ' · ' + hour(at)
  const header =
    '<div class="lessonSteps">' +
    [tr('Move'), tr('Family'), tr('Evidence')]
      .map(
        (s, i) =>
          '<span class="' + (step >= i ? 'done' : '') + '">' + (i + 1) + ' · ' + s + '</span>',
      )
      .join('') +
    '</div>'
  const quit = btn(
    'leaveLab',
    tr('Return to your own simulation'),
    tr('Return to my world'),
    'wide',
  )
  if (step === 2) {
    const answers = [
      tr('Every family lived like this one.'),
      tr('A Neanderthal and a Denisovan could have a child together.'),
      tr('The child lived in the mother’s camp.'),
    ]
    return (
      header +
      sub(tr('A clue in a bone')) +
      para(
        tr(
          'Scientists studied DNA in a small bone fragment from Denisova Cave. They found that the person’s mother was Neanderthal and the father Denisovan.',
        ),
      ) +
      '<a class="source" href="https://www.nature.com/articles/s41586-018-0455-x" target="_blank" rel="noopener noreferrer">' +
      tr('Read the study · Slon et al., Nature (2018) ↗') +
      '</a>' +
      sub(tr('What does the find show?')) +
      answers.map((s, i) => action('conclude:' + i, s)).join('') +
      (lab.answer === 1
        ? '<div class="insight">' +
          tr('Case solved') +
          '</div>' +
          para(
            tr(
              'One family shows what was possible. It cannot tell us how often it happened or where the child lived. In our model a baby joins the mother’s camp. That is a rule we chose.',
            ),
          ) +
          para(
            tr(
              'Try a new world with the camps farther apart. Predict whether the first move will take longer. Repeat with several seeds to test your idea.',
            ),
          ) +
          action('retryLab', tr('Repeat this investigation'))
        : lab.answer != null
          ? para(
              lab.answer === 0
                ? tr('One person is a small sample. Which claim needs just one example?')
                : tr('The DNA tells us about parents. Can it tell us where someone slept?'),
            )
          : '') +
      quit
    )
  }
  const clues = step === 0 ? evidence(w, 0) : evidence(w, 1)
  const question =
    step === 0
      ? sub(tr('Does moving change your roots?')) +
        para(
          tr(
            'Three camps share an island. Flint starts with Neanderthals, Cedar with Denisovans and Lake with Homo sapiens. Denisovans were close relatives of Neanderthals.',
          ),
        ) +
        para(tr('Imagine a man from Flint joins Cedar. What happens to his family tree?'))
      : sub(tr('Two parents, one home')) +
        para(
          tr(
            'Imagine {0} has a child with a Denisovan. Which ancestors will the child have in this model?',
            html(person?.name ?? tr('a Neanderthal')),
          ),
        )
  const controls =
    choice == null
      ? predictions[step].map((s, i) => action('predict:' + i, tr(s))).join('')
      : '<p class="guess">' + tr('You predicted') + ' · ' + tr(predictions[step][choice]) + '</p>'
  let result = ''
  if (choice != null) {
    if (!clues) {
      result = lab.running
        ? para(tr('Observing the island…') + ' ' + stamp(w.time))
        : w.time >= lab.limit
          ? para(
              tr('No matching event in five years. A missing event cannot prove it is impossible.'),
            ) + action('retryLab', tr('Restart the investigation'))
          : action('runLab', step === 0 ? tr('Watch for a move') : tr('Look for a child'))
    } else {
      const p = step === 0 ? person : child
      const title = choice === 1 ? tr('Your prediction fits') : tr('Check your prediction')
      result =
        '<div class="insight">' +
        title +
        '</div>' +
        para(stamp(clues.at)) +
        (step === 0
          ? line(tr('Traveler'), html(person.name)) +
            line(tr('Home'), html(w.tribes[move.from].name) + ' → ' + html(w.tribes[move.to].name))
          : '<div class="parents">' +
            child.parents
              .map(
                (id) =>
                  '<span>' +
                  html(w.people[id].name) +
                  '<small>' +
                  tr(populations[dominant(w.people[id])]) +
                  '</small></span>',
              )
              .join('<b>+</b>') +
            '</div>' +
            line(tr('Child'), html(child.name)) +
            line(tr('Birth camp'), html(w.tribes[child.birthCamp].name))) +
        originsCard(shares(p)) +
        para(
          step === 0
            ? tr('People can join a new community and keep the same parents.')
            : tr(
                'These shares describe a family tree. They do not measure DNA or determine what the child will learn.',
              ),
        ) +
        action('labPerson', tr('Inspect {0} at this hour', p.name)) +
        action(
          'nextLab',
          step === 0 ? tr('Next · Make a prediction') : tr('Compare with a real discovery'),
        )
    }
  }
  return (
    header +
    question +
    controls +
    result +
    para(
      tr(
        'Teaching run · Seed {0} was selected for these events. Your predictions do not change the simulation. Your own world is paused.', labSeed,
      ),
    ) +
    quit
  )
}
