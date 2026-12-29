// Research continuation. Only the messenger knows a destination. Its stock
// becomes observable when the request actually reaches a resident there.
import {evaluate,sense} from '../src/entities.js'
import {grantChance} from '../src/exchange.js'
import {rand,clamp} from '../src/island.js'
import {linkDistance} from './frontier.mjs'
import {gift} from './fieldDiet.mjs'

const same=(c,pos)=>c.x===pos[0] && c.z===pos[1]
const home=c=>[c.x,c.z]
const delay=(km,speed)=>Math.max(1,Math.ceil((km/speed+.5)/8))
const idle=p=>p.energy>30 && !p.careWork && p.agent?.goal!=='recover'
const open=(w,i,j)=>!(w.social.ties[i+'/'+j]?.hostile>w.quarter || w.social.ties[j+'/'+i]?.hostile>w.quarter)

export function reliefState(seed){
  return {seed:(seed^0x411d73)>>>0,trips:[],stats:{requests:0,heard:0,accepted:0,refused:0,
    missed:0,sent:0,delivered:0,lost:0,arrivals:0,work:0,km:0,wait:0,preventive:0}}
}

function request(w,rows,today){
  const {trips,stats}=w.weekly.relief
  const study=w.weekly.rangeStudy
  const proactive=study?.active
  for(const a of rows){
    if((a.c.outside && !w.weekly.corridor) || a.c.retryAfter>today)continue
    const active=trips.filter(t=>t.from===a.i)
    // An additional team requires a different destination, independent
    // carriers and unfilled demand after the largest possible return.
    if(active.length>=(proactive?2:1))continue
    const target=proactive && (a.c.pressure || a.c.lastGap>.02)?5:3
    let need=target*a.need-a.balance
    if(proactive)for(const t of active)need-=t.returning?t.load:Math.min(t.want,t.crew.length*5.64)
    if(need<=0)continue
    const away=new Set(active.flatMap(t=>t.crew))
    const adults=a.adults.filter(p=>idle(p) && !away.has(p.id) && !a.fieldParty?.crew.includes(p.id))
    if(!adults.length)continue
    const routes=[]
    for(const b of rows){
      if(a===b || (b.c.outside && !w.weekly.corridor) || !open(w,a.i,b.i))continue
      if(active.some(t=>t.to===b.i))continue
      const note=a.c.routes[b.i]
      if(!note || note.x!==b.c.x || note.z!==b.c.z || w.quarter-note.at>4)continue
      const km=linkDistance(w,a.c,b.c)
      if(km<=20)routes.push({b,km,spare:note.spare && w.weekly.weeks-note.seen<=6,
        tried:a.c.lastRequest===b.i})
    }
    routes.sort((l,r)=>l.tried-r.tried || Number(!!r.spare)-Number(!!l.spare) || l.km-r.km)
    let available=Math.max(1,Math.floor(a.adults.length/2))-away.size
    let teams=active.length
    for(const {b,km} of routes){
      const n=Math.min(2,adults.length,available)
      if(n<=0 || need<=0 || teams>=(proactive?2:1))break
      const crew=adults.splice(0,n).map(p=>p.id)
      const work=(1+km/3.5+km/2.8)/8
      // Charge return travel even if the group comes back empty.
      a.c.cost+=work*n
      a.c.lastRequest=b.i
      stats.requests++
      stats.km+=2*km*n
      stats.work+=work*n
      trips.push({from:a.i,to:b.i,src:home(a.c),dst:home(b.c),crew,km,start:today,
        due:today+delay(km,3.5),want:need,load:0,returning:false})
      teams++
      if(study){
        if(teams>1)study.parallel++
        if(a.balance>=3*a.need)study.advanced++
        study.peakTeams=Math.max(study.peakTeams,teams)
      }
      available-=n
      need-=n*5.64
    }
  }
}

async function hear(w,backend,batch,at){
  // Use the ordinary Prometheus population lane, including every live
  // instance. Only listeners act on this additional intra-week decision.
  const signals=batch.map(({caller,listener})=>[caller.agent.id,listener.agent.id,'help'])
  const rows=sense({...w,time:at-1})
  const answers=backend?await backend.decide(rows,signals,w,at):
    rows.map(row=>evaluate(row,signals.find(s=>s[1]===row[0])))
  const replies=new Map(answers.map(a=>[a[0],a]))
  for(const {caller,listener} of batch){
    const s=listener.agent
    const reply=replies.get(s.id)
    if(reply?.[3]!==caller.agent.id || reply[4]!=='help')throw Error('Missing native relief receipt')
    s.heard={at,from:reply[3],kind:reply[4]}
    s.received=(s.received??0)+1
    s.reliefGoal=reply[1]
  }
}

export async function reliefDay(w,rows,backend,day){
  const state=w.weekly.relief
  const {stats}=state
  const at=w.time+day*24+8
  const today=Math.floor(at/24)
  const active=new Map(rows.map(r=>[r.i,r]))
  const batch=[],pending=[],busy=new Set()
  for(const t of state.trips){
    if(t.due>today){pending.push(t);continue}
    const a=active.get(t.from),b=active.get(t.to)
    const crew=a?.adults.filter(p=>t.crew.includes(p.id))??[]
    if(!crew.length || !same(a.c,t.src)){
      stats.missed++
      stats.lost+=t.load
      continue
    }
    if(t.returning){
      if(t.load){
        const delivered=Math.min(t.load,crew.length*5.64)
        gift(a,delivered,t.mix)
        stats.lost+=t.load-delivered
        if(a.balance>=0)stats.preventive++
        a.balance+=delivered
        stats.delivered+=delivered
        stats.arrivals++
        stats.wait+=today-t.start
      }
      a.c.retryAfter=today+1
      continue
    }
    t.returning=true
    t.due=today+delay(t.km,2.8)
    pending.push(t)
    const listener=b?.adults.find(p=>p.energy>20 && !busy.has(p.id) && !b.fieldParty?.crew.includes(p.id) &&
      !state.trips.some(route=>route.crew.includes(p.id)))
    if(!listener || !same(b.c,t.dst) || !open(w,t.from,t.to)){
      stats.missed++
      continue
    }
    busy.add(listener.id)
    batch.push({a,b,t,caller:crew[0],listener,count:crew.length})
  }
  state.trips=pending
  if(batch.length){
    await hear(w,backend,batch,at)
    for(const {a,b,t,caller,listener,count} of batch){
      stats.heard++
      const spare=b.balance-7*b.need
      const care=listener.agent.reliefGoal==='care'
      const kin=caller.parents.includes(listener.id)||listener.parents.includes(caller.id)||
        caller.parents.some(id=>listener.parents.includes(id))
      const key=b.i+'/'+a.i,back=a.i+'/'+b.i
      const prior=w.social.ties[key]?.credit??0
      const chance=grantChance(.24,prior,1,listener.genes.empathy??.5,+kin,0,.5)
      const offered=Math.min(spare,count*5.64,t.want)
      if(offered<.5 || !care || rand(state)>=chance){
        stats.refused++
        continue
      }
      // Reservations are sequential. Two simultaneous requests cannot
      // both claim the same unreserved food.
      b.balance-=offered
      t.load=offered
      t.mix=b.c.composition?.slice()??null
      stats.sent+=offered
      stats.accepted++
      ;(w.social.ties[back]??={}).credit=clamp((w.social.ties[back]?.credit??0)+offered/2)
      w.social.ties[key]??={}
      w.social.ties[key].credit=clamp(prior-offered/2)
    }
  }
  request(w,rows,today)
  const transit=state.trips.reduce((s,t)=>s+t.load,0)
  if(Math.abs(stats.sent-stats.delivered-stats.lost-transit)>1e-6)throw Error('Relief food imbalance')
}
