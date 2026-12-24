import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { create, tick } from '../src/world.js'
import { practice } from '../src/innovation.js'
import { Timeline } from '../src/timeline.js'
import { decisionsFor, personalSeed, deliberate } from '../src/living.js'
import { planBatches, acceptBatch, guidedTick, teacherFor } from '../web/decisions.mjs'
import { guidedSeason, snapshot } from '../web/engine.mjs'

const world=()=>create(6648,12,{living:true,climate:true,audit:true,fieldcraft:true,nightRest:true,
  deepRest:true,riverCare:true,specialize:true,innovation:true,magic:true,cooperation:true,
  exchange:true,demography:true,crystalCulture:true,trace:true,avoidCamps:true})
const answer=rows=>rows.map(x=>({pick:x.options.slice().sort()[0],confidence:.95}))
const json=x=>JSON.stringify(x)
const seek=(timeline,hour)=>{
  timeline.seek(hour)
  timeline.rebuild(Infinity)
  return timeline.current
}

test('Recent experience never displaces the practice needed to invent tools',()=>{
  const w=world(), p=w.people[0]
  for(const task of ['wood','wood','wood','fish']) practice(w,p,task)
  p.work={at:w.time+1}
  tick(w)
  assert.ok(p.practice.wood>=3 && p.practice.fish>=1)
  assert.ok(!('at' in p.practice) && !('task' in p.practice))
  assert.ok(p.recentPractice.at>=w.time-1)
})

test('Personal streams depend on actor, hour and branch, not the shared random cursor',()=>{
  const w=world(), seed=personalSeed(w,1)
  w.seed++
  assert.equal(personalSeed(w,1),seed)
  assert.notEqual(personalSeed(w,2),seed)
  assert.notEqual(personalSeed(Timeline.restore(w,13).current,1),seed)
  tick(w)
  assert.notEqual(personalSeed(w,1),seed)
  assert.ok(w.tribes.some(c=>c.plan))
  const legacy=create(6648)
  tick(legacy)
  assert.ok(!legacy.living && legacy.tribes.every(c=>!c.plan))
})

test('A remembered threat changes a close choice, emergency and stale replies stay local',()=>{
  const w=world(), p=w.people[0]
  Object.assign(p,{ill:false,hp:100,hunger:20,thirst:0,energy:100,stamina:100,load:0,trek:null,expedition:null})
  const choices=()=>['hunt','wood'].map((goal,i)=>({goal,score:1-i*.03,option:[goal,1,'',{x:i*15,z:0}]}))
  const collected=[]
  decisionsFor(w,{collect:row=>collected.push(row)})
  assert.equal(deliberate(w,p,choices()).entry.pick,'hunt')
  const rows=acceptBatch(collected,[{pick:'wood',confidence:1}])
  delete p.purpose
  decisionsFor(w,{answers:rows})
  const moved=choices()
  moved[0].option[3].x++
  assert.equal(deliberate(w,p,moved).entry.source,'local')
  delete p.purpose
  p.alarm={x:0,z:0,at:w.time}
  assert.equal(deliberate(w,p,choices()).entry.pick,'wood')
  p.thirst=96
  assert.equal(deliberate(w,p,choices()),undefined)
  assert.equal(w.living.teacher,0)
})

test('No identifiers leave the simulation, student learns, rewind and saved replay match every hour',async()=>{
  const w=world(), timeline=Timeline.fresh(w), log=new Map()
  let calls=0,max=0
  const teacher={remaining:true,ask:async rows=>{
    max=Math.max(max,rows.length)
    calls++
    for(const row of rows) assert.deepEqual(Object.keys(row),['role','facts','options'])
    return answer(rows)
  }}
  for(let i=0;i<60;i++){
    await guidedTick(w,teacher)
    if(i===5||i===29||i===58) log.set(w.time,json(w))
  }
  assert.ok(max>1 && max<=16 && calls>0 && w.living.teacher>0 && w.living.learned>0)
  const restored=Timeline.restore(JSON.parse(json(timeline.snapshot())))
  for(const [at,expected] of log) {
    const replay=seek(restored,at)
    assert.ok(json(replay)===expected,'replay mismatch at '+at)
    const branch=Timeline.restore(restored.snapshot(true),73)
    assert.ok(Object.keys(branch.latest.living.record).every(t=>+t<=at))
    assert.ok(json(branch.latest.living.student)===json(replay.living.student))
  }
  assert.equal(w.living.teacher,Object.values(w.living.record).reduce((n,r)=>n+Object.keys(r).length,0))
})

test('Uncertain answers and failed batches preserve the exact local simulation',async()=>{
  const baseline=world(), trial=world()
  for(const ask of [async()=>{throw Error()},async()=>null,async rows=>answer(rows).slice(1),
    async rows=>answer(rows).map(a=>({...a,confidence:.6})),async rows=>answer(rows).map(a=>({...a,pick:'unknown'}))]){
    tick(baseline)
    await guidedTick(trial,{remaining:true,ask})
    assert.ok(json(baseline)===json(trial))
  }
  const before=json(trial)
  planBatches(trial)
  assert.ok(before===json(trial))
})

test('Only the provisioned solo run can spend a durable budget, including failed attempts',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'evosim-limit-'))
  t.after(()=>rmSync(dir,{recursive:true}))
  const id='defc593b-41fd-44c1-a872-a074d4650880'
  const env={EVOSIM_DATA:dir,EVOSIM_GEMINI_KEY:'offline',EVOSIM_PROMETHEUS:'stub',
    EVOSIM_DECISION_PYTHON:'unused',EVOSIM_DECISION_GAME:id,EVOSIM_DECISION_LIMIT:'2'}
  const config={mode:'solo',living:true}
  let count=0
  const open=(settings=config,options=env)=>teacherFor(id,settings,options,async()=>{count++;throw Error()})
  assert.equal(open(config,{}),null)
  assert.equal(open({...config,mode:'bot'}),null)
  assert.equal(open({...config,living:false}),null)
  assert.equal(open(config,{...env,EVOSIM_DECISION_GAME:'other'}),null)
  await open().ask([],9)
  await open().ask([],9)
  await open().ask([],10)
  assert.equal(count,2)
  assert.equal(open().remaining,false)
})

test('Background checkpoints keep the accepted decisions needed to review a season',async()=>{
  const config={mode:'solo',living:true,seed:731,geo:'rivers',zone:'temperate',supply:'normal',
    innovation:true,camps:[0,1,1,2,0,1].map(kind=>({kind,size:12}))}
  let remaining=8
  const teacher={get remaining(){return remaining>0},ask:async rows=>{remaining--;return answer(rows)}}
  const out=await guidedSeason(config,null,false,teacher)
  const t=Timeline.restore(snapshot(out.blob))
  assert.ok(out.after[0].decisions.teacher>0)
  const prev=seek(t,t.latest.time-1)
  tick(prev)
  assert.ok(json(prev)===json(t.latest))
})
