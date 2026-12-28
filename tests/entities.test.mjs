import {gunzipSync} from 'node:zlib'
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import WebSocket from 'ws'
import {createServer} from 'node:http'
import {freshWatch,watchWorld} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {Timeline} from '../src/timeline.js'
import {sense,signals,evaluate,prepareAgents,hasBatch} from '../src/entities.js'
import {available,participants} from '../web/participants.mjs'
import {validCommand,watchAgents,attachWatch} from '../web/watchAgents.mjs'
import {inheritLoad,burden} from '../src/recessive.js'
import {decisionsFor} from '../src/living.js'
import council from '../src/watch78.json' with {type:'json'}
import {choreograph,shelters} from '../src/staging.js'
import {forecast,installProjection,projectMotion} from '../src/observation.js'
import {sampleMotion} from '../src/animalMotion.js'
import {sceneMetre} from '../src/sceneScale.js'

test('A cue affects only eligible neighbours, without recursively broadcasting',()=>{
  const w=watchWorld(78),a=w.animals.find(a=>a.kind===0)
  const [b,c]=w.animals.filter(x=>x!==a&&x.kind===0)
  w.animals=[a,b,c]
  w.people=[]
  const m=sceneMetre(w)
  a.flee=w.time+2
  Object.assign(b,{x:a.x,z:a.z})
  Object.assign(c,{x:a.x+500*m,z:a.z})
  const signal=signals(w).find(e=>e[0]===a.agent.id)
  assert.deepEqual(signal,[a.agent.id,b.agent.id,'alarm'])
  assert.ok(!signals(w).some(e=>e[1]===c.agent.id))
  const row=sense(w)[1]
  assert.equal(evaluate(row,signal)[1],'watch')
  assert.ok(evaluate(row)[2]<evaluate(row,signal)[2])
  a.kind=b.kind=7
  a.pack=1
  b.pack=2
  assert.equal(signals(w).length,0)
})

test('All Watch actors have private memory. A real decision recording replays after a seek',()=>{
  // The archived answers refer to pre-shore fishing observations. Recreate
  // their option signatures and reject stale suggestions in newer worlds.
  const recorded=()=>watchWorld(council.seed,false,true,false)
  const w=recorded(),history=Timeline.fresh(w)
  const actors=[...w.people,...w.animals]
  assert.equal(new Set(actors.map(a=>a.agent.id)).size,actors.length)
  assert.equal(new Set(actors.map(a=>a.agent)).size,actors.length)
  decisionsFor(w,{history:council.record})
  while(w.time<32)history.advance()
  assert.deepEqual(w.living.record,council.record)
  const learners=w.people.filter(a=>a.agent.advice)
  assert.ok(learners.length>1)
  assert.equal(new Set(learners.map(a=>a.agent.examples)).size,learners.length)
  assert.ok(w.animals.some(a=>a.agent.experience>0))
  const copy=Timeline.restore(JSON.parse(JSON.stringify(history.snapshot())))
  copy.seek(24)
  while(copy.pending)copy.rebuild(12)
  const reference=recorded()
  decisionsFor(reference,{history:council.record})
  while(reference.time<24)tick(reference)
  assert.deepEqual(copy.current.people.map(a=>a.agent),reference.people.map(a=>a.agent))
  assert.deepEqual(copy.current.animals.map(a=>a.agent),reference.animals.map(a=>a.agent))
})

test('Recessive variants segregate, can reappear and are independent of new mutation',()=>{
  const counts=[0,0,0],trials=10000
  for(let seed=0;seed<trials;seed++){
    let id=0
    const birth=(...parents)=>({loadVariants:inheritLoad(seed,id++,parents,0)})
    const mom=birth(),dad=birth(),a=birth(mom,dad),b=birth(mom,dad)
    const daughter=birth(a,birth()),son=birth(b,birth())
    for(const [i,p] of [birth(daughter,birth()),birth(daughter,son),birth(a,b)].entries()){
      if(burden(p)>0)counts[i]++
      assert.equal(p.loadVariants.novel,0)
    }
  }
  console.log('Expressed variant in unrelated / cousin / sibling controls per 10000:',counts)
  assert.ok(counts[0]===0 && Math.abs(counts[1]/trials-(1-(63/64)**4))<.015 &&
    Math.abs(counts[2]/trials-(1-(15/16)**4))<.025)
  const carrier={loadVariants:{single:[],double:[4]}}
  assert.deepEqual(inheritLoad(78,100,[carrier,carrier],1),{single:[302],double:[4],novel:1})
  assert.equal(burden(carrier),.05)
})

test('Walking bouts preserve path length and allow independent pauses from the first minute',()=>{
  const w=watchWorld(78),m=sceneMetre(w),layout=c=>shelters(c,()=>1,m)
  const tr=forecast(w,layout,undefined,choreograph(w,layout,undefined,null,m),m)
  const legs=w.animals.map(a=>tr.runs.get(a)).filter(l=>l?.bouts)
  for(const s of [1,10,30,60]){
    const moving=legs.filter(l=>sampleMotion(l,s/3600).walk>0).length
    assert.ok(moving>20 && moving<legs.length)
  }
  for(const leg of legs){
    let last=0
    for(let i=0;i<=120;i++){
      const p=sampleMotion(leg,i/120)
      assert.ok(p.travelled>=last-1e-10)
      last=p.travelled
    }
    assert.ok(Math.abs(last-leg.keys.at(-1).total)<1e-8)
  }
})

test('Native mode never silently falls back. Invalid payloads cannot select a capability',()=>{
  assert.throws(()=>participants({EVOSIM_PROMETHEUS:'/missing',EVOSIM_ENTITIES:'native'}))
  assert.ok(validCommand({op:'open',seed:78}))
  assert.equal(validCommand({op:'move',from:8,to:9,rows:[]}),false)
  assert.equal(validCommand({op:'dispose'}),false)
})

test('A delayed reply cannot change another hour',async()=>{
  const w=watchWorld(78)
  await assert.rejects(prepareAgents(w,{decide(rows){tick(w);return rows.map(r=>evaluate(r))}}),/Stale/)
  assert.equal(hasBatch(w),false)
})

test('Real WebSocket, ExoFeed, ExoLink, reconnect and native/portable agreement',
  {skip:!available()},async()=>{
  const agents=watchAgents(),server=createServer(),stop=attachWatch(server,agents,false)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const host='127.0.0.1:'+server.address().port
  const connect=()=>new WebSocket('ws://'+host+'/watch-agents',{origin:'http://'+host})
  const control=freshWatch(78)
  decisionsFor(control,{history:council.record})
  let socket=connect(),id
  function ask(seq,command){
    return new Promise((resolve,reject)=>{
      function read(data,binary){
        if(!binary){id=JSON.parse(data).id;return}
        socket.off('message',read)
        socket.off('close',reject)
        resolve(JSON.parse(gunzipSync(data)))
      }
      socket.once('close',reject)
      socket.on('message',read)
      socket.send(JSON.stringify({seq,id,command}))
    })
  }
  try{
    await once(socket,'open')
    const first=await ask(1,{op:'open',seed:78})
    assert.equal(first.runtime,'Prometheus')
    assert.ok(control.logisticsStudy.carry && control.logisticsStudy.sharing)
    const step={op:'move',from:8,to:9}
    const next=await ask(2,step)
    assert.equal(first.world.shoreFishing,true)
    assert.equal(first.world.riverRecovery,true)
    const bouts=new Map(first.clip.fishing)
    const arrivals=next.world.people.filter(p=>p.lastFishing?.at===9)
    assert.ok(arrivals.some(p=>p.lastFishing.arrival>0))
    for(const p of arrivals)assert.deepEqual(bouts.get(p.id).passes,p.lastFishing.passes)
    socket.close()
    await once(socket,'close')
    socket=connect()
    await once(socket,'open')
    assert.deepEqual(await ask(2,step),next)
    assert.equal((await ask(3,{op:'move',from:9,to:8})).world.time,8)
    assert.deepEqual((await ask(4,step)).world.people,next.world.people)
    const {world}=await ask(5,{op:'move',from:9,to:12})
    while(control.time<12)tick(control)
    for(const k of ['people','animals','fish']){
      const agents=w=>JSON.parse(JSON.stringify(w[k].map(a=>a.agent)))
      assert.deepEqual(agents(world),agents(control))
    }
    assert.equal((await ask(6,{op:'store',from:12,slot:1})).saved,true)
    let seq=7
    let response=await ask(seq++,{op:'compare',from:12,choice:'identical',duration:24,count:1})
    while(!response.experiment.record)response=await ask(seq++,{op:'more',from:12})
    const samples=response.experiment.record.pairs[0].samples
    assert.deepEqual(samples.at(-1).values[0],samples.at(-1).values[1])
    const selected=await ask(seq++,{op:'keep',from:12,index:1})
    assert.equal(selected.world.time,36)
    assert.equal((await ask(seq++,{op:'move',from:36,to:37})).world.time,37)
    const loaded=await ask(seq++,{op:'restore',slot:1})
    assert.deepEqual(loaded.world.people,world.people)
    const branched=await ask(seq++,{op:'restore',slot:1,seed:27})
    assert.equal(branched.world.seed,27)
    assert.equal((await ask(seq,{op:'restart',seed:78})).world.time,8)
  }finally{
    socket.terminate()
    stop()
    server.close()
    await agents.close()
  }
})

test('Watch choices belong to this hour, omit dead actors and leave the world intact',async()=>{
  const {liveScenes}=await import('../src/liveScenes.js')
  const {nextSubject}=await import('../src/spotlight.js')
  for(const seed of [78,731,6648]){
    const w=watchWorld(seed),before=JSON.stringify(w)
    const cards=liveScenes(w,nextSubject(w),a=>a.agent.action)
    assert.equal(cards.length,3)
    assert.equal(new Set(cards.map(c=>c.key)).size,cards.length)
    assert.equal(cards.at(-1).actor.kind,7)
    assert.equal(JSON.stringify(w),before)
    w.animals=w.animals.map(a=>({...a,dead:true}))
    assert.ok(liveScenes(w,nextSubject(w),()=>null).every(c=>w.people.includes(c.actor)))
  }
})

test('The mammoth lesson opens on a real group volley with the current utility model',async()=>{
  const {mammothScene}=await import('../src/annualPersistence.js')
  const w=watchWorld(mammothScene.seed,true)
  while(w.time<mammothScene.at)tick(w)
  assert.ok(w.people.filter(p=>p.work?.throwRange && p.driveHunt && p.work.at===w.time).length>1)
  assert.equal(w.fieldSites.length,0)
  tick(w)
  assert.ok(w.fieldSites.length)
})

test('Watch retains paternal variants for existing pregnancies and restores old sire snapshots',()=>{
  const w=watchWorld(78)
  const mothers=w.animals.filter(a=>a.pregnancy)
  assert.ok(mothers.length)
  for(const mother of mothers){
    const sire=mother.pregnancy.sire
    const male=w.animals.find(a=>a.uid===sire.uid)
    assert.deepEqual(sire.loadVariants,male.loadVariants)
  }
  const first=mothers.sort((a,b)=>a.pregnancy.due-b.pregnancy.due)[0]
  const sire=first.pregnancy.sire
  const expected=structuredClone(sire)
  delete sire.loadVariants
  w.animals=w.animals.filter(a=>a.uid!==sire.uid)
  w.time=first.pregnancy.due
  const young=first.deliver(w)
  assert.ok(young.length)
  for(const child of young)
    assert.deepEqual(child.loadVariants,inheritLoad(w.origin^0x24bdfab,child.uid,[first,expected]))
})

test('Server motion preserves the quarry when a hunt closes during the next hour',()=>{
  const w=watchWorld(6648)
  while(w.time<32)tick(w)
  const m=sceneMetre(w), layout=c=>shelters(c,()=>1,m)
  const current=choreograph(w,layout,undefined,null,m)
  const clip=JSON.parse(JSON.stringify(projectMotion(w)))
  const expected=forecast(w,layout,undefined,current,m).poses.get(39)
  assert.ok(expected.rush)
  for(const positions of [clip.positions,clip.positions.map(a=>a.slice(0,7)).reverse()]){
    installProjection(w,{...clip,positions})
    const spot=forecast(w,layout,undefined,current,m).poses.get(39)
    assert.equal(spot.rush,true)
    assert.equal(spot.quarry.uid,expected.quarry.uid)
    assert.equal(spot.quarry.profile.party,expected.quarry.profile.party)
    assert.equal(spot.mode,expected.mode)
  }
})
