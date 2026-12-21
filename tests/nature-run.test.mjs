import test from 'node:test'
import assert from 'node:assert/strict'
import { NatureRun, firstHour, horizon, readBookmark } from '../src/natureRun.js'
import { story, family, journal } from '../src/naturePanels.js'
import { translations } from '../src/natureText.js'
import { setLanguage } from '../src/i18n.js'
import { rand } from '../src/island.js'
import { front } from '../src/natureWeather.js'
import { zoneFor } from '../src/scenarios.js'

function advance(run, at, decisions=[]) {
  while (run.current.time < at) {
    const shift = run.canChoose && decisions[run.history.length] === 1
    assert.ok(run.step(shift))
  }
}

test('Season boundaries use the incoming rainfall distribution', () => {
  const w = { time: 575, climate: {} }
  const cutoff = zoneFor(w).rain[2]
  for (let seed=1;seed<500;seed++) {
    w.climate.seed = seed
    const copy = { seed }
    assert.equal(front(w),rand(copy)<cutoff && rand(copy)>=cutoff)
    assert.equal(w.climate.seed,seed)
  }
})

test('All episode labels preserve arguments in each translation', () => {
  const args = text => Array.from(text.matchAll(/\{\d+\}/g),m=>m[0]).sort()
  for (const [key,labels] of Object.entries(translations)) {
    assert.equal(labels.length,4,key)
    for (const label of labels) {
      assert.ok(label.length>0,key)
      assert.deepEqual(args(label),args(labels[0]),key)
    }
  }
})

test('Only complete bounded input tapes can resume', () => {
  const entry = {v:1,hour:239,choices:[],person:68}
  const parse = diff => readBookmark(JSON.stringify({...entry,...diff}))
  assert.deepEqual(parse({}),{hour:firstHour,choices:[],person:68})
  assert.ok(parse({hour:horizon-1,choices:Array(400).fill(1)}))
  for (const diff of [{v:2},{hour:240},{hour:238},{hour:horizon},{person:-1},
      {hour:288,choices:[1]},{hour:240,choices:[false]},{hour:240,choices:[2]}])
    assert.equal(parse(diff),null)
  assert.equal(readBookmark('invalid'),null)
})

test('The journal replays a protected past and resumes all six weather events', () => {
  const r = new NatureRun()
  const tape = [1,0,1,1,0,1]
  assert.equal(r.current.time,firstHour)
  assert.equal(r.canChoose,true)
  advance(r,240,tape)
  assert.equal(r.step(true),false)
  advance(r,287,tape)
  assert.equal(r.entry.after.food,34)
  assert.match(story(r,false),/After two nights/)
  assert.match(story(r,true),/Smoke on the ridge/)
  advance(r,300,tape)
  const fire = JSON.stringify(r.current)
  advance(r,1487,tape)
  r.person = 69
  assert.deepEqual(r.history.map(e=>e.kind),['rain','wind','river','cold','spring','drought'])
  const saved = r.bookmark(), last = r.latest
  for (const lang of ['en','ru','zh','ko']) {
    setLanguage(lang,false)
    for (const text of [story(r,false), family(r,69), journal(r,true,false)])
      assert.doesNotMatch(text,/undefined|NaN/)
  }
  setLanguage('en',false)
  advance(r,r.seek(287))
  assert.equal(r.canChoose,false)
  assert.equal(r.step(true),false)
  assert.doesNotMatch(story(r,true),/data-n="now"/)
  advance(r,r.seek(300))
  assert.ok(JSON.stringify(r.current)===fire)
  assert.equal(r.bookmark(),saved)
  r.seek(horizon)
  assert.equal(r.current,last)
  const restored = new NatureRun()
  const data = readBookmark(saved)
  restored.person=data.person
  advance(restored,data.hour,data.choices)
  assert.equal(restored.bookmark(),saved)
  assert.deepEqual(restored.history,r.history)
  assert.ok(JSON.stringify(restored.latest)===JSON.stringify(last))
})
