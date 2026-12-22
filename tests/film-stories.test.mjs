import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick } from '../src/world.js'
import { defaultSetup, validateSetup } from '../src/scenarios.js'
import { filmStories } from '../src/filmStories.js'
import { wolfEncounter } from '../src/fieldNotes.js'
import { NatureRun } from '../src/natureRun.js'

const options = {
  avoidCamps:true,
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

test('A pin follows Meiron through a day and his own delivery, never the first carrier', () => {
  const film = filmStories(), w = watch(), control = watch()
  const first = film.update(w)
  const person = first.subject
  assert.ok(film.pin(true))
  assert.equal(film.update(w).key,first.key)
  for (let h=0;h<36;h++) {
    const s = film.update(w)
    assert.equal(s.subject,person)
    assert.equal(s.pinned,true)
    assert.equal(s.plan,Math.floor(h/5))
    assert.equal(s.elapsed,(h%5)*2)
    if (w.time===9) assert.equal(s.partner.source,first.partner.uid)
    if (w.time===10) assert.equal(s.kind,'hunt')
    if (w.time===12) {
      assert.equal(w.people[70].load,7)
      assert.notEqual(s.kind,'carry')
      assert.equal(s.load,undefined)
    }
    if (w.time===17) assert.notEqual(s.kind,'done')
    if (w.time===18 || w.time===22) assert.equal(s.kind,'shelter')
    if (w.time===20) assert.equal(s.subject.action,'eat')
    if (w.time===36 || w.time===40) {
      assert.equal(s.kind,w.time===36?'carry':'done')
      assert.equal(s.load,4)
      assert.equal(s.cargo,'meat')
    }
    for (let i=1;i<=16;i++) {
      const current = film.update(w,.125)
      assert.equal(current.subject,person)
      assert.equal(current.key !== s.key,(h+1)%5===0 && i===16)
    }
    tick(w)
    tick(control)
  }
  assert.deepEqual(w,control)
})

test('Pinning at handoff, paused changes of angle and resuming automatic direction', () => {
  const film = filmStories(), w = watch()
  film.update(w)
  tick(w)
  film.update(w,3)
  tick(w)
  const handoff = film.update(w,2)
  assert.equal(handoff.subject.name,'Yaram')
  assert.equal(handoff.hunter.name,'Meiron')
  assert.equal(film.pin(true),true)
  const still = film.update(w)
  assert.equal(still.key,handoff.key)
  assert.equal(still.hunter,undefined)
  assert.equal(still.plan,0)
  assert.equal(still.elapsed,0)
  for (let i=0;i<500;i++) assert.equal(film.update(w,0).key,still.key)
  film.next()
  const angle = film.update(w,0)
  assert.notEqual(angle.key,still.key)
  assert.equal(angle.subject,still.subject)
  assert.equal(angle.elapsed,0)
  assert.equal(angle.plan,1)
  assert.equal(w.time,10)
  assert.ok(film.pin(true))
  assert.equal(film.update(w,0).plan,1)
  assert.equal(film.pin(false),false)
  const released = film.update(w,0)
  assert.equal(released.pinned,false)
  assert.equal(released.key,angle.key)
  assert.equal(film.lost,false)
  film.next()
  assert.notEqual(film.update(w).subject,angle.subject)
})

test('Only living actors can be pinned and a profile choice wins over wildfire', () => {
  const film = filmStories(), w = watch()
  assert.equal(film.canPin,false)
  assert.equal(film.pin(true),false)
  assert.equal(film.update(w,0,'camp:2').kind,'camp')
  assert.equal(film.pin(true),false)
  film.reset()
  w.natureDynamics = {fire:{cells:[{x:10,z:10}]}}
  assert.equal(film.update(w,0,-1).kind,'fire')
  assert.equal(film.pin(true),false)
  film.reset()
  assert.equal(film.update(w,0,0).subject,w.people[0])
  assert.ok(film.pin(true))
  film.reset()
  assert.equal(film.pinned,false)
  assert.equal(film.canPin,false)
  const animal = w.animals[0]
  assert.equal(film.update(w,0,'wild:'+animal.uid).subject,animal)
  assert.ok(film.canPin)
  assert.ok(film.pin(true))
  film.next()
  assert.equal(film.update(w).subject,animal)
  w.animals = w.animals.filter(a=>a !== animal)
  w.time++
  assert.notEqual(film.update(w).subject,animal)
  assert.ok(film.lost)
  assert.equal(film.pinned,false)
})

test('Loss of an actor releases the pin once, without following a recycled ID or a carcass', () => {
  const w = watch(), film = filmStories()
  const boar = w.animals.find(a=>a.uid===w.people[68].hunting)
  film.update(w,0,'wild:'+boar.uid)
  film.pin(true)
  tick(w)
  assert.ok(boar.dead)
  assert.notEqual(film.update(w).subject,boar)
  assert.ok(film.lost)
  assert.equal(film.pinned,false)
  film.update(w)
  assert.equal(film.lost,false)
  for (const change of [ {died:w.time+1}, {born:700} ]) {
    film.reset()
    const original = film.update(w,0,0)
    film.pin(true)
    w.people[0] = {...original.subject,died:null,...change}
    w.time++
    const next = film.update(w)
    assert.notEqual(next.subject,w.people[0])
    assert.equal(film.pinned,false)
    assert.ok(film.lost)
    w.people[0] = original.subject
  }
})

test('A pin crosses the live replay boundary but resets on rewind or a different world', async () => {
  const { Timeline } = await import('../src/timeline.js')
  const film = filmStories(), t = Timeline.fresh(watch())
  for (let i=0;i<6;i++) t.advance()
  t.seek(t.latest.time-1)
  t.rebuild(Infinity)
  const before = film.update(t.current,0,68)
  assert.ok(film.pin(true))
  assert.ok(t.advance())
  const live = film.update(t.current,1)
  assert.notEqual(live.subject,before.subject)
  assert.equal(live.subject,t.latest.people[68])
  assert.equal(live.key,before.key)
  assert.equal(live.pinned,true)
  t.seek(t.start)
  t.rebuild(Infinity)
  assert.equal(film.update(t.current,0).pinned,false)
  assert.equal(film.lost,false)
  film.pin(true)
  const alternative = create(731,12,options)
  tick(alternative)
  assert.equal(film.update(alternative).pinned,false)
  assert.equal(film.lost,false)
})
