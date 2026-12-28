// The schedule is a potential encounter, not a transfer. The registry
// synchronises pedigrees only. A successful visit or survey opens a route.
import assert from 'node:assert/strict'
import {age,fertile,year} from '../web/weeklyFamilies.mjs'
import {transferMix} from '../web/fieldDiet.mjs'
import {applyVisit,meet,outbound,free,nursing} from './archipelago.mjs'

const total=a=>a.reduce((s,n)=>s+n,0)
const residents=(w,i)=>w.people.filter(p=>p.tribe===i)
const crew=(w,i)=>residents(w,i).filter(p=>age(w,p)>=18 && age(w,p)<65 && !w.away.includes(p.id) &&
  !p.delivery && !nursing(w,p) && p.energy>40)
const spare=(w,i)=>total(w.camps[i].lots)-2*residents(w,i).length
const sumStock=c=>total(c.lots)

// Map the actual resource state of vacant banks. No repopulation of game,
// plants, caches or fish. Only a paid survey can report a landing.
export function harbours(w){
  return w.camps.map(c=>({lots:c.lots??[0,0,0],composition:c.composition,
    ...(!w.people.length?{...w.weekly.catchment.grounds.survey(c),x:c.x,z:c.z}: {})}))
}

function packet(source,i,j,amount,cost=0){
  const c=source.camps[i]
  assert.ok(amount>0 && sumStock(c)>=amount+cost)
  const lots=c.lots.map(n=>n*amount/sumStock(c))
  return [{send:{i,lots,cost}},{receive:{j,lots,composition:c.composition}}]
}

// A counted landing needs an intact household, a working adult at home,
// the original paid passage and a separate portable reserve.
export function navigationAudit(){
  return {mapped:0,noCouple:0,childCare:0,alreadyCrossed:0,unavailable:0,passage:0,reserve:0,landed:0}
}

function colony(registry,a,b,landing,audit,renew){
  let stage=0
  for(const p of a.people){
    if(!p.sex || !fertile(a,p) || p.partner==null)continue
    const mate=a.people.find(q=>q.id===p.partner && q.partner===p.id && fertile(a,q))
    if(!mate)continue
    stage=Math.max(stage,1)
    const ids=[p.id,mate.id]
    const children=a.people.filter(q=>age(a,q)<18 && (ids.includes(q.carer) || q.parents.some(id=>ids.includes(id))))
    if(children.some(q=>q.partner!=null || q.carer!=null && !ids.includes(q.carer)))continue
    const party=[p,mate,...children]
    const n=party.length,i=p.tribe
    stage=Math.max(stage,2)
    if(party.some(q=>q.crossed && !(renew && a.time-q.movedAt>=7*year)))continue
    stage=Math.max(stage,3)
    if(party.some(q=>q.tribe!==i || a.away.includes(q.id) || q.delivery || q.energy<=40 || nursing(a,q)))continue
    stage=Math.max(stage,4)
    if(!outbound(a,party,renew))continue
    stage=Math.max(stage,5)
    if(spare(a,i)<3*n || landing.food<7*n)continue
    if(audit)audit.landed++
    const [ship,shore]=packet(a,i,landing.j,n) // applyVisit debits the crossing
    return [{drop:party.map(q=>q.id),camp:i,paid:2*n,...ship},
      {...registry.transfer(a.index,b.index,party,landing.j),...shore,colony:true}]
  }
  // One diagnostic per decision, at the furthest gate reached by any
  // candidate household. Counts depend on gate order.
  if(audit)audit[['noCouple','childCare','alreadyCrossed','unavailable','passage','reserve'][stage]]++
}

function scout(a,b,memory,audit){
  const sites=b.camps.map((c,j)=>({...c,j})).filter(s=>s.area>0 && s.food>=14)
    .sort((x,y)=>y.food-x.food)
  const i=a.camps.findIndex((c,i)=>crew(a,i).length>=3 && spare(a,i)>=4)
  if(i<0)return [{},{}]
  if(sites.length && audit)audit.mapped++
  if(sites.length)memory.landing={...sites[0],source:a.index,y:a.y}
  return [{scout:i},{}]
}

function aid(a,b){
  const need=b.camps.map((c,j)=>({j,gap:3*residents(b,j).length-sumStock(c)}))
    .filter(x=>x.gap>=1 && crew(b,x.j).length).sort((a,b)=>b.gap-a.gap)[0]
  if(!need)return
  const i=a.camps.findIndex((c,i)=>crew(a,i).length>=2 && spare(a,i)-residents(a,i).length>=3)
  if(i<0)return
  const n=Math.min(5.64,need.gap,spare(a,i)-residents(a,i).length-2)
  return packet(a,i,need.j,n,2)
}

// Screen a known route for a waiting, unrelated partner. The destination
// still runs the ordinary pairing decisions and recent-pedigree rules.
function exchange(registry,a,b){
  const ancestors=(w,p)=>{
    const book=registry.books[w.index]
    return new Set([p.id,...p.parents,...p.parents.flatMap(id=>book.lines[id][2])].map(id=>book.keys[id]))
  }
  for(const p of a.people){
    if(!free(a,p) || !(a.time-p.unpairedSince>=year) || !outbound(a,[p]))continue
    const line=ancestors(a,p)
    const q=b.people.find(q=>free(b,q) && p.sex!==q.sex && !b.away.includes(q.id) &&
      ![...ancestors(b,q)].some(id=>line.has(id)))
    if(q)return [{drop:[p.id],camp:p.tribe,paid:2,exchange:true},registry.transfer(a.index,b.index,[p],q.tribe)]
  }
}

export function contact(routes,registry,a,b,households,audit,renew=false){
  assert.ok(a.index===b.peer && b.index===a.peer && a.time===b.time && a.y===b.y && a.baseCall===b.baseCall)
  const key=a.index+'/'+b.index
  const memory=routes.get(key)??{}
  routes.set(key,memory)
  const known=a.y-memory.last<=14
  const empty=!a.people.length || !b.people.length
  const landing=memory.landing
  const mapped=landing && a.y-landing.y<=14 && empty && (a.people.length?a:b).index===landing.source
  if(!empty || !mapped)delete memory.landing
  let result
  if(empty || known || !a.baseCall){
    registry.receive(a)
    registry.receive(b)
    if(empty){
      const [from,to]=a.people.length?[a,b]:[b,a]
      if(from.people.length && mapped){
        result=colony(registry,from,to,landing,audit,renew)
        if(result)delete memory.landing
      }
      if(!result && from.people.length && !mapped && (known || a.baseCall))result=scout(from,to,memory,audit)
      if(result && from===b)result.reverse()
    }else if(known){
      const [from,to]=a.seed%2?[a,b]:[b,a]
      result=exchange(registry,from,to)??exchange(registry,to,from)?.reverse()??
        aid(from,to)??aid(to,from)?.reverse()
      if(result && from===b)result.reverse()
    }
  }
  if(!result && !empty && (known || a.baseCall)){
    // A repeat may also send an ordinary delegation. The registry has
    // already received this year's births on a remembered route.
    result=meet(registry,a,b,households,known)
  }
  if(!empty && result?.some(r=>r.drop || r.visit!=null || r.send)){
    memory.last=a.y
    if(known)result[0].repeat=true
  }
  return result??[{},{}]
}

export function unload(w,change,s){
  if(change.scout!=null){
    const c=w.camps[change.scout]
    assert.ok(sumStock(c)>=4)
    c.lots=c.lots.map(n=>n*(1-4/sumStock(c)))
    c.cost+=4
    s.scouts++
    update(c)
  }
  if(change.colony){
    const i=change.add[0].tribe,c=w.camps[i]
    assert.equal(w.people.length,0)
    // The vacant hearth can have stale last-week totals. Discard these.
    w.camps[i]={x:c.x,z:c.z,potential:c.potential,store:0,dried:0,stock:0,preserved:0,
      lots:[0,0,0],cost:0,routes:{},review:w.quarter,lastGap:0}
    s.colonies++
    s.settlers+=change.add.length
  }
  if(change.repeat)s.returns++
  if(change.exchange)s.exchanges++
  if(change.drop || change.add || change.visit!=null || change.host!=null)applyVisit(w,change,s,false)
  if(change.send){
    const {i,lots,cost}=change.send,c=w.camps[i]
    const before=sumStock(c)
    c.lots=c.lots.map((n,k)=>Math.max(0,n-lots[k]-cost*n/before))
    assert.ok(Math.abs(before-sumStock(c)-total(lots)-cost)<1e-8)
    c.cost+=cost
    s.sent+=total(lots)
    if(cost){s.aid++;s.gifts+=total(lots)}
    update(c)
  }
  if(change.receive){
    const {j,lots,composition}=change.receive,c=w.camps[j]
    transferMix({lots,composition},c,1)
    c.lots=c.lots.map((n,k)=>n+lots[k])
    s.received+=total(lots)
    update(c)
  }
}

function update(c){
  c.stock=c.lots[0]+c.lots[2]
  c.preserved=c.lots[1]
  c.store=c.stock/92
  c.dried=c.preserved/92
}
