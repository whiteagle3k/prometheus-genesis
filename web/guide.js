import { localize } from './language.js'
import { illustration } from './guide-art.js'

export const expeditions = [
  {
    key: 'traveler', launch: 'lab', title: 'Whose camp? Whose ancestors?',
    question: 'A traveler joins another camp. What changes on the day he moves?',
    options: ['His ancestors', 'His home'], answer: 1,
    explanation: 'His home changes. Follow him until a child is born and compare the two parents’ origins.',
    clue: 'Follow the traveler, then look for his child.',
  },
  {
    key: 'wolves', launch: 'chase', title: 'The final sprint',
    question: 'The pack closes in on an Alpine ibex. Who wins this chase?',
    options: ['The ibex', 'The wolves'], answer: 0,
    explanation: 'The ibex escapes. Even a failed hunt costs energy. Choose “Next chase” to follow another hunt.',
    clue: 'Watch the gap between the wolf and the ibex until the scene pauses.',
  },
  {
    key: 'voice', launch: 'ideas', title: 'Did you say “to”?',
    question: 'Tar uses “to” for prey. When he recognizes Erma’s call, how many people in camp know the signal?',
    options: ['Two', 'Four'], answer: 1,
    explanation: 'Tar and Dala use it first. Veya learns it from Dala. Erma makes four.',
    clue: 'Choose “Next event” twice. Count the speakers at each stop.',
  },
  {
    key: 'bark', launch: 'cord', title: 'The sixth branch',
    question: 'Oya can tie six branches together with bark cord. How many does she collect the first time she uses it?',
    options: ['One branch', 'Six branches'], answer: 0,
    explanation: 'Just one. The cord increases carrying capacity from five to six. It cannot make more wood.',
    clue: 'Compare carrying capacity with the actual load.',
  },
  {
    key: 'roots', launch: 'tree', title: 'Three generations',
    question: 'Losa is Shamar’s grandmother. Which parent links them in the family tree?',
    options: ['Tar', 'Veya'], answer: 1,
    explanation: 'Follow Shamar to Veya, then to Losa. Switch to the camp view and look for Veya’s sibling.',
    clue: 'Trace two links up from Shamar to Losa.',
  },
  {
    key: 'dusk', launch: 'race', title: 'Dinner before dark',
    question: 'Your runner has a full load of fish. When does your team score?',
    options: ['At the river', 'At the store'], answer: 1,
    explanation: 'Only food delivered and kept counts. A lighter load close to camp can beat a big catch far away.',
    clue: 'Pick a camp and a runner. Watch the score at delivery.',
  },
]

// Only predictions live in the tab. Reloading a scene starts a fresh guest world.
const storage = 'evosim-guide-v1'
const answers = new Map()
try {
  const saved = JSON.parse(sessionStorage.getItem(storage))
  for (const { key } of expeditions) {
    const guess = saved?.[key]
    if ([0, 1].includes(guess?.choice) && typeof guess.checked === 'boolean')
      answers.set(key, guess)
  }
} catch {}

function quiz(item) {
  const guess = answers.get(item.key)
  const checked = guess?.checked
  const result = checked ? (guess.choice === item.answer ? 'Correct!' : 'A surprise!') : ''
  return `<h2>${item.title}</h2><p id="question-${item.key}">${item.question}</p>
    <div class="predictions" role="group" aria-labelledby="question-${item.key}">
    ${item.options.map((label, i) => `<button data-guess="${i}" aria-pressed="${guess?.choice === i}"
      ${checked ? 'disabled' : ''} class="${checked && item.answer === i ? 'right' : ''}">${label}</button>`).join('')}</div>
    <div class="answer" role="status" tabindex="-1">${checked ?
      `<strong>${result}</strong> <span>${item.explanation}</span>` : ''}</div>
    <div class="expedition-actions"><a class="btn small" href="#guide/${item.key}">Open in 3D →</a>
    <button class="link" data-check ${!guess ? 'disabled' : ''}>${checked ? 'Try again' : 'Check answer'}</button></div>`
}

const tally = () => [...answers.values()].filter(g => g.checked).length

export function guide() {
  return `<section class="guide">
    <div class="guide-head"><div><h1>Field guide</h1><a href="#inventions">Invention stories</a>
    <p>Try the quiz. Pick an answer, watch in 3D and come back to check. You spend nothing and the scene plays out on its own.</p></div>
    <div class="guide-progress"><span>Explored</span> <b>${tally()} / ${expeditions.length}</b>
    <progress max="${expeditions.length}" value="${tally()}" aria-label="Explored"></progress></div></div>
    <div class="expeditions">${expeditions.map((item, index) =>
      `<section class="expedition" data-trip="${item.key}">
        <a class="poster" aria-label="${item.title}" href="#guide/${item.key}">${illustration(item.key)}<b>0${index + 1}</b></a>
        <div class="quiz">${quiz(item)}</div>
      </section>`).join('')}</div>
    <div class="guide-notes">
      <section><h3>Island or history?</h3><p>These scenes use selected starting conditions. Other worlds can turn out differently.</p>
      <p>One real child had a Neanderthal mother and a Denisovan father. <a href="https://www.nature.com/articles/s41586-018-0455-x">Read the study</a>. Our island is an imagined meeting place. The simulation cannot show where the child lived.</p></section>
      <section><h3>More to try</h3><p>Press <kbd>T</kbd> to change the pace, <kbd>E</kbd> to inspect evolution or <kbd>B</kbd> to compare two futures in Sandbox. In the Fate guest trial you start with 10 crystals. Earn more by completing goals and spend them on decisions without a preview. Leaving or reloading resets your progress and crystals.</p>
      <a class="link" href="#play">Set up a world →</a></section>
    </div></section>`
}

export function bindGuide(root, resume) {
  const grid = root.querySelector('.expeditions')
  grid.onclick = event => {
    const button = event.target.closest('button')
    if (!button) return
    const card = button.closest('[data-trip]')
    const item = expeditions.find(x => x.key === card.dataset.trip)
    const previous = answers.get(item.key)
    let focus
    if (button.hasAttribute('data-guess')) {
      answers.set(item.key, { choice: Number(button.dataset.guess), checked: false })
      focus = '[aria-pressed=true]'
    } else if (previous?.checked) {
      answers.delete(item.key)
      focus = '[data-guess]'
    } else if (previous) {
      previous.checked = true
      focus = '.answer'
    }
    try { sessionStorage.setItem(storage, JSON.stringify(Object.fromEntries(answers))) } catch {}
    const body = card.querySelector('.quiz')
    body.innerHTML = quiz(item)
    localize(body)
    body.querySelector(focus).focus({ preventScroll: true })
    root.querySelector('.guide-progress b').textContent = tally() + ' / ' + expeditions.length
    root.querySelector('.guide-progress progress').value = tally()
  }
  if (resume) {
    const link = grid.querySelector(`[data-trip="${resume.key}"] .btn`)
    link.closest('.expedition').scrollIntoView({ block: 'center' })
    link.focus({ preventScroll: true })
  }
}
