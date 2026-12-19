import { populations, shares, dominant } from './ancestry.js'
import { defaultSetup } from './scenarios.js'
import { html } from './names.js'
import { YEAR } from './species.js'

export const labSeed = 4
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
      m.kind === 'migration' && dominant(w.people[m.ids[0]]) === 1 && dominant(w.tribes[m.to]) === 2,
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
          populations[i] +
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
    ['Move', 'Family', 'Evidence']
      .map(
        (s, i) => '<span class="' + (step >= i ? 'done' : '') + '">' + (i + 1) + ' · ' + s + '</span>',
      )
      .join('') +
    '</div>'
  const quit = btn('leaveLab', 'Return to your own simulation', 'Return to my world', 'wide')
  if (step === 2) {
    const answers = [
      'Every family lived like this one.',
      'A Neanderthal and a Denisovan could have a child together.',
      'The child lived in the mother’s camp.',
    ]
    return (
      header +
      sub('A clue in a bone') +
      para(
        'Scientists studied DNA in a small bone fragment from Denisova Cave. They found that the person’s mother was Neanderthal and the father Denisovan.',
      ) +
      '<a class="source" href="https://www.nature.com/articles/s41586-018-0455-x" target="_blank" rel="noopener noreferrer">Read the study · Slon et al., Nature (2018) ↗</a>' +
      sub('What does the find show?') +
      answers.map((s, i) => action('conclude:' + i, s)).join('') +
      (lab.answer === 1
        ? '<div class="insight">Case solved</div>' +
          para(
            'One family shows what was possible. It cannot tell us how often it happened or where the child lived. In our model a baby joins the mother’s camp. That is a rule we chose.',
          ) +
          para(
            'Try a new world with the camps farther apart. Predict whether the first move will take longer. Repeat with several seeds to test your idea.',
          ) +
          action('retryLab', 'Repeat this investigation')
        : lab.answer != null
          ? para(
              lab.answer === 0
                ? 'One person is a small sample. Which claim needs just one example?'
                : 'The DNA tells us about parents. Can it tell us where someone slept?',
            )
          : '') +
      quit
    )
  }
  const clues = step === 0 ? evidence(w, 0) : evidence(w, 1)
  const question =
    step === 0
      ? sub('Does moving change your roots?') +
        para(
          'Three camps share an island. Flint starts with Neanderthals, Cedar with Denisovans and Lake with Homo sapiens. Denisovans were close relatives of Neanderthals.',
        ) +
        para('Imagine a man from Flint joins Cedar. What happens to his family tree?')
      : sub('Two parents, one home') +
        para(
          'Imagine ' +
            html(person?.name ?? 'a Neanderthal') +
            ' has a child with a Denisovan. Which ancestors will the child have in this model?',
        )
  const controls =
    choice == null
      ? predictions[step].map((s, i) => action('predict:' + i, s)).join('')
      : '<p class="guess">You predicted · ' + predictions[step][choice] + '</p>'
  let result = ''
  if (choice != null) {
    if (!clues) {
      result = lab.running
        ? para('Observing the island… ' + stamp(w.time))
        : w.time >= lab.limit
          ? para('No matching event in five years. A missing event cannot prove it is impossible.') +
            action('retryLab', 'Restart the investigation')
          : action('runLab', step === 0 ? 'Watch for a move' : 'Look for a child')
    } else {
      const p = step === 0 ? person : child
      const title = choice === 1 ? 'Your prediction fits' : 'Check your prediction'
      result =
        '<div class="insight">' +
        title +
        '</div>' +
        para(stamp(clues.at)) +
        (step === 0
          ? line('Traveler', html(person.name)) +
            line('Home', html(w.tribes[move.from].name) + ' → ' + html(w.tribes[move.to].name))
          : '<div class="parents">' +
            child.parents
              .map(
                (id) =>
                  '<span>' +
                  html(w.people[id].name) +
                  '<small>' +
                  populations[dominant(w.people[id])] +
                  '</small></span>',
              )
              .join('<b>+</b>') +
            '</div>' +
            line('Child', html(child.name)) +
            line('Birth camp', html(w.tribes[child.birthCamp].name))) +
        originsCard(shares(p)) +
        para(
          step === 0
            ? 'People can join a new community and keep the same parents.'
            : 'These shares describe a family tree. They do not measure DNA or determine what the child will learn.',
        ) +
        action('labPerson', 'Inspect ' + p.name + ' at this hour') +
        action('nextLab', step === 0 ? 'Next · Make a prediction' : 'Compare with a real discovery')
    }
  }
  return (
    header +
    question +
    controls +
    result +
    para(
      'Teaching run · Seed 4 was selected for these events. Your predictions do not change the simulation. Your own world is paused.',
    ) +
    quit
  )
}
