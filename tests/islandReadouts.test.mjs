import test from 'node:test'
import assert from 'node:assert/strict'
import { annualIsland, studyVariants } from '../src/annualPersistence.js'
import { foodPanel } from '../src/nutritionPanel.js'
import { setLanguage, translate as tr } from '../src/i18n.js'
import { yearHours } from '../src/species.js'

const ui = {
  sub: text => '<h3>' + text + '</h3>',
  para: text => '<p>' + text + '</p>',
  pack: entries => entries.map(pair => pair.join('=')).join(' '),
  btn: (id, title) => '<button data-a="' + id + '">' + title + '</button>',
}
const panel = (w, referenceCopy = false) => foodPanel(w, { ...ui, referenceCopy })

test('Study copies distinguish A from the older D and localize the four live panels', () => {
  const arms = ['combined', ...studyVariants]
  const worlds = arms.map(arm => annualIsland(13883, arm))
  assert.doesNotMatch(panel(worlds[0]), /Previous rules|Wood mice/)
  try {
    for (const language of ['en', 'ru', 'zh', 'ko']) {
      setLanguage(language, false)
      for (const [i, w] of worlds.entries()) {
        const html = panel(w, i === 0)
        assert.doesNotMatch(html, /undefined|NaN|Infinity/)
        assert.ok(html.startsWith('<h3>' + 'ABCD'[i] + ' · '))
        assert.ok(html.includes(' · 13883</h3>'))
        assert.equal(html.includes('watchWild:mouse'), i === 1 || i === 2)
        assert.equal(html.includes(tr('Arrivals / chances to cross')), i === 2)
        const readings = html.split('<h3>' + tr('Energy from meals'))[0]
        if (language !== 'en') assert.doesNotMatch(readings.replace(/<[^>]+>/g, ''), /[A-Za-z]{5}/)
      }
    }
  } finally {
    setLanguage('en', false)
  }
})

test('Live readings separate pup attempts from total attempts and hide unavailable scenes', () => {
  const w = annualIsland(731, 'closed')
  const wolf = w.animals.find(a => a.kind === 7)
  const mice = w.frontier.mice
  wolf.born = w.time - yearHours(w) + 1
  Object.assign(mice, { attempts: 19, caught: 5, pupAttempts: 7, pupCaught: 2 })
  const before = JSON.stringify(w.frontier)
  const html = panel(w)
  assert.match(html, /Pups under one=1/)
  assert.match(html, /watchWild:pup/)
  assert.match(html, /Mice · all wolves<\/span><b>5 \/ 19/)
  assert.match(html, /Mice · pups only<\/span><b>2 \/ 7/)
  assert.equal(JSON.stringify(w.frontier), before)
  wolf.born--
  mice.patches = {}
  const depleted = panel(w)
  assert.match(depleted, /Wood mice=0/)
  assert.doesNotMatch(depleted, /watchWild:pup|watchWild:mouse/)
})
