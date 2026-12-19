import test from 'node:test'
import assert from 'node:assert/strict'
import { messages } from '../src/messages.js'
import { setLanguage, language, translate as tr, languagePicker } from '../src/i18n.js'
import { recordText } from '../src/recordText.js'
import { actions, plants } from '../src/world.js'
import { species, monthNames } from '../src/species.js'
import { techniques } from '../src/innovation.js'
import { traits } from '../src/traits.js'
import { choices } from '../src/experiments.js'
import { geographies, supplies, zones } from '../src/scenarios.js'
import { populations } from '../src/ancestry.js'
import { rate } from '../src/timeZoom.js'

const codes = ['ru', 'zh', 'ko']
const tokens = (text) => (text.match(/\{\d+\}/g) ?? []).sort()

test('English is the default even for unknown or prototype keys', () => {
  assert.equal(language, 'en')
  for (const key of [null, 'fr', '__proto__', 'constructor']) {
    setLanguage(key, false)
    assert.equal(language, 'en')
    assert.equal(tr('Day {0}', 3), 'Day 3')
  }
  assert.equal(rate(1), '1 h/s')
  assert.equal(
    recordText('Flint · at the hearth · 12 people', 'camp'),
    'Flint · at the hearth · 12 people',
  )
})

test('All translations keep their placeholders and are plain text', () => {
  for (const [key, values] of Object.entries(messages)) {
    assert.equal(values.length, 3, key)
    for (const text of values) {
      assert.ok(text.trim(), key)
      assert.doesNotMatch(text, /[<>"\u0000-\u001f]/, key)
      assert.deepEqual(tokens(text), tokens(key), key)
    }
  }
})

test('Dynamic labels from the model have translations', () => {
  const keys = [
    ...Object.values(actions),
    ...plants,
    ...monthNames,
    ...populations,
    ...species.map((s) => s.name),
    ...Object.values(traits),
    ...Object.values(techniques).flatMap((t) => [t.name, t.effect]),
    ...Object.values(choices).flatMap((c) => [c.name, c.text]),
    ...Object.values(geographies).flat(),
    ...Object.values(supplies).map((v) => v[0]),
    ...Object.values(zones).flatMap((z) => [z.name, ...z.seasons]),
  ]
  for (const key of keys) assert.ok(Object.hasOwn(messages, key), key)
})

test('Switching languages localizes events, controls and measurements while keeping literal names', () => {
  const camp = 'Food · $& {0} <站>'
  for (const code of codes) {
    setLanguage(code, false)
    assert.match(languagePicker(), new RegExp('value="' + code + '" selected'))
    assert.notEqual(rate(1), '1 h/s')
    assert.ok(recordText(camp + ' · at the hearth · 12 people', 'camp').includes(camp))
    assert.ok(recordText('Moving to ' + camp).includes(camp))
    assert.ok(recordText('New home · ' + camp).includes(camp))
    for (const text of [
      'Ara and Don · welcomed Mei',
      'Ara · died (old age)',
      'Ara · hunted wild boar',
      'Ara · caught the first trout',
      'Gray wolf · pursuing Mei',
      'Ara shared water with Mei',
      'Ara · Learned from Mei · Banked embers',
      'First signal “ka” at camp · water',
      'Ara · slip while fishing',
    ]) {
      const shown = recordText(text)
      assert.doesNotMatch(shown, /[a-z]{4}/, shown)
      if (text.includes('Ara')) assert.ok(shown.includes('Ara'))
    }
  }
  setLanguage('en', false)
})
