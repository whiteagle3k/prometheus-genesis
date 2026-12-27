import test from 'node:test'
import assert from 'node:assert/strict'
import {watchWorld} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {Timeline} from '../src/timeline.js'
import {fish} from '../src/harvest.js'
import {spearTargets,troutPortion} from '../src/riverFood.js'
import {fishingFrame,offshore,shoalTarget} from '../src/spearfishing.js'
import {sceneMetre} from '../src/sceneScale.js'
import {dist} from '../src/island.js'
import {forecast,installProjection,projectMotion} from '../src/observation.js'
import {choreograph,shelters} from '../src/staging.js'
import {carryingLimit} from '../src/annual.js'

test('After arrival real passes project through both the native wire format and the offline viewer',()=>{
  const w=watchWorld(78), m=sceneMetre(w)
  const layout=c=>shelters(c,()=>1,m)
  const poses=choreograph(w,layout,undefined,null,m)
  const wire=JSON.parse(JSON.stringify(projectMotion(w)))
  const offline=forecast(w,layout,undefined,poses,m)
  installProjection(w,wire)
  const tracks=forecast(w,layout,undefined,poses,m)
  assert.deepEqual(tracks.fishing,offline.fishing)
  const schools=new Map(w.fish.map(r=>[r.uid,r.available]))
  let arriving=0
  for(const [id,bout] of tracks.fishing){
    const p=w.people[id],leg=tracks.walks.get(p)
    const stance=tracks.poses.get(id)
    assert.equal(stance.bankId,bout.uid)
    if(bout.arrival>0){
      arriving++
      assert.ok(leg)
      assert.ok(3600*(leg.start+leg.duration)<=bout.passes[0].second)
      assert.equal(fishingFrame(bout,bout.arrival-.01),undefined)
    }
    const bank=w.fish.find(r=>r.uid===bout.uid)
    for(let i=0;i<32;i++)assert.ok(dist(stance,offshore(bank,m,i%8,i))/m>3)
    let last=bout.arrival-1
    for(const pass of bout.passes){
      assert.ok(pass.second>last && pass.second<3600)
      const strike=fishingFrame(bout,pass.second)
      assert.ok(strike.thrust>.8 && shoalTarget(strike))
      assert.equal(strike.caught-strike.landed,Number(pass.hit))
      if(pass.hit)schools.set(bout.uid,schools.get(bout.uid)-1)
      last=pass.second
    }
  }
  assert.ok(arriving>0)
  tick(w)
  for(const r of w.fish)assert.equal(r.available,schools.get(r.uid))
  for(const [id,bout] of tracks.fishing){
    const p=w.people[id]
    assert.deepEqual(bout.passes,p.lastFishing.passes)
    assert.equal(fishingFrame(bout,3600).landed,p.lastFishing.caught)
  }
})

test('Empty reaches, insufficient carrying room and a late arrival cannot grant free fish',()=>{
  const w=watchWorld(78),p=w.people[56],r=w.fish.find(a=>a.uid===p.work.uid)
  assert.deepEqual(spearTargets(w,p,r,'solo',3599),[])
  const dense=spearTargets(w,p,r,'solo')
  assert.ok(dense[0]<=5)
  r.amount=1
  assert.ok(spearTargets(w,p,r,'solo').length<=1)
  r.amount=0
  assert.deepEqual(spearTargets(w,p,r,'solo'),[])
  fish(w,p,r,()=>{})
  assert.equal(p.load,0)
  r.amount=100
  p.load=carryingLimit(p)-troutPortion(w,r).grams/2000
  p.cargo='fish'
  p.fishingAgain={uid:r.uid,until:w.time+1}
  fish(w,p,r,()=>{})
  assert.equal(r.available,100)
  assert.equal(p.lastFishing.passes.length,0)
})

test('Saved shore encounters and pre-change replays keep their own rules and stock',()=>{
  for(const modern of [false,true]){
    const t=Timeline.fresh(watchWorld(78,false,true,modern))
    const b=forecast(t.current).fishing.get(56)
    if(!modern)assert.deepEqual(b.passes.map(p=>p.second),[13,48,953,989,2230])
    t.advance()
    const saved=Timeline.restore(JSON.parse(JSON.stringify(t.snapshot())))
    const replay=saved.restart(78)
    assert.equal(!!replay.current.shoreFishing,modern)
    replay.advance()
    assert.deepEqual(replay.current.people[56].lastFishing,t.current.people[56].lastFishing)
    assert.deepEqual(replay.current.fish.map(r=>r.available),t.current.fish.map(r=>r.available))
  }
})
