// The harbour runs between summer quarters. Each worker owns a complete
// island. Only a scheduled pair synchronizes, independent of CPU speed.
import assert from 'node:assert/strict'
import {rand} from '../src/island.js'
import {inheritLoad} from '../src/recessive.js'
import {age,fertile,year} from '../web/weeklyFamilies.mjs'
import {checkClock} from '../web/clock.mjs'

export const sites=[0,1,2,3,12,13,14,15]
export const panels=['L72','P72','R72','S72','S150','S300','S500']
// Four independent private markers in the two common grandparents.
// For each marker both cousins transmit it with probability (1/8)^2.
export const penetrance=64*(1-Math.pow(1-.035,.25))
export function childSurvival(p,a,span){
  const count=p.loadVariants.double.length
  if(!count || a-span/365>=10)return 1
  const years=Math.max(0,Math.min(10,a)-Math.max(0,a-span/365))
  return Math.pow(1-penetrance,count*years/10)
}

// Every size starts with a prefix of the same families. Keep the six
// resource patches and their stores fixed, including in the crowded starts.
export function seedFamilies(w,initial,n,generate){
  const roster=[]
  for(let block=0;roster.length<n;block++){
    const source=block?generate(block):initial
    const base=roster.length
    for(const p of source.people){
      if(roster.length===n)break
      assert.equal(p.id+base,roster.length)
      assert.ok(!p.died && !p.due && p.parents.every(i=>i<p.id))
      // Distribute the partial last block by family, keeping parents together.
      const id=roster.length,tribe=(p.tribe+block)%w.camps.length
      p.parents=p.parents.map(i=>i+base)
      Object.assign(p,{id,tribe,birthCamp:tribe,born:p.born+w.time-source.time,
        x:w.camps[tribe].x,z:w.camps[tribe].z,skill:age(source,p)>=16?.5:0,name:'P'+id})
      p.bonds=Object.fromEntries(Object.entries(p.bonds??{}).filter(([i])=>base+Number(i)<n)
        .map(([i,v])=>[base+Number(i),v]))
      delete p.lactatingUntil
      delete p.youngest
      if(p.parents.length){
        const mother=roster[p.parents[0]]
        if(mother.youngest==null || roster[mother.youngest].born<p.born)mother.youngest=id
      }
      p.loadVariants=inheritLoad(w.origin,id,p.parents.map(i=>roster[i]))
      if(p.agent)p.agent.id='p'+id
      roster.push(p)
    }
  }
  for(const p of roster)if(p.youngest!=null && roster[p.youngest].born+3*year>w.time)
    p.lactatingUntil=roster[p.youngest].born+3*year
  return roster
}

// Circle schedule. Each island has exactly one potential partner per year.
// Slot draws are identical across fixed and rotating networks.
export function invitation(panel,rep,y,index,probability=.1){
  const order=[0,2,4,6,7,5,3,1]
  if('RS'.includes(panel[0]))for(let k=0;k<(y-1)%7;k++)order.splice(1,0,order.pop())
  const i=order.indexOf(index),slot=Math.min(i,7-i)
  const clock={seed:(Math.imul(rep,0x765ad63b)^Math.imul(y,0x9e3779b1)^Math.imul(slot+1,0x85ebca6b))>>>0}
  if(rand(clock)>=probability)return null
  return {y,peer:order[7-i],slot,seed:clock.seed}
}

// Map each island-local lineage index to one permanent birth identity.
// Import an ancestor at most once even on a trip back via a third island.
export class Registry {
  constructor(){
    this.books=sites.map(()=>({keys:[],ids:new Map(),lines:[]}))
  }
  receive({index,base,records}){
    const b=this.books[index]
    assert.equal(b.keys.length,base)
    for(const [id,born,parents] of records){
      assert.equal(id,b.keys.length)
      const key=index+'/'+id
      b.ids.set(key,id)
      b.keys.push(key)
      b.lines.push([id,born,parents])
    }
    return b
  }
  transfer(source,target,party,host){
    const a=this.books[source],b=this.books[target],start=b.keys.length
    function register(id){
      if(id==null)return null
      const key=a.keys[id]
      assert.ok(key)
      if(b.ids.has(key))return b.ids.get(key)
      const [,born,parents]=a.lines[id]
      const family=parents.map(register)
      const local=b.keys.length
      b.ids.set(key,local)
      b.keys.push(key)
      b.lines.push([local,born,family,-1])
      return local
    }
    const variant=v=>3*register(Math.floor(v/3))+v%3
    const add=party.map(original=>{
      const p=structuredClone(original)
      p.id=register(original.id)
      p.parents=[...b.lines[p.id][2]]
      for(const field of ['partner','carer','priorStudyChild']){
        if(p[field]!=null)p[field]=register(p[field])
      }
      for(const kind of ['single','double'])p.loadVariants[kind]=p.loadVariants[kind].map(variant)
      if(p.bonds)p.bonds=Object.fromEntries(Object.entries(p.bonds).map(([id,v])=>[register(+id),v]))
      p.tribe=host
      p.crossed=true
      if(p.agent){p.agent.id='p'+p.id;delete p.agent.source}
      for(const k of ['lore','routes','foodRoutes','banks','mate','youngest','carer'])delete p[k]
      return p
    })
    return {add,records:b.lines.slice(start)}
  }
}
const stock=c=>c.lots.reduce((a,b)=>a+b,0)
const choose=(clock,items)=>items[Math.floor(rand(clock)*items.length)]
export const free=(w,p)=>fertile(w,p) && p.partner==null && !p.delivery && !(p.seekAfter>w.time)
export const nursing=(w,p)=>p.lactatingUntil>w.time || w.time-p.lastDelivery<3*year
export function outbound(w,people,renew=false){
  const ids=new Set(people.map(p=>p.id))
  const tribe=people[0].tribe
  const band=w.people.filter(p=>p.tribe===tribe)
  return people.every(p=>p.tribe===tribe && !w.away.includes(p.id) && !p.delivery &&
    (!p.crossed || renew && w.time-p.movedAt>=7*year) && p.energy>40 && !nursing(w,p)) &&
    band.some(p=>!ids.has(p.id) && !w.away.includes(p.id) && age(w,p)>=18 && age(w,p)<65) &&
    stock(w.camps[tribe])>=band.length+2*people.length &&
    !w.people.some(p=>age(w,p)<12 && !ids.has(p.id) && (ids.has(p.carer)||p.parents.some(i=>ids.has(i))))
}

function familyTrip(w,to,clock){
  const families=[]
  for(const p of w.people){
    if(!p.sex || p.partner==null || age(w,p)<18)continue
    const mate=w.people.find(q=>q.id===p.partner && q.partner===p.id)
    if(!mate)continue
    const children=w.people.filter(q=>age(w,q)<18 && (q.carer===p.id || q.carer===mate.id ||
      q.parents.includes(p.id) || q.parents.includes(mate.id)))
    if(children.some(q=>q.partner!=null || (q.carer!=null && ![p.id,mate.id].includes(q.carer))))continue
    const party=[p,mate,...children]
    if(outbound(w,party))families.push(party)
  }
  if(!families.length)return
  const party=choose(clock,families),from=party[0].tribe
  const band=w.people.filter(p=>p.tribe===from)
  const options=to.camps.map((c,i)=>{
    const hosts=to.people.filter(p=>p.tribe===i)
    if(!hosts.some(p=>age(to,p)>=18 && !to.away.includes(p.id)))return null
    const buffer=stock(c)/(hosts.length+party.length)
    return buffer>stock(w.camps[from])/band.length && buffer>=2 ? {i,buffer}:null
  }).filter(Boolean).sort((a,b)=>b.buffer-a.buffer)
  if(options.length)return {party,host:options[0].i}
}

export function meet(registry,left,right,households,registered=false){
  assert.ok(left.index===right.peer && left.peer===right.index && left.y===right.y &&
    left.time===right.time && left.seed===right.seed)
  if(!registered)for(const w of [left,right])registry.receive(w)
  const clock={seed:left.seed}
  const [a,b]=rand(clock)<.5?[left,right]:[right,left]
  const results=[{},{}]
  const source=left===a?0:1
  const singles=a.people.filter(p=>free(a,p) && a.time-p.unpairedSince>=year && outbound(a,[p]))
  const p=singles.length?choose(clock,singles):null
  const hosts=p?b.people.filter(q=>free(b,q) && p.sex!==q.sex && !b.away.includes(q.id)):[]
  let trip
  if(hosts.length)trip={party:[p],host:choose(clock,hosts).tribe}
  // A summer delegation can negotiate a move to a better supplied camp.
  // Single-adult opportunities have priority in every arm.
  if(!trip && households)trip=familyTrip(a,b,clock)
  if(trip){
    const {party,host}=trip
    results[source]={drop:party.map(q=>q.id),camp:party[0].tribe,paid:2*party.length}
    results[1-source]=registry.transfer(a.index,b.index,party,host)
  }
  // Even a visit without resettlement takes time and food. A returning
  // delegate can learn one step from a more experienced host.
  if(!trip && households){
    const visitors=a.people.filter(q=>age(a,q)>=18 && age(a,q)<65 && q.energy>40 &&
      !q.delivery && !nursing(a,q) && !a.away.includes(q.id) &&
      stock(a.camps[q.tribe])>=2+a.people.filter(r=>r.tribe===q.tribe).length)
    const guides=b.people.filter(q=>age(b,q)>=18 && !b.away.includes(q.id))
    if(visitors.length && guides.length){
      const guest=choose(clock,visitors),guide=choose(clock,guides)
      results[source]={visit:guest.id,guideSkill:guide.skill,camp:guest.tribe,paid:2}
      results[1-source]={host:guide.tribe}
    }
  }
  return results
}

export function applyVisit(w,change,s,countInvitation=true){
  if(countInvitation)s.invitations++
  const {drop,add,records,paid,camp}=change
  if(change.host!=null){
    w.camps[change.host].cost++
    s.hosted++
  }
  if(change.visit!=null){
    const guest=w.people.find(p=>p.id===change.visit)
    guest.skill+=Math.min(.04,Math.max(0,change.guideSkill-guest.skill))
    s.visits++
  }
  if(drop || change.visit!=null){
    const c=w.camps[camp],before=stock(c)
    assert.ok(before>=paid && paid===(drop?.length??1)*2)
    c.lots=c.lots.map(n=>n*(before-paid)/before)
    c.stock=c.lots[0]+c.lots[2]
    c.preserved=c.lots[1]
    c.store=c.stock/92
    c.dried=c.preserved/92
    c.cost+=paid
    s.travel+=paid
  }
  if(drop){
    s.departures+=drop.length
    const old=w.people.length
    w.people=w.people.filter(p=>{
      if(!drop.includes(p.id))return true
      w.weekly.clock.departed+=p.mealDue??0
      return false
    })
    assert.equal(old-w.people.length,drop.length)
  }
  if(add){
    for(const line of records){
      assert.equal(line[0],w.lineage.length)
      w.lineage.push(line)
    }
    for(const p of add){
      assert.ok(!w.people.some(q=>q.id===p.id))
      const c=w.camps[p.tribe]
      Object.assign(p,{x:c.x,z:c.z,movedAt:w.time})
      w.weekly.clock.opening+=p.mealDue??0
      w.people.push(p)
      w.weekly.strait.migrants[p.id]=true
    }
    s.arrivals+=add.length
    if(add.length>1){s.families++;s.familyMembers+=add.length}
  }
  checkClock(w)
}
