import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tick } from '../src/world.js'
import { hydrate } from '../src/resources.js'
import { opening, scenes, moment } from '../experiments/first-rain/weather.js'

test('First rain keeps the natural branch identical and spends the same two climate draws', () => {
  const start = opening(6648)
  const before = structuredClone(start)
  const control = hydrate(structuredClone(start))
  const initial = moment(start)
  assert.deepEqual([initial.hour,initial.spring,initial.food,initial.meiron], [239,33,37,['home','fish',2]])
  assert.deepEqual([68,69,70].map(id => start.people[id].name), ['Meiron','Bani','Yaram'])
  for (const delay of [false,true]) {
    const branch = scenes(start,delay)
    const frames = []
    for (const w of branch) {
      if (!delay) {
        while (control.time < w.time) tick(control)
        assert.deepEqual(w,control)
      }
      if (w.time === 287) assert.deepEqual(w.climate,control.climate)
      frames.push(moment(w))
    }
    assert.deepEqual(frames.map(f => f.hour),[240,250,258,263,264,274,282,287])
    assert.deepEqual(frames.map(f => f.rain),delay ? [0,0,0,0,1,1,1,1] : [1,1,1,1,0,0,0,0])
    assert.equal(frames[0].spring, delay ? 60 : 96)
    assert.equal(frames[4].spring,110)
    assert.equal(frames[2].meiron[0],delay ? 'fish' : 'fire')
    assert.equal(frames[2].yaram[0],delay ? 'hunt' : 'home')
    assert.equal(frames[6].bani[1],delay ? 'water' : 'meat')
    assert.deepEqual([frames[3].fish-initial.fish, frames[7].fish-frames[3].fish, frames[7].food],
      delay ? [12,2,34] : [2,10,39])
    assert.deepEqual(structuredClone(start),before)
  }
})

test('No qualifying pair leaves the first spring alone', () => {
  assert.equal(opening(6606),null)
})
