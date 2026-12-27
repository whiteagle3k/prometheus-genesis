import test from 'node:test'
import assert from 'node:assert/strict'
import { watchWorld } from '../src/annualPersistence.js'
import { activePace, sampleWalk, walkingTrack, walkingPace } from '../src/walking.js'
import { sceneMetre } from '../src/sceneScale.js'
import { settleStride } from '../src/motion.js'
import { CollisionField } from '../src/collisions.js'
import { dist } from '../src/island.js'
import { forecast } from '../src/observation.js'
import { choreograph, shelters } from '../src/staging.js'
import { Timeline } from '../src/timeline.js'
import { create, tick } from '../src/world.js'

const near = (a,b) => assert.ok(Math.abs(a-b)<1e-6, a+' vs '+b)
const walker = { id: 5, born: -30*365*24, body:{pace:2.9,loaded:.85}, stamina:100 }
const from={x:0,z:0}

test('Walking speed is metric across maps, with load, wounds and stamina applied once',()=>{
  for (const w of [{time:8},{time:8,region:{km:.261}},{time:8,setup:{geo:'earth',region:{km:120}}}]) {
    const m=sceneMetre(w)
    near(activePace(w,walker)/m/60,58.8)
    near(walkingPace(w,1)/m,3000)
    near(walkingPace(w,4)/m,4000)
    near(activePace(w,{...walker,wound:12,load:2,stamina:0})/m/60,58.8*.65*.85*.72)
    const track=walkingTrack(w,walker,from,{x:40*m,z:0})
    near(sampleWalk(track,30/3600).x/m,29.4)
    near(sampleWalk(track,41/3600).x/m,40)
    near(sampleWalk(track,1).x/m,40)
  }
})

test('A walk visits route corners and reaches the endpoint after finishing work',()=>{
  const w={time:8}, m=sceneMetre(w)
  const corner={x:10*m,z:0}, end={x:10*m,z:20*m}
  const path=walkingTrack(w,walker,from,end,[corner])
  near(sampleWalk(path,10/3528).x/m,10)
  near(sampleWalk(path,15/3528).z/m,5)
  const after=walkingTrack(w,{...walker,action:'fish',work:{action:'fish',at:8}},from,end,[corner])
  near(sampleWalk(after,.5).travelled,0)
  near(dist(sampleWalk(after,1),end),0)
})

test('Feet follow resolved metres at 1× even across cycle wrap and irregular frames',()=>{
  const m=1/265, field=new CollisionField(()=>true,m)
  let time=0, cycles=0
  for (let i=0;i<=1200;i++) {
    const previous=field.prior.get(walker)
    const dt=i===0 ? 0 : (i%2 ? .03 : .07)/3600
    time+=dt
    const box=field.solve([{owner:walker,x:time*3900*m,z:0,rx:.3*m,rz:.3*m,pace:3900*m}],dt).get(walker)
    const frame={walk:1,facing:0,travelled:0}
    settleStride(box,previous,frame,dt,m,m)
    if(previous) cycles+=(box.cycles-previous.cycles+50)%50
    near(box.x/m,3900*time)
  }
  near(cycles,65/1.32)
})

test('Watch 78 walks at the profile pace and preserves checkpoints and the hourly decision clock',()=>{
  const w=watchWorld(78), m=sceneMetre(w)
  const layout=c=>shelters(c,()=>1,m)
  const scene=choreograph(w,layout,undefined,null,m)
  const p=w.people[22], at=scene.get(p.id)
  const tracks=forecast(w,layout,undefined,scene,m)
  const leg=tracks.walks.get(p)
  assert.ok(leg)
  near(dist(at,sampleWalk(leg,1/60))/m,activePace(w,p)/m/60)
  assert.equal(w.time,8)
  const timeline=Timeline.fresh(w)
  assert.equal(timeline.origin.rules.metricWalking,true)
  const legacy={...timeline.origin.rules}
  delete legacy.metricWalking
  const projected=sampleWalk(leg,1)
  tick(w)
  near(dist(projected,w.people[22]),0)
  assert.equal(w.time,9)
  const old=Timeline.fresh(create(78,timeline.origin.size,legacy))
  assert.equal(old.current.metricWalking,undefined)
  const restored=Timeline.restore(JSON.parse(JSON.stringify(old.snapshot())))
  assert.equal(restored.restart(78).first,old.first)
  assert.equal(restored.current.metricWalking,undefined)
  assert.equal(timeline.restart(78).first,timeline.first)
})

test('Watch 78 scouts throughout the hour without slowing strides or changing route length',()=>{
  const w=watchWorld(78), m=sceneMetre(w), p=w.people[22]
  const layout=c=>shelters(c,()=>1,m)
  const scene=choreograph(w,layout,undefined,null,m)
  const leg=forecast(w,layout,undefined,scene,m).walks.get(p)
  assert.ok(leg.search)
  let last=0, idle=0, longest=0, walking=0
  for(let second=1;second<=3600;second++){
    const step=sampleWalk(leg,second/3600)
    const advance=(step.travelled-last)/m
    assert.ok(advance>=-1e-8 && advance<=leg.speed/m/3600+1e-8)
    if(advance<1e-8){
      assert.ok(step.paused)
      longest=Math.max(longest,++idle)
    }else{
      idle=0
      if(advance>.99*leg.speed/m/3600)walking++
    }
    last=step.travelled
  }
  assert.ok(walking>600 && longest>10 && longest<65)
  near(last,leg.length)
  const replay=sampleWalk(leg,.57)
  sampleWalk(leg,.17)
  assert.deepEqual(sampleWalk(leg,.57),replay)
  const direct=walkingTrack(w,{...p,action:'return'},scene.get(p.id),leg.points.at(-1))
  assert.equal(direct.search,undefined)
  near(sampleWalk(direct,direct.duration).travelled,direct.length)
})

test('Autonomous scouts stop proposing the destination once they reach it',()=>{
  const w=watchWorld(731)
  while(w.time<29)tick(w)
  const p=w.people[26]
  near(dist(p,p.trek),0)
  const at={x:p.x,z:p.z}
  tick(w)
  assert.equal(p.action,'return')
  assert.ok(dist(at,p)>0)
})
