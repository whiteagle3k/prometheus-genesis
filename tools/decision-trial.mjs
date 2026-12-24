// Paired short-run diagnostic. No external calls without --teacher and a
// matching operator budget. A replay file is only written on explicit request.
import { reconstruct } from '../web/geminiDemo.mjs'
import { parseArgs } from 'node:util'
import { existsSync, writeFileSync } from 'node:fs'
import { annualIsland, studySeeds } from '../src/annualPersistence.js'
import { livingState } from '../src/living.js'
import { Timeline } from '../src/timeline.js'
import { tick } from '../src/world.js'
import { guidedTick, teacherFor } from '../web/decisions.mjs'

const {values}=parseArgs({options:{
  seed:{type:'string'}, days:{type:'string',default:'7'}, teacher:{type:'string'}, html:{type:'string'},demo:{type:'string'},
}})
const days=Number(values.days)
const seeds=values.seed===undefined ? studySeeds : [Number(values.seed)]
if(!Number.isInteger(days)||days<1||days>90||seeds.some(s=>!Number.isInteger(s)||s<0||s>4294967295))
  throw Error('Expected 1–90 days and an unsigned 32-bit seed')
if((values.teacher!==undefined||values.html!==undefined)&&seeds.length!==1)
  throw Error('Specify one --seed for a teacher trial or an HTML copy')
if(values.html!==undefined&&(!values.html.endsWith('.html')||existsSync(values.html)))
  throw Error('Use an unused .html path')
if(values.demo!==undefined && (!values.teacher || seeds.length!==1 || seeds[0]!==731 ||
    days!==2 || !values.demo.endsWith('.json') || existsSync(values.demo)))
  throw Error('A new demo requires --teacher, --seed 731, --days 2 and a new .json file')
const teacher=values.teacher===undefined ? null : teacherFor(values.teacher,{mode:'solo',living:true})
if(values.teacher!==undefined&&!teacher?.remaining) throw Error('No matching teacher configuration or budget')
const viewer=values.html ? (await import('../web/server.mjs')).viewer : null
const summary=w=>({alive:w.people.filter(p=>!p.died).length,hunts:w.counts.hunts,
  signal:w.innovation.signal?.at??null,inventions:Object.keys(w.innovation.first).length})
for (const seed of seeds) {
  const make=()=>annualIsland(seed,'resilient',{nightRest:true,deepRest:true,riverCare:true})
  const a=make(), b=make()
  if(teacher) a.living=livingState(seed)
  b.living=livingState(seed)
  const timeline=Timeline.fresh(b)
  let different=0,compared=0,close=0,changed=0
  for(let i=0;i<days*24;i++) {
    tick(a)
    await guidedTick(b,teacher)
    for(const p of b.people) {
      const other=a.people[p.id]
      if(other && !other.died && !p.died && p.born===other.born && p.born<=timeline.start) {
        compared++
        if(other.action!==p.action) different++
      }
      if(p.deliberations?.[0]?.at===b.time) {
        close++
        if(p.decision.selected!==0) changed++
      }
    }
  }
  console.log(JSON.stringify({seed,days,control:teacher?'living':'legacy',a:summary(a),b:summary(b),
    different,compared,close,changed,teacher:b.living.teacher,student:b.living.learned}))
  if(viewer) writeFileSync(values.html,viewer(timeline.snapshot(),'en'),{flag:'wx',mode:0o600})
  if(values.demo && b.living.teacher) {
    const data={model:'gemini-decision-2',seed,record:b.living.record}
    const replay=reconstruct(data)
    if(!replay || JSON.stringify(replay.snapshot.living)!==JSON.stringify(b.living))
      throw Error('Cannot reproduce the recorded decisions')
    writeFileSync(values.demo,JSON.stringify(data),{flag:'wx',mode:0o600})
    console.log(JSON.stringify({verified:true,overrides:replay.overrides,focus:replay.snapshot.playback.decision}))
  }
  if(teacher&&!b.living.teacher) {
    console.error('No teacher answers applied. Exclude this pair from model comparisons.')
    process.exitCode=2
  }
}
