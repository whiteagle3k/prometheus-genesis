import { clamp, clearPath, dist, move } from './island.js'
import { approach, huntable } from './annual.js'
import { partners } from './alliances.js'
import { hunt } from './harvest.js'
import { decisionSession } from './living.js'
import { decisionContext } from './community.js'

const band=x=>Math.round(clamp(x)*4)
const seen=(w,p,a,r)=>a && huntable(w,a) && !(a.flee>w.time) && dist(p,a)<r && clearPath(p,a)
function backOff(p,a,pace){
  const gap=dist(p,a)
  const angle=gap ? Math.atan2(p.x-a.x,p.z-a.z) : p.angle+Math.PI
  for(const turn of [0,.8,-.8,1.5,-1.5]){
    const goal={x:p.x+pace*Math.sin(angle+turn),z:p.z+pace*Math.cos(angle+turn)}
    if(clearPath(p,goal)){p.path=null;move(p,goal,pace);break}
  }
}

function choose(w,p,c,a,alive){
  const id='s'+p.id
  const support=alive.filter(q=>q!==p && !q.died && q.hp>50 && !q.load && !q.ill &&
    q.energy>25 && !(q.wound>w.time) && q.skills.spear>.08 && !q.raiding &&
    q.action!=='sleep' && partners(w,p.tribe,q.tribe) && dist(q,p)<8 && clearPath(p,q))
  const s=a.profile
  const facts={prey:s.name,risk:band(s.risk),range:band(dist(p,a)/12),allies:Math.min(4,support.length),
    requiredAllies:s.party-1,returnDistance:band(dist(p,c)/52),rain:!!w.weather,
    spear:band(p.skills.spear),health:band(p.hp/100),stamina:band((p.stamina??100)/100),
    caution:band(p.genes.caution),hunger:band(p.hunger/100),thirst:band(p.thirst/100),
    energy:band(p.energy/100),fear:band(p.fear||0),scouting:!!p.trek||p.action==='explore',
    ...(p.agent ? {priority:p.agent.goal,experience:band(p.agent.experience/40),
      cue:p.agent.heard?.at===w.time?p.agent.heard.kind:null} : {}),
    adult:a.adult(w.time),daylight:band((19-w.time%24)/12)}
  const options=['track','retreat']
  if(support.length>=facts.requiredAllies)options.unshift('strike')
  const signature=JSON.stringify([c.id,options,facts,a.uid,a.x,a.z,support.map(q=>q.id)])
  const row={id,camp:c.id,role:'scout',facts,options,signature}
  const session=decisionSession(w)
  const advice=session?.history?.[w.time]?.[id]??session?.answers?.[id]??session?.scout?.(row,w.time)
  const ready=(facts.health+facts.stamina+facts.energy+facts.spear)/16
  const pressure=ready+.07*facts.allies-.08*facts.range-.1*facts.fear-.04*facts.caution-.07*facts.rain
  const risk=s.risk*(facts.adult?1:.8)
  const scores={strike:pressure-risk,track:.1-.05*facts.returnDistance,retreat:risk-pressure-.18}
  const ranked=options.slice().sort((x,y)=>scores[y]-scores[x])
  const learning=decisionContext(w,p,'scout',ranked[0],ranked[1],c,a.kind)
  const stats=w.community.stats
  let pick=learning.prefer??ranked[0],source=learning.prefer?'outcome':'local'
  if(advice && advice.signature===signature && options.includes(advice.pick) &&
    Number.isFinite(advice.confidence) && advice.confidence>=.65 && advice.confidence<=1){
    if(p.agent)p.agent.advice=(p.agent.advice??0)+1
    const hour=w.living.record[w.time]??={}
    pick=advice.pick
    hour[id]={signature,pick,confidence:advice.confidence}
    w.living.teacher++
    stats.scoutTeacher++
    if(pick!==ranked[0])stats.scoutOverrides++
    source='teacher'
  }else{
    session?.collect?.(row)
    w.living.local++
    if(source==='outcome'){
      stats.policyPicks++
      if(pick!==ranked[0])stats.policyChanges++
    }
  }
  learning.accept({pick,source})
  stats[pick]++
  const entry={at:w.time,source,pick,other:ranked.find(k=>k!==pick),motives:[],facts,options,
    ...(source==='teacher'?{confidence:advice.confidence}:{})}
  const records=p.deliberations??=[]
  records.unshift(entry)
  if(records.length>4)records.pop()
  p.lastEncounter=entry
  if(w.audit)p.decision={at:w.time,selected:options.indexOf(pick),target:{x:a.x,z:a.z},
    options:options.map(goal=>({goal,score:scores[goal],reason:s.name}))}
  return {uid:a.uid,until:w.time+4,pick,x:a.x,z:a.z,name:s.name}
}

// An encounter lasts at most four hours. Tracking never sets a hunter's
// attack flag. An animal out of sight leaves only the last observed point.
export function scoutChoice(w,p,c,alive,prey,visibility,log){
  let plan=p.tactic
  if(plan && plan.until<=w.time){delete p.tactic;plan=null}
  if(!plan){
    if(!prey || prey.profile.risk<.4 || !seen(w,p,prey,visibility) ||
      (!p.trek && p.action!=='explore' && p.action!=='hunt'))return
    if(p.avoidQuarry?.uid===prey.uid && p.avoidQuarry.until>w.time)return 'avoid'
    plan=p.tactic=choose(w,p,c,prey,alive)
    log(w,p,p.name+' · '+({strike:'Closing on ',track:'Tracking ',retreat:'Avoiding '})[plan.pick]+plan.name,'hunt')
  }
  const pace=p.body?.pace??2.6
  const target=prey?.uid===plan.uid?prey:w.animals.find(a=>a.uid===plan.uid)
  const visible=seen(w,p,target,visibility)
  p.hunting=null
  if(visible){plan.x=target.x;plan.z=target.z}
  if(plan.pick==='retreat'){
    p.action='withdraw'
    p.reason='Avoiding '+plan.name
    p.avoidQuarry={uid:plan.uid,until:w.time+12}
    p.trail=null
    if(p.trek){p.trek=null;p.returning=true}
    backOff(p,plan,pace)
    delete p.tactic
    return true
  }
  if(!visible){
    p.action='explore'
    p.reason='Following tracks'
    if(move(p,plan,pace))delete p.tactic
    return true
  }
  if(plan.pick==='track'){
    p.action='explore'
    p.reason='Tracking '+plan.name
    const gap=dist(p,target)
    if(gap>4)move(p,target,Math.min(pace,gap-4))
    else if(gap<3)backOff(p,target,Math.min(pace,4-gap))
    else p.angle=Math.atan2(target.x-p.x,target.z-p.z)
    return true
  }
  p.action='hunt'
  p.hunting=target.uid
  p.reason='Closing on '+plan.name
  const goal=w.fieldwork?.hunting?approach(w,p,target,alive):target
  const gap=dist(p,target)
  if(goal!==target || gap>1.45)move(p,goal,goal===target?Math.min(pace,gap-.85):pace)
  if(dist(p,target)<=1.45 && clearPath(p,target))hunt(w,p,target,alive,log)
  if(target.dead || target.attempt===w.time)delete p.tactic
  return true
}
