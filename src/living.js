import { clamp, dist } from './island.js'
import { propose } from './bands.js'
import { decisionContext, updatePolicy } from './community.js'
import { beginReview, review, payoff } from './adaptation.js'
import { season, yearHours } from './species.js'

// No networking or clock reads here. Old saves and research controls never
// acquire this state. All parameters are experimental, not measured traits.
export function livingState(seed) {
  return { version:1, salt:seed>>>0, record:{}, student:{}, local:0, teacher:0, learned:0 }
}

// One stream per actor-hour, including the consequences of acting. Extra
// draws while fishing cannot shift the next hunter's or the climate's draws.
export function personalSeed(w,id) {
  let n=w.living.salt ^ Math.imul(w.time,0x9e3779b1) ^ Math.imul(id+1,0x85ebca6b)
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return (n^(n>>>16))>>>0
}

// These handles are intentionally absent from checkpoints and worker data.
// The authoritative record contains accepted model answers only. Local
// choices, including the learned policy, are reconstructed from the seed.
const sessions=new WeakMap()
export function decisionsFor(world,options) {
  sessions.set(world,options)
}
export function decisionSession(w){return sessions.get(w)}
export function replayFrom(world,latest) {
  if(world.living && world!==latest) decisionsFor(world,{history:latest.living.record})
}
export function copyHistory(from,to) {
  const history=sessions.get(from)?.history
  if(history) decisionsFor(to,{history})
}

const tasks=new Set(['hunt','fish','forage','wood','care','invent','explore','study'])
const food=new Set(['hunt','fish','forage'])
const band=x=>Math.round(clamp(x)*4)
const benefit=(plan,task)=>plan==='provision' ? food.has(task)
  : plan==='shelter' ? task==='wood' || task==='care'
  : plan==='discover' ? task==='invent' || task==='explore' || task==='study'
  : false

// A small categorical classifier. It abstains on sparse or mixed examples.
// Only confirmed teacher labels are counted. The alternative is always a
// real, locally feasible action from the same pair.
function pick(w,id,camp,role,facts,context,a,b,targets=null) {
  const state=w.living
  const actor=role==='camp'?w.tribes[camp]:w.people[Number(id.slice(1))]
  const feedback=w.community && decisionContext(w,actor,role,a,b,w.tribes[camp])
  const accept=result=>feedback ? feedback.accept(result) : result
  const pair=[a,b].sort().join('/')
  const sensitive=facts.reasons?.some(keys=>keys.includes('alarm')||keys.includes('kin'))
  const bucket=role+'/'+pair+'/'+context+(sensitive ? '/'+JSON.stringify([a,b,facts.reasons]) : '')
  const adaptive=w.adaptiveCulture
  // The resident's examples travel with that resident. Camp knowledge
  // still travels through the existing council and teaching mechanisms.
  const student=w.agency && role==='person' && actor.agent ? (actor.agent.examples??={}) : state.student
  const key=adaptive ? bucket+'/'+season(w)+'/'+Number(w.tribes[camp].food<w.tribes[camp].size*2) : bucket
  if(adaptive && student[key] && w.time-student[key].at>yearHours(w)) {
    delete student[key]
    adaptive.expired++
  }
  const counts=student[key] ?? {}
  const n=(counts[a]||0)+(counts[b]||0)
  const winner=(counts[a]||0)>=(counts[b]||0) ? a : b
  const session=sessions.get(w)
  const signature=session?.collect || session?.history?.[w.time]?.[id] || session?.answers?.[id]
    ? JSON.stringify([camp,a,b,facts,targets]) : null
  const advice=session?.history?.[w.time]?.[id] ?? session?.answers?.[id]
  if(advice && advice.signature===signature && [a,b].includes(advice.pick) &&
      Number.isFinite(advice.confidence) && advice.confidence>=.65 && advice.confidence<=1) {
    const {pick,confidence}=advice
    const entries=state.record[w.time] ??= {}
    entries[id]={signature,pick,confidence}
    const row=student[key] ??= {}
    if(adaptive)row.at=w.time
    row[pick]=(row[pick]||0)+1
    if(actor.agent)actor.agent.advice=(actor.agent.advice??0)+1
    state.teacher++
    return accept({pick,source:'teacher',confidence})
  }
  const personal=adaptive && role==='person' && w.people[Number(id.slice(1))]
  const discouraged=personal && payoff(w,personal,winner)<-.015
  if(feedback?.prefer && !(personal && payoff(w,personal,feedback.prefer)<-.015)) {
    w.community.stats.policyPicks++
    if(feedback.prefer!==a)w.community.stats.policyChanges++
    state.local++
    return accept({pick:feedback.prefer,source:'outcome'})
  }
  if(n>=5 && !discouraged && counts[winner]/n>=.8) {
    if(actor.agent)actor.agent.learned=(actor.agent.learned??0)+1
    state.learned++
    return accept({pick:winner,source:'student',confidence:counts[winner]/n})
  }
  // The host keeps identifiers and targets. Only the coarse state below
  // is eligible to leave the simulator. No names, coordinates or free text.
  session?.collect?.({id,camp,signature,role,facts,options:[a,b]})
  state.local++
  return accept({pick:a,source:'local'})
}

export function council(w,alive) {
  for(const c of w.tribes) {
    if(w.community && c.size)updatePolicy(w,c)
    if(!c.size || c.relocation || (c.plan && w.time%24!==6 && w.time<c.plan.at+24)) continue
    const here=alive.filter(p=>w.tribes[p.tribe]===c && dist(c,p)<5 && p.action!=='sleep')
    if(!here.length) continue
    const mean=f=>here.reduce((sum,p)=>sum+f(p),0)/here.length
    const hunger=mean(p=>clamp(p.hunger/100))
    const wounds=mean(p=>Number(p.hp<75 || !!p.ill))
    const curiosity=mean(p=>p.genes.curious)
    const shortage=clamp(1-c.food/Math.max(1,c.size*2))
    const cold=clamp(1-c.wood/4)
    const options=[
      ['provision', .2+shortage*.56+hunger*.55],
      ['shelter', .18+cold*.48+wounds*.45+(w.weather ? .1 : 0)],
      ['discover', .21+.39*curiosity],
    ].sort((a,b)=>b[1]-a[1])
    if(w.bands)propose(w,c,here,options)
    const [[a,top],[b,next]]=options
    const facts={hunger:band(hunger),illness:band(wounds),curiosity:band(curiosity),
      foodShortage:band(shortage),woodShortage:band(cold),rain:!!w.weather}
    const result=top-next<=.18 ? pick(w,'c'+c.id,c.id,'camp',facts,
      [shortage>.5,cold>.5].join('/'),a,b) : {pick:a,source:'local'}
    c.plan={...result,at:w.time}
    // News travels with the people who were actually at the hearth.
    for(const p of here) p.hearthPlan={goal:result.pick,until:w.time+24,camp:p.tribe}
  }
}

export function experience(w,p) {
  if(w.community)updatePolicy(w,p)
  if(w.adaptiveCulture)review(w,p)
  if(p.action==='flee') p.alarm={x:p.x,z:p.z,at:w.time}
  if(p.alarm && w.time-p.alarm.at>yearHours(w)) delete p.alarm
}

function motives(w,p,option) {
  const [task,,,target]=option
  const plan=p.hearthPlan
  const goal=p.purpose
  const familiar=p.recentPractice
  const threat=p.alarm
  const avoidance=threat && target && dist(threat,target)<9 ?
    clamp(1-(w.time-threat.at)/yearHours(w))*(.12+.32*(p.genes.caution??.5)) : 0
  const family=task==='care' && target &&
    (p.parents.includes(target.id)||target.parents?.includes(p.id)||p.bonds[target.id]>20)
  const bonuses={
    plan:plan && plan.camp===p.tribe && plan.until>w.time && benefit(plan.goal,task) ? .09*(p.genes.social??.5) : 0,
    purpose:goal?.task===task && goal.until>w.time ? .08*(p.genes.persistence??.5) : 0,
    practice:familiar?.task===task ? .09*clamp(1-(w.time-familiar.at)/72) : 0,
    kin:family ? .14*p.genes.empathy : 0,
    alarm:-avoidance,
  }
  return bonuses
}

export function deliberate(w,p,ranked) {
  const original=ranked[0]
  if(!tasks.has(original.goal) || p.load || p.trek || p.expedition || p.ill ||
      p.hp<45 || p.hunger>=85 || p.thirst>=80 || p.energy<20 || p.stamina<20) return
  const candidates=ranked.filter(x=>tasks.has(x.goal) && original.score-x.score<=.18)
  if(candidates.length<2) return
  for(const r of candidates) {
    r.effects=motives(w,p,r.option)
    r.adjusted=r.score+Object.values(r.effects).reduce((a,b)=>a+b,0)
    if (w.adaptiveCulture) r.adjusted+=payoff(w,p,r.goal)
  }
  candidates.sort((a,b)=>b.adjusted-a.adjusted)
  const a=candidates[0], b=candidates.find(x=>x.goal!==a.goal)
  if(!b) return
  const hungry=p.hunger>=50, cautious=(p.genes.caution??.5)>=.5
  const facts={hunger:band(p.hunger/100),energy:band(p.energy/100),thirst:band(p.thirst/100),
    caution:band(p.genes.caution??.5),curiosity:band(p.genes.curious),empathy:band(p.genes.empathy),
    focus:band(p.mood.focus),confidence:band(p.mood.confidence),fear:band(p.fear||0),
    spear:band(p.skills.spear),gather:band(p.skills.gather),rain:!!w.weather,
    child:w.time-p.born<12*yearHours(w),
    ...(p.agent ? {priority:p.agent.goal,experience:band(p.agent.experience/40),
      cue:p.agent.heard?.at===w.time?p.agent.heard.kind:null} : {}),
    reasons:[a,b].map(x=>Object.keys(x.effects).filter(k=>x.effects[k]!==0))}
  const targets=[a,b].map(({option})=>{
    const t=option[3]
    if(w.adaptiveCulture && t?.idea)return [t.idea.id,t.x,t.z]
    return t ? [t.uid??t.id,t.x,t.z] : null
  })
  const result=a.adjusted-b.adjusted<=.1 ?
    pick(w,'p'+p.id,p.tribe,'person',facts,[hungry,cautious,facts.child].join('/'),a.goal,b.goal,targets)
    : {pick:a.goal,source:'local'}
  if(a.adjusted-b.adjusted>.1) w.living.local++
  if (w.adaptiveCulture)beginReview(w,p,result)
  const chosen=result.pick===a.goal ? a : b
  const other=chosen===a ? b : a
  if(!p.purpose || w.time>=p.purpose.until)
    p.purpose={task:chosen.goal,until:w.time+24+Math.round(48*(p.genes.persistence??.5))}
  const entry={at:w.time,...result,other:other.goal,
    motives:Object.keys(chosen.effects).filter(k=>chosen.effects[k]>0)}
  if(other.effects.alarm<0) entry.motives.push('alarm')
  const history=p.deliberations ??= []
  history.unshift(entry)
  if(history.length>4) history.pop()
  return {chosen,entry}
}
