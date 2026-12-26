// Portable execution of the same integer utility policy as the lightweight
// Prometheus BaseEntity. No network, global random draws or wall clock here.
import { assignLoad, retainSireLoad } from './recessive.js'
import {mixed,dominant} from './ancestry.js'
import policy from './utility.json' with {type:'json'}
import {clamp,dist,clearPath,move} from './island.js'
import {disturbed} from './disturbance.js'
import {sceneMetre} from './sceneScale.js'

const rules=Object.fromEntries(['person','animal','group'].map(role=>[role,Object.entries(policy[role])]))
const band=n=>Math.round(4*clamp(n))
const mix=(uid,seed,t)=>{
  let v=seed^Math.imul(uid+1,0x9e3779b1)^Math.imul(t,0x85ebca6b)
  v=Math.imul(v^(v>>>16),0x7feb352d)
  return (v^(v>>>15))>>>0
}
const profiles=Object.keys(policy.types)
const profile=(w,a)=>a.type==='animal'?(a.kind===9 && w.mammoths?10:a.kind):mixed(a)?14:11+dominant(a)
const predator=a=>a.kind===6||a.kind===7||a.kind===8
function instance(w,a){
  if(a.agent)return a.agent
  assignLoad(w,a)
  const animal=a.type==='animal',id=animal?a.uid:a.id
  const seed=mix(id,w.origin,animal?1:0)
  return a.agent={id:(animal?'a':'p')+id,profile:profiles[profile(w,a)],goal:null,action:null,since:w.time,
    fatigue:animal?seed%68:0,water:animal?(seed>>>8)%70:0,experience:0,steps:0}
}

const role=type=>type>=15?'group':type>=11?'person':'animal'
// Water reaches and mouse habitat cells carry cohorts in the ecological
// ledger. Give each occupied group its own attention and disturbance memory.
function groups(w){
  const active=[]
  function add(p,k,id){
    p.agent??={id:'g'+id,profile:profiles[k],kind:k,experience:0,steps:0,goal:null,since:w.time}
    active.push(p)
  }
  for(const p of w.fish)if(p.amount||p.eggs||p.young.some(Boolean))add(p,p.grayling?16:15,2*p.uid)
  let index=1
  for(const p of Object.values(w.frontier?.mice?.patches??{})){
    if(p.adults+p.weaned+p.older+p.nests)add(p,17,index)
    index+=2
  }
  return active
}

export function setupAgents(w){
  w.agency=policy.version
  const byUid=new Map()
  for(const a of w.animals){
    instance(w,a)
    byUid.set(a.uid,a)
  }
  for(const a of w.animals){
    const sire=a.pregnancy?.sire
    if(sire)retainSireLoad(w,sire,byUid.get(sire.uid))
  }
  for(const p of w.people)instance(w,p)
  groups(w)
}

// Snapshot needs before anybody acts. Exact distances and the legality of
// targets stay in the world. The native worker receives bounded numbers.
export function sense(w){
  const at=w.time+1,day=at%24>=6 && at%24<20?1:-1
  const rows=[]
  for(const a of w.animals){
    if(a.dead)continue
    const s=instance(w,a),n=mix(a.uid,w.origin,at)
    const hunter=predator(a)
    const hungry=hunter?(a.fedUntil>at?0:3):band((1-a.condition)*2)+1
    const risk=a.flee>=at?4:s.alarm>at?3:(n>>>6)%3
    rows.push([s.id,profile(w,a),s.goal,1,Math.min(4,hungry),band(s.fatigue/100),
      band(s.water/100),risk,day,band(a.genes.agility),a.pack!=null||a.herd!=null?3:0,
      band(s.experience/40),n%9-4])
  }
  for(const p of w.people){
    if(p.died)continue
    const s=instance(w,p)
    rows.push([s.id,profile(w,p),s.goal,1,band(p.hunger/100),band(1-Math.min(p.stamina??100,p.energy)/100),
      band(p.thirst/100),band(p.fear||0),day,band(p.genes.curious??.5),
      band(p.genes.empathy??.5),band(s.experience/40),mix(p.id,w.origin,at)%9-4])
  }
  for(const p of groups(w)){
    const s=p.agent,n=mix(Number(s.id.slice(1)),w.origin,at)
    const pressure=s.disturbed===w.time?4:s.disturbed===w.time-1?2:0
    const density=s.kind===17?p.adults/(86*p.area):p.amount/p.capacity
    rows.push([s.id,s.kind,s.goal,1,band(density),0,0,pressure,day,0,0,band(s.experience/40),n%9-4])
  }
  return rows
}

// A cue is a visible act or a call, not a transfer of map knowledge or words.
// Each listener attends to one nearby sender per hour. Hearing a warning
// changes attention, but never propagates another warning by itself.
export function signals(w){
  const cell=sceneMetre(w)*180, heard=new Map()
  for(const group of [w.animals,w.people]){
    const wild=group===w.animals, grid=new Map()
    for(const a of group){
      if(a.dead || a.died)continue
      const x=Math.floor(a.x/cell),z=Math.floor(a.z/cell),key=x*65536+z
      if(!grid.has(key))grid.set(key,[])
      grid.get(key).push(a)
    }
    for(const a of group){
      if(a.dead || a.died)continue
      const s=a.agent
      const kind=(wild?a.flee>w.time:a.action==='flee')?'alarm':
        !wild && (a.hp<40 || a.thirst>85)?'help':
        s.action==='drink'?'water':s.meal===w.time || a.lastFishing?.at===w.time && a.lastFishing.caught?'food':
        a.migrating || a.pursuit || a.hunting?'rally':
        ((a.uid??a.id)+w.time)%5===0 && s.action!=='rest' && s.action!=='sleep'?'contact':null
      if(!kind)continue
      const priority=kind==='alarm'?3:kind==='help'?2:kind==='contact'?0:1
      const radius=cell*(kind==='alarm'||a.kind===7?1:wild?.5:.25)
      const key=Math.floor(a.x/cell)*65536+Math.floor(a.z/cell)
      for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
        const neighbours=grid.get(key+x*65536+z)
        if(!neighbours)continue
        for(const b of neighbours){
          if(b===a)continue
          if(wild ? a.kind!==b.kind || a.kind===7 && a.pack!==b.pack :
            a.tribe!==b.tribe && !b.parents.includes(a.id) && !a.parents.includes(b.id))continue
          const d=dist(a,b),old=heard.get(b.agent.id)
          if(d>radius || old && (priority<old.priority || priority===old.priority && d>=old.d) || !clearPath(a,b))continue
          heard.set(b.agent.id,{d,priority,from:s.id,kind})
        }
      }
    }
  }
  // A local strike is perceptible to the targeted group. Do not send the
  // position of the hunter or alarm an entire river or island.
  for(const p of groups(w)){
    const s=p.agent
    if(s.disturbed===w.time && s.source &&
       (s.source[0]==='p'?w.people[Number(s.source.slice(1))]?.agent && !w.people[Number(s.source.slice(1))].died :
         w.animals.some(a=>a.agent?.id===s.source && !a.dead)))
      heard.set(s.id,{from:s.source,kind:'alarm'})
  }
  return Array.from(heard,([id,v])=>[v.from,id,v.kind])
}

export function evaluate(row,signal=null){
  const [id,type,previous]=row
  let goal,score=-Infinity
  const hunter=type>=6 && type<=8
  const bias=policy.types[profiles[type]],cue=policy.signals[signal?.[2]]
  for(const [name,weights] of rules[role(type)]){
    if((name==='track' && !hunter)||(name==='browse' && hunter))continue
    let value=(name===previous?3:0)+(bias[name]??0)+(cue?.[name]??0)
    for(let i=0;i<weights.length;i++)value+=weights[i]*row[i+3]
    if(value>score){goal=name;score=value}
  }
  return [id,goal,score,signal?.[0]??null,signal?.[2]??null]
}

// A native batch is consumed exactly once, by that world and hour only.
// Cloned forecasts, restored saves and offline worlds use the portable runner.
const pending=new WeakMap()
export const hasBatch=w=>pending.get(w)?.at===w.time
export function previewBatch(w,copy){
  if(hasBatch(w))pending.set(copy,pending.get(w))
}
export async function prepareAgents(w,backend){
  if(!w.agency || !backend)return
  const at=w.time
  const rows=sense(w)
  const events=signals(w)
  const inbox=new Map(events.map(item=>[item[1],item]))
  const answers=await backend.decide(rows,events,w)
  if(at!==w.time || answers.length!==rows.length)throw Error('Stale entity batch')
  for(let i=0;i<rows.length;i++){
    const [id,goal,score,sender,cue]=answers[i]
    if(sender!==(inbox.get(id)?.[0]??null)||cue!==(inbox.get(id)?.[2]??null))throw Error('Incorrect cue')
    if(id!==rows[i][0] || !Object.hasOwn(policy[role(rows[i][1])],goal) ||
      !Number.isSafeInteger(score))throw Error('Invalid entity response')
  }
  pending.set(w,{at,answers})
}
function portable(w){
  const rows=sense(w),inbox=new Map(signals(w).map(data=>[data[1],data]))
  return rows.map(row=>evaluate(row,inbox.get(row[0])))
}
export function beginAgents(w){
  const batch=pending.get(w)
  pending.delete(w)
  const answers=batch?.at===w.time?batch.answers:portable(w)
  let i=0
  for(const group of [w.animals,w.people,groups(w)])for(const a of group){
    if(a.dead || a.died)continue
    const s=a.agent,[id,goal,score,from,kind]=answers[i++]
    if(kind){
      s.heard={at:w.time+1,from,kind}
      s.received=(s.received??0)+1
    }
    if(s.id!==id)throw Error('Unmatched instance')
    if(s.goal!==goal)s.since=w.time+1
    s.goal=goal
    s.score=score
    s.action=s.kind>=15?goal:null
    if(s.kind>=15 && s.disturbed===w.time)s.experience=Math.min(100,s.experience+1)
    s.steps++
    if(a.type==='animal'){s.fromX=a.x;s.fromZ=a.z;s.fedUntil=a.fedUntil}
  }
}

const motives={
  provision:['hunt','fish','forage'],recover:['sleep','rest','eat'],
  water:['fetch','drink'],care:['care','fire','wood'],learn:['invent','study','explore']
}
export function attention(p,task){
  const s=p.agent
  return s && motives[s.goal]?.includes(task)?Math.min(.075,Math.max(0,s.score)*.001):0
}

// Existing social, reproductive and emergency actions preempt discretionary
// work. Seeking a patch moves the animal. Only the grazing ledger feeds it.
export function actOnGoal(w,a,camps,patches,near){
  const s=a.agent
  if(!s || a.flee>w.time || a.migrating || a.pursuit)return false
  if(s.goal==='rest'){
    s.action='rest'
    return true
  }
  if(s.goal==='watch'){
    s.action='watch'
    return true
  }
  if(s.goal==='water' && !a.waterhole){
    const bank=near(a,w.springs,12,b=>b.available && !disturbed(camps,b,a.kind,2) && clearPath(a,b))
    if(bank)a.waterhole=bank.uid
  }
  if(s.goal!=='browse' || predator(a))return false
  const food=near(a,patches(w,a),7,g=>(g.browse>0||g.available) && !disturbed(camps,g,a.kind) && clearPath(a,g))
  if(!food)return false
  s.action='browse'
  const gap=dist(a,food)
  // Stop short of the trunk. Never snap to a resource, even at close range.
  const m=sceneMetre(w)
  if(gap>2*m)move(a,food,Math.min(a.pace*.56,gap-2*m),m)
  return true
}

export function finishAgents(w){
  const m=sceneMetre(w)
  for(const a of w.animals){
    if(a.dead)continue
    const s=instance(w,a)
    const metres=s.fromX==null?0:Math.round(Math.hypot(a.x-s.fromX,a.z-s.fromZ)/m)
    s.metres=metres
    if(a.flee>w.time){s.action='flee';s.alarm=w.time+5}
    else if(a.ranAt===w.time||a.pursuit)s.action='chase'
    else if(a.dependent(w.time))s.action='mother'
    else if(a.migrating)s.action='migrate'
    else if(a.waterhole)s.action='water'
    else if(a.kind===8 && !metres && !s.action)s.action='rest'
    else if(!s.action && a.kind===7 && a.fedUntil>w.time && !metres)s.action='rest'
    else if(!s.action && predator(a) && metres)s.action='track'
    else if(!s.action && metres)s.action=a.herd!=null?'herd':'range'
    s.action??=s.goal==='rest'?'rest':'watch'
    s.fatigue=clamp(s.fatigue+(s.action==='rest'?-29:metres?4+Math.min(26,metres/70): -4),0,100)
    s.water=clamp(s.water+3+Math.min(6,metres/240),0,100)
    if(s.action==='drink')s.water=0
    if(a.fedUntil>s.fedUntil)s.meal=w.time
    if(s.meal===w.time || s.action==='drink' || (s.action==='chase' && a.fedUntil>w.time))
      s.experience=Math.min(100,s.experience+1)
  }
  for(const p of w.people){
    if(p.died)continue
    const s=instance(w,p)
    s.action=p.action
    s.water=p.thirst
    s.fatigue=100-Math.min(p.stamina??100,p.energy)
    if(p.lastFishing?.at===w.time && p.lastFishing.caught || p.lastThrow?.at===w.time && p.lastThrow.hit ||
        p.action==='home' && p.lastHaul?.load && !p.load)s.experience=Math.min(100,s.experience+1)
  }
}
