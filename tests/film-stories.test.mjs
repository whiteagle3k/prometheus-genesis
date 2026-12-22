import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { defaultSetup, validateSetup } from '../src/scenarios.js'
import { filmStories } from '../src/filmStories.js'
import { wolfEncounter } from '../src/fieldNotes.js'
import { NatureRun } from '../src/natureRun.js'

const options = {
  audit:true, magic:true, cooperation:true, exchange:true, crystalCulture:true,
  trace:true, demography:true, specialize:true, innovation:true, climate:true,
}
const watch = () => create(6648,12,options)

test('Watch now follows one real kill through a handoff, without changing the model', () => {
  const film = filmStories(), w = watch(), control = watch()
  const opening = film.update(w,0)
  assert.equal(opening.kind,'hunt')
  assert.equal(opening.subject.name,'Meiron')
  const prey = opening.partner.uid
  for (let hour=8;hour<=17;hour++) {
    const s = film.update(w,0)
    assert.equal(s.key,opening.key)
    assert.equal(s.hunter.name,'Meiron')
    assert.equal(s.subject.name,hour<10?'Meiron':'Yaram')
    assert.equal(s.kind,hour===8?'hunt':hour<12?'cut':hour<17?'carry':'done')
    if (s.kind==='cut') assert.equal(s.partner.source,prey)
    if (hour>=12) {
      assert.equal(s.cargo,'meat')
      assert.equal(s.load,7)
      assert.equal(s.camp.name,'Heron')
    }
    for (let i=0;i<60;i++) assert.equal(film.update(w,0.05).key,opening.key)
    tick(w)
    tick(control)
  }
  assert.notEqual(film.update(w,0).key,opening.key)
  assert.deepEqual(w,control)
})

test('Pausing holds the subject, skipping and revisiting give independent, varied choices', () => {
  const film = filmStories(), w = watch()
  const first = film.update(w,0,0)
  assert.equal(first.subject,w.people[0])
  for (let i=0;i<600;i++) assert.equal(film.update(w,0).key,first.key)
  film.next()
  const second = film.update(w,0,0)
  assert.notEqual(first.subject,second.subject)
  assert.notEqual(first.key,second.key)
  film.reset()
  assert.equal(film.update(w,0,'camp:2').subject,w.tribes[2])
  film.reset()
  const starts = []
  for (let i=0;i<24;i++) {
    const s=film.update(w,3)
    if (starts.at(-1)?.key!==s.key) starts.push(s)
    tick(w)
  }
  assert.ok(starts.length>=4)
  assert.ok(starts.some(s=>s.kind==='shelter'))
  assert.ok(!starts.some((s,i)=>s.kind==='wild' && starts[i-1]?.kind==='wild'))
  const earlier = watch()
  const fresh = film.update(earlier,0)
  assert.equal(fresh.kind,'hunt')
  assert.equal(fresh.subject,earlier.people[68])
  assert.equal(fresh.elapsed,0)
})

test('Only an observed transfer can support a delivery or a teaching caption', () => {
  const w = watch(), film = filmStories()
  film.update(w)
  // Missing intermediate hours must not imply that a later carrier handled this kill.
  for (let i=0;i<6;i++) tick(w)
  const carrier = w.people.find(p=>p.load>0)
  const current = film.update(w,0,carrier.id)
  assert.equal(current.kind,'carry')
  assert.equal(current.hunter,undefined)
  carrier.cargo=null
  carrier.load=0
  carrier.action='flee'
  w.time++
  assert.notEqual(film.update(w,2).kind,'done')
  const a=w.people[0], b=w.people[1]
  a.know={ash:{at:w.time,teacher:b.id,uses:0}}
  a.x=b.x
  a.z=b.z
  film.reset()
  const taught=film.update(w,0,a.id)
  assert.equal(taught.kind,'teach')
  assert.equal(taught.tech,'ash')
  assert.equal(taught.partner,b)
  w.time++
  assert.notEqual(film.update(w,2).kind,'teach')
})

test('The camera uses the wolf’s current prey, and drops a vanished target', () => {
  const w=create(6648,12,{
    ...options,connections:'wildlands',households:'generations',alliances:true,
    setup:validateSetup(defaultSetup()),cycle:'full',adaptation:'regional',
    calibration:'combined',nutrition:true,foodWeb:'seasonal',
  })
  tick(w)
  const wolf=w.animals.find(a=>wolfEncounter(w,a))
  const film=filmStories(), s=film.update(w,0,'wild:'+wolf.uid)
  assert.equal(s.kind,'wolf')
  assert.equal(s.subject,wolf)
  assert.equal(s.partner,wolfEncounter(w,wolf))
  w.animals=w.animals.filter(a=>a!==s.partner)
  w.time++
  assert.notEqual(film.update(w,2).partner,s.partner)
})

test('Nature follows a live patch and never directs the camera back to an extinct flame', () => {
  const run = new NatureRun()
  while (run.current.time<288) run.step()
  const film=filmStories(), w=run.current
  assert.equal(film.update(w).kind,'fire')
  while (w.natureDynamics.fire.cells.length) {
    const s=film.update(w,1)
    if (s.kind==='fire') assert.ok(w.natureDynamics.fire.cells.includes(s.subject))
    run.step()
  }
  assert.notEqual(film.update(w,0).kind,'fire')
})
