import test from 'node:test'
import assert from 'node:assert/strict'
import { caption } from '../src/filmCopy.js'
import { filmStories } from '../src/filmStories.js'
import { setLanguage, translate as tr } from '../src/i18n.js'
import { create, tick } from '../src/world.js'

test('Film captions follow the actual hunt, handoff and arrival without anticipating delivery', () => {
  const w = create(6648, 12, {
    avoidCamps:true,
    climate: true, audit: true, trace: true, demography: true, magic: true,
    cooperation: true, exchange: true, crystalCulture: true, specialize: true, innovation: true,
  })
  const film = filmStories()
  const at = {}
  while (w.time <= 17) {
    const shot = film.update(w,3)
    at[w.time] = caption(w,shot)
    tick(w)
  }
  assert.equal(at[8].title,'Meiron')
  assert.match(at[8].detail,/Wild boar/)
  assert.match(at[9].detail,/Who takes it home/)
  assert.equal(at[10].title,'Meiron → Yaram')
  assert.equal(at[12].title,'Yaram')
  assert.match(at[12].detail,/meat back to Heron/)
  assert.match(at[17].detail,/meat reached Heron/)
})

test('All four languages identify the same people, prey and technique without modifying their names', () => {
  const w = { time:21, weather:0 }
  const subject = { name:'Луна', id:2, action:'fire' }
  const teacher = { name:'Sol', id:1 }
  const camp = { name:'Nara' }
  const shots = [
    {kind:'wolf',subject:{kind:7},partner:{kind:0}},
    {kind:'teach',subject,partner:teacher,tech:'ash'},
    {kind:'carry',subject,camp,load:-4},
    {kind:'fire',subject:{fuel:4}},
    {kind:'camp',subject:camp},
    {kind:'shelter',subject:{...subject,action:'sleep',bed:{x:1,z:0},x:1,z:0}},
  ]
  const baseline = structuredClone(shots)
  const distinct = shots.map(()=>new Set())
  try {
    for (const language of ['en','ru','zh','ko']) {
      setLanguage(language,false)
      const rows = shots.map((s,i)=>{
        const c = caption(w,s)
        assert.ok(c.title && c.detail)
        assert.doesNotMatch(c.detail,/undefined|NaN|[<>]/)
        distinct[i].add(c.detail)
        return c
      })
      assert.equal(rows[0].title,tr('Gray wolf'))
      assert.ok(rows[0].detail.toLowerCase().includes(tr('Red deer').toLowerCase()))
      assert.equal(rows[1].title,subject.name)
      assert.ok(rows[1].detail.includes(teacher.name))
      assert.ok(rows[1].detail.includes(tr('Banked embers')))
      assert.ok(rows[2].detail.includes(camp.name))
      assert.ok(rows[2].detail.toLowerCase().includes(tr('water')))
      assert.equal(rows[4].title,camp.name)
    }
  } finally {
    setLanguage('en',false)
  }
  assert.ok(distinct.every(set=>set.size===4))
  assert.deepEqual(shots,baseline)
  assert.deepEqual(caption(w,null),{title:'',detail:''})
})
