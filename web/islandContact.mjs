// A paired-island sensitivity study. Both islands advance independently
// to the same date. A landing moves an existing adult, never a new founder.
import {rand} from '../src/island.js'
import {age,fertile,year} from './weeklyFamilies.mjs'

export function openStrait(w,other){
  if(w.weekly.strait || !w.weekly.daily || w.origin===other || w.setup.geo==='earth')
    throw Error('Expected two distinct islands')
  w.weekly.strait={other,ids:{},incoming:0,outgoing:0,opportunities:0,paid:0,children:0,migrants:{}}
}

// Reuse the same local lineage index on every subsequent crossing.
// Only ancestor records are copied. Variant numbers encode 3*originID+slot.
function register(from,to,id){
  const source=from.weekly.strait.ids,target=to.weekly.strait.ids
  if(source[id]!=null)return source[id]
  const [,born,parents,,died]=from.lineage[id]
  const family=parents.map(i=>register(from,to,i))
  const local=to.lineage.length
  to.lineage.push([local,born,family,-1,...(died?[died]:[])])
  source[id]=local
  target[local]=id
  return local
}

function free(w,p){
  return fertile(w,p) && p.partner==null && !p.delivery && !(p.seekAfter>w.time)
}

function tryCross(from,to,clock){
  const candidates=from.people.filter(p=>free(from,p) && !p.crossed && p.energy>40 &&
    !from.weekly.relief?.trips.some(t=>t.crew.includes(p.id)) &&
    from.time-p.unpairedSince>=year && !(p.lactatingUntil>from.time) &&
    !from.people.some(q=>age(from,q)<12 && (q.carer===p.id || q.parents.includes(p.id))))
  if(!candidates.length)return false
  const p=candidates[Math.floor(rand(clock)*candidates.length)]
  const hosts=to.people.filter(q=>free(to,q) && p.sex!==q.sex)
  if(!hosts.length)return false
  const c=from.camps[p.tribe],host=hosts[Math.floor(rand(clock)*hosts.length)].tribe
  const site=to.camps[host]
  const stock=c.lots.reduce((a,b)=>a+b,0)
  const residents=from.people.filter(q=>q.tribe===p.tribe)
  // Two rations of travel provisions plus two worker-days. The source
  // must retain one day's buffer and another working-age adult.
  if(stock<residents.length+2 || !residents.some(q=>q!==p && age(from,q)>=18 && age(from,q)<65))return false
  const id=register(from,to,p.id)
  if(to.people.some(q=>q.id===id))throw Error('Duplicate migrant')
  const rekey=v=>3*register(from,to,Math.floor(v/3))+v%3
  const load=p.loadVariants
  // A sire snapshot for an existing pregnancy can still refer to the
  // source load. Give the traveller an independent destination encoding.
  p.loadVariants={...load,single:load.single.map(rekey),double:load.double.map(rekey)}
  if(from.weekly.clock && to.weekly.clock){
    from.weekly.clock.departed+=p.mealDue??0
    to.weekly.clock.opening+=p.mealDue??0
  }
  if(p.priorStudyChild!=null)p.priorStudyChild=register(from,to,p.priorStudyChild)
  c.lots=c.lots.map(n=>n*(stock-2)/stock)
  c.stock=c.lots[0]+c.lots[2]
  c.preserved=c.lots[1]
  c.store=c.stock/92
  c.dried=c.preserved/92
  c.cost+=2
  from.weekly.strait.outgoing++
  from.weekly.strait.paid+=2
  to.weekly.strait.incoming++
  to.weekly.strait.migrants[id]=true
  from.people.splice(from.people.indexOf(p),1)
  Object.assign(p,{id,tribe:host,parents:[...to.lineage[id][2]],x:site.x,z:site.z,
    crossed:true,movedAt:to.time,carer:null})
  if(p.agent){
    p.agent.id='p'+id
    delete p.agent.source
  }
  // Bank identifiers and routes have meaning only on the source map.
  for(const key of ['lore','routes','foodRoutes','banks','mate','youngest'])delete p[key]
  to.people.push(p)
  return true
}

export function crossing(a,b,probability=.1){
  if(a.time!==b.time || a.quarter!==b.quarter || a.quarter%4!==1 ||
     a.weekly.strait?.other!==b.origin || b.weekly.strait?.other!==a.origin ||
     a.weekly.strait.last===a.quarter || b.weekly.strait.last===b.quarter)
    throw Error('Unpaired or repeated summer')
  for(const w of [a,b])w.weekly.strait.last=w.quarter
  const salt=Math.imul(a.weekly.rangeStudy?.rep??0,0x85ebca6b)
  const clock={seed:(a.origin^b.origin^salt^Math.imul(a.quarter,0x9e3779b1))>>>0}
  if(rand(clock)>=probability)return false
  for(const w of [a,b])w.weekly.strait.opportunities++
  return rand(clock)<.5?tryCross(a,b,clock):tryCross(b,a,clock)
}
