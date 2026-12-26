import test from 'node:test'
import assert from 'node:assert/strict'
import { perspective, spatial, landscape, syllables, activitySounds } from '../src/soundScene.js'
import { cues } from '../src/audio/cues.js'
import { speak } from '../src/mind.js'

const lens={x:0,z:0,angle:0,distance:8}
const adult=()=>({id:3,born:-100000,thirst:40,hunger:20})

test('camera distance crossfades smoothly in both directions',()=>{
  let mix=perspective(0)
  for(let distance=1;distance<301;distance++) {
    const next=perspective(distance)
    assert.ok(next.music>=mix.music && next.music-mix.music<.03)
    assert.ok(next.world<=mix.world && mix.world-next.world<.04)
    assert.ok(next.detail<=mix.detail && mix.detail-next.detail<.03)
    mix=next
  }
  assert.equal(mix.detail,0)
  assert.ok(mix.music>mix.world && perspective(10).world>perspective(10).music)
  const right=spatial(lens,6,0,10)
  const left=spatial({...lens,angle:Math.PI},6,0,10)
  assert.equal(left.pan,-right.pan)
  assert.equal(left.gain,right.gain)
  assert.equal(spatial(lens,14,0,10).gain,0)
})

test('only nearby active sources are audible, accelerated weather is stable',()=>{
  const hearth={x:3,z:0,fire:1,size:6}
  const banks=[{x:-3,z:0},{x:7,z:4}]
  const scene=(sun,wet,fast)=>landscape({tribes:[hearth]},lens,banks,sun,wet,fast).beds
  const sunny=scene(1,false,false)
  assert.ok(sunny.fire[0]>0 && sunny.fire[1]>0 && sunny.river[1]<0)
  assert.equal(sunny.night[0]+sunny.rain[0],0)
  hearth.fire=0
  const storm=scene(0,true,false)
  assert.ok(storm.night[0]>0 && storm.rain[0]>0)
  assert.equal(storm.day[0]+storm.fire[0],0)
  assert.deepEqual(scene(1,true,true),scene(0,false,true))
})

test('foot contacts, drinking and hunting have cooldowns and no backlog',()=>{
  const listen=activitySounds(), person=adult(), pose={stridePhase:0}
  const w={time:1}, positions=new Map([[person,[0,0,1,pose]]])
  const keys=(at,moving=true,distance=10)=>listen(w,positions,{...lens,distance},at,1,moving).map(c=>c.key)
  assert.deepEqual(keys(0),[])
  pose.stridePhase=4
  assert.deepEqual(keys(.1),['step2'])
  pose.stridePhase=7
  assert.deepEqual(keys(.2),[])
  person.action='drink'
  keys(.5)
  person.thirst=0
  assert.deepEqual(keys(1),['drink'])
  assert.deepEqual(keys(5),[])
  pose.run=1
  pose.thrust=.8
  assert.deepEqual(keys(6),['spear','pant'])
  assert.deepEqual(keys(7,false),[])
  assert.deepEqual(keys(19,true,90),[])
  w.time+=60
  pose.thrust=pose.run=0
  pose.stridePhase=9
  assert.deepEqual(keys(20),[])
})

test('speech follows actual communicated words without changing the model or replaying forecasts',()=>{
  const listen=activitySounds()
  const p={...adult(),words:{prey:{form:'umka',count:1}}}
  const peer={words:structuredClone(p.words),bonds:{}}
  const w={time:8,people:[p,peer]}, control=structuredClone(w)
  const hear=t=>listen(w,new Map([[p,[0,0,0,{}]]]),lens,t,1,true)
  assert.deepEqual(hear(0),[])
  w.time++
  control.time++
  speak(control,...control.people,'prey')
  assert.deepEqual(hear(1),[])
  w.time++
  control.time++
  speak(w,p,peer,'prey')
  assert.deepEqual(hear(3)[0].parts,['low_um','low_ka'])
  assert.deepEqual(hear(7),[])
  assert.deepEqual(w,control)
  assert.deepEqual(syllables('unknown'),[])
  for (const prefix of ['low_','high_']) {
    const forms=Object.keys(cues).filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length))
    assert.equal(forms.length,16)
    for (const first of forms) for (const second of forms)
      assert.deepEqual(syllables(first+second),[first,second])
  }
})

test('a nocturnal howl carries beyond the immediate circle of activity',()=>{
  const positions=new Map([[{type:'animal',uid:3,kind:7},[22,0,0,{}]]])
  const listen=activitySounds(), w={time:8}
  assert.deepEqual(listen(w,positions,lens,1,1,true),[])
  assert.equal(listen(w,positions,lens,2,0,true)[0].key,'howl')
  assert.deepEqual(listen(w,positions,lens,24,0,true),[])
})

test('the same fire is equally audible at six metres on different regional grids', () => {
  for (const metre of [1/261, 1/1000]) {
    const mix = x => landscape({tribes:[{x:x*metre,z:0,size:1,fire:1}]},
      {...lens,metre}, [], 1, false, false).beds.fire
    assert.ok(Math.abs(mix(6)[0] - .48*spatial(lens,6,0,11).gain) < 1e-10)
    assert.equal(mix(20)[0],0)
  }
})
