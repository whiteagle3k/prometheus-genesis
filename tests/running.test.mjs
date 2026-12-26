import test from 'node:test'
import assert from 'node:assert/strict'
import { watchWorld } from '../src/annualPersistence.js'
import { tick } from '../src/world.js'
import { sceneMetre } from '../src/sceneScale.js'
import { dist } from '../src/island.js'
import { gait, gaits, strain, followTrail } from '../src/running.js'
import { sampleMotion, motionTrack } from '../src/animalMotion.js'
import { forecast } from '../src/observation.js'
import { choreograph, shelters } from '../src/staging.js'
import { Timeline } from '../src/timeline.js'
import { species } from '../src/species.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' vs '+b)
function preview(w){
  const m=sceneMetre(w)
  const layout=c=>shelters(c,()=>1,m)
  return forecast(w,layout,undefined,choreograph(w,layout,undefined,null,m),m)
}

test('Moving speeds are in metres per second, with recovery and a separate burst for every species',()=>{
  const w=watchWorld(78), m=sceneMetre(w)
  assert.equal(gaits.length,species.length)
  for(const [kind,[walk,run]] of gaits.entries()){
    const a=w.animals.find(a=>a.kind===kind)
    assert.ok(walk>0 && run>walk)
    if(!a)continue
    const base=gait(w,a)
    a.exertion={at:w.time,load:.6}
    assert.ok(gait(w,a).run<base.run)
    near(strain({...w,time:w.time+7},a),0)
  }
  const wolf=w.animals.find(a=>a.kind===7)
  const a={...wolf,genes:{agility:.5},born:-100000,condition:1,exertion:null}
  const to={x:a.x+15*m,z:a.z}
  const route=motionTrack(w,a,a,to,[],[],m)
  const start=route.keys.at(-2).second
  near(dist(a,sampleMotion(route,(start+1)/3600))/m,8.7/3.6)
  near(dist(to,sampleMotion(route,1)),0)
  assert.equal(sampleMotion(route,1).walk,0)
})

test('Preview and live pursuit agree at contact without changing the decision stream',()=>{
  const w=watchWorld(78)
  assert.equal(Timeline.fresh(w).origin.rules.metricWildlife,true)
  while(w.time<15)tick(w)
  const before=JSON.stringify(w)
  const tracks=preview(w),m=sceneMetre(w)
  assert.equal(JSON.stringify(w),before)
  const c=tracks.chases.find(c=>c.contact && c.seconds>0)
  assert.ok(c)
  const actor=id=>tracks.runs.get(w.animals.find(a=>a.uid===id))
  const t=(c.at+c.seconds)/3600
  const wolf=sampleMotion(actor(c.hunter),t)
  const prey=sampleMotion(actor(c.prey),t)
  near(dist(wolf,prey)/m,c.gap)
  assert.ok(c.gap<=1.10001)
  assert.ok(dist(sampleMotion(actor(c.hunter),c.at/3600),wolf)/m<=c.metres+.001)
  tick(w)
  assert.deepEqual(tracks.chases,w.chases)
})

test('A tracker follows successive flushes, pays stamina and cannot continue on empty reserves',()=>{
  const w=watchWorld(731,false,false),m=sceneMetre(w)
  while(w.time<36)tick(w)
  const p=w.people[14], before=p.stamina
  const tracks=preview(w)
  tick(w)
  assert.equal(p.tracking.at,w.time)
  assert.ok(p.tracking.bouts>1 && p.tracking.metres>4000)
  const end=sampleMotion(tracks.runs.get(p),1)
  near(dist(end,p),0)
  near(end.travelled/m,p.tracking.metres)
  const uid=p.tracking.uid
  tick(w)
  assert.equal(p.tracking.uid,uid)
  assert.equal(p.tracking.hours,2)
  assert.ok(p.stamina<before)
  const prey=w.animals.find(a=>a.uid===uid)
  assert.ok(strain(w,prey)>0)
  assert.equal(followTrail({...w,time:w.time+1},{...p,stamina:0},prey),undefined)
})

test('A sustained hunt can reach spear distance after hours, with no free kill at the initial sighting',()=>{
  // Preserve the original three-hour pursuit as a legacy replay fixture.
  const legacy=Timeline.fresh(watchWorld(3701,false,false))
  delete legacy.origin.rules.handSpears
  delete legacy.origin.rules.timedFishing
  const w=legacy.restart(3701).current
  while(w.time<80)tick(w)
  const p=w.people[2], stamina=p.stamina
  tick(w)
  const prey=w.animals.find(a=>a.uid===p.tracking.uid)
  assert.ok(prey && !prey.dead)
  tick(w)
  assert.equal(p.tracking.outcome,'tracking')
  assert.ok(!prey.dead)
  tick(w)
  assert.equal(p.tracking.hours,3)
  assert.equal(p.tracking.outcome,'reach')
  assert.ok(p.stamina<stamina && p.tracking.total>20000)
  assert.ok(dist(p,prey)/sceneMetre(w)<=2.1)
  assert.equal(prey.attempt,w.time)
})
