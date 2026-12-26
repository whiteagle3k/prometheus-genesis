import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { watchWorld } from '../src/annualPersistence.js'
import { tick } from '../src/world.js'
import { island } from '../src/terrain.js'
import { sceneMetre } from '../src/sceneScale.js'
import { choreograph } from '../src/staging.js'
import { dist } from '../src/island.js'
import { fish } from '../src/harvest.js'
import { realTime, playbackFor, speedAt, quickRates } from '../src/timeZoom.js'
import { Timeline } from '../src/timeline.js'

test('Watch places dry camps and individual fishing stances on the rendered shoreline', () => {
  const w = watchWorld(78), m = sceneMetre(w)
  const {height,layout} = island(new Scene(),w.sites,false,m)
  assert.equal(w.tribes.length,6)
  for(const c of w.tribes) {
    assert.ok(dist(c,c.spring)/m < 50)
    assert.ok(height(c.x,c.z)>0)
    for(const hut of layout(c)) assert.ok(height(hut.x,hut.z)>0)
  }
  let most = 0
  for(let i=0;i<12;i++){
    const poses=choreograph(w,layout,undefined,null,m)
    const groups = new Map()
    for(const p of w.people){
      if(p.action!=='fish' || p.work?.at!==w.time) continue
      const pose=poses.get(p.id), reach=w.fish.find(r=>r.uid===p.work.uid)
      assert.ok(pose.fishing)
      assert.ok(dist(p,reach)/m < .061)
      const {x,z,a}=pose
      assert.ok(height(x,z)>0)
      assert.ok(height(x+Math.sin(a)*m,z+Math.cos(a)*m)<0)
      assert.ok(height(reach.pool.x,reach.pool.z)<0)
      const group=groups.get(reach)??[]
      for(const other of group) assert.ok(dist(other,pose)>1.2*m)
      group.push(pose)
      most=Math.max(most,group.length)
      groups.set(reach,group)
    }
    tick(w)
  }
  assert.ok(most>=3)
})

test('Fishing requires travel all the way to the water, including repeat casts', () => {
  for(const seed of [78,731,6648]){
    const w=watchWorld(seed), m=sceneMetre(w)
    const p={...w.people[0],x:w.fish[0].x+10*m,z:w.fish[0].z,load:0,work:null}
    let casts=0
    w.onBankHour=()=>assert.fail('Remote fishing')
    fish(w,p,w.fish[0],()=>{})
    assert.equal(p.work,null)
    delete w.onBankHour
    w.onCast=(person,bank)=>{
      assert.ok(dist(person,bank)<=.06*m)
      casts++
    }
    for(let i=0;i<48;i++) tick(w)
    assert.ok(casts>0)
  }
})

test('Watch replays use the same bank rules and the slowest stop is wall-clock time',()=>{
  const w=watchWorld(78)
  assert.ok(Timeline.fresh(w).origin.rules.riverside)
  assert.equal(speedAt(0,w),realTime)
  assert.equal(quickRates[0],1)
  for(const rate of quickRates) assert.ok(Math.abs(playbackFor(rate)/3*3600-rate)<1e-8)
})
