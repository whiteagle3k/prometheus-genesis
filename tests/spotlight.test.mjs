import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, age } from '../src/world.js'
import { nextSubject, moment } from '../src/spotlight.js'
import { pose } from '../src/motion.js'
import { setLanguage } from '../src/i18n.js'

test('An opening hunt follows a real decision and its recorded outcome, independent of presentation', () => {
  const make = () => create(731, 12, { climate: true, audit: true, trace: true, demography: true })
  const w = make(),
    ref = make()
  const p = nextSubject(w, null)
  assert.equal(p.name, 'Ruta')
  assert.equal(age(w, p), 28)
  assert.equal(p.action, 'hunt')
  assert.notEqual(nextSubject(w, p.id).action, 'hunt')
  const labels = new Set()
  for (const lang of ['ru', 'zh', 'ko', 'en']) {
    setLanguage(lang, false)
    const [, label, state] = moment(w, p)
    assert.equal(state, 'guess')
    labels.add(label)
  }
  assert.equal(labels.size, 4)
  tick(w)
  tick(ref)
  assert.equal(moment(w, p)[2], 'caught')
  assert.equal(p.hunting, null)
  assert.deepEqual(w, ref)
  tick(w)
  assert.equal(moment(w, p)[0], 'butcher')
  assert.equal(moment(w, p)[2], undefined)
})

test('A status is local to the person and hour. No active person is invented.', () => {
  const p = { id: 0, action: 'hunt', memory: [{ at: 4, text: 'Wild boar escaped' }], tribe: 0 }
  const w = { time: 4, people: [p], tribes: [{ name: 'Home' }] }
  assert.equal(moment(w, p)[2], 'escaped')
  w.time++
  assert.equal(moment(w, p)[2], undefined)
  p.action = 'sleep'
  assert.equal(nextSubject(w), p)
  p.died = 4
  assert.equal(nextSubject(w), undefined)
})

test('Visual gestures use the running clock, actual work site and current hour', () => {
  for (const action of ['hunt', 'wood', 'fish', 'forage', 'butcher']) {
    const p = { id: 5, action, work: { at: 8, action } }
    const a = pose(p, 8, 1, 0, false)
    assert.equal(a.task, action)
    assert.notEqual(a.right, pose(p, 8, 1.3, 0, false).right)
    assert.deepEqual(a, pose(p, 8, 1, 0, false))
    assert.equal(pose(p, 9, 1, 0, false).task, '')
    p.action = 'home'
    assert.equal(pose(p, 8, 1, 0, false).task, '')
  }
})

test('Field notes follow the actual party, search and return in all four languages', () => {
  const camp = {name:'Flint'}
  const w = {time:100,tribes:[camp]}
  const p = {tribe:0,expedition:{},action:'explore',reason:'Building a hunting shelter'}
  const headlines = new Set()
  for (const language of ['ru','zh','ko','en']) {
    setLanguage(language,false)
    const [topic,label] = moment(w,p)
    assert.equal(topic,'expedition')
    headlines.add(label)
  }
  assert.equal(headlines.size,4)
  p.action='hunt'
  p.reason='Following tracks'
  assert.deepEqual(moment(w,p),['stalk','Following tracks'])
  delete p.expedition
  camp.relocation={}
  p.action='settle'
  assert.deepEqual(moment(w,p),['relocation','Camp on the move'])
  camp.relocation.returning=true
  assert.deepEqual(moment(w,p),['relocation','Returning to camp'])
})
