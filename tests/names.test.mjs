import test from 'node:test'
import assert from 'node:assert/strict'
import { Timeline } from '../src/timeline.js'
import { create } from '../src/world.js'
import { defaultSetup } from '../src/scenarios.js'
import { html } from '../src/names.js'
test('Names are Unicode plain text and leave choices, defaults and geography intact', () => {
  const setup = defaultSetup()
  setup.bands[0].name = '  Нижний   Новгород '
  setup.bands[1].name = 'Saint-Jean-d’Angély'
  setup.bands[2].name = '  '
  setup.bands[3].name = 'A & B "Quay" <Old>'
  const w = create(21, 12, { setup }),
    baseline = create(21, 12, { setup: defaultSetup() })
  assert.equal(w.tribes[0].name, 'Нижний Новгород')
  assert.equal(w.tribes[1].name, 'Saint-Jean-d’Angély')
  assert.equal(w.tribes[2].name, 'Lake')
  assert.equal(html(w.tribes[3].name), 'A &amp; B &quot;Quay&quot; &lt;Old&gt;')
  assert.deepEqual(w.people, baseline.people)
  assert.deepEqual(w.sites, baseline.sites)
  assert.equal(w.seed, baseline.seed)
  setup.bands[0].name = 'x'.repeat(49)
  assert.throws(() => create(21, 12, { setup }))
})
test('Live renames replay at the right hour and never leak into a snapshot of the past', () => {
  const h = Timeline.fresh(create())
  const seek = (t, at) => {
    t.seek(at)
    t.rebuild(Infinity)
    return t.current.tribes[0].name
  }
  assert.ok(h.rename(0, 'Севастополь'))
  assert.ok(!h.rename(0, '   '))
  for (let i = 0; i < 24; i++) h.advance()
  assert.ok(h.rename(0, 'Балаклава'))
  assert.ok(h.rename(1, 'Porto'))
  for (let i = 0; i < 48; i++) h.advance()
  assert.equal(seek(h, 32), 'Балаклава')
  assert.equal(seek(h, 31), 'Севастополь')
  assert.equal(h.current.tribes[1].name, 'Cedar')
  assert.ok(!h.rename(0, 'Other'))
  const fromPast = Timeline.restore(h.snapshot(true))
  fromPast.advance()
  assert.equal(fromPast.current.tribes[0].name, 'Севастополь')
  h.advance()
  assert.equal(h.current.tribes[0].name, 'Балаклава')
  assert.equal(h.current.tribes[1].name, 'Porto')
  const t = Timeline.restore(h.snapshot())
  assert.equal(seek(t, 8), 'Севастополь')
  assert.equal(seek(t, 33), 'Балаклава')
  assert.ok(t.current.events.some((e) => e.text.startsWith('Flint ·')))
  assert.equal(seek(t, 80), 'Балаклава')
})
