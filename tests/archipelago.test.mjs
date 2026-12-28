import test from 'node:test'
import assert from 'node:assert/strict'
import {applyVisit,Registry,meet,invitation,seedFamilies,penetrance,childSurvival} from '../tools/archipelago.mjs'
import {watchWorld} from '../src/annualPersistence.js'
import {simplify} from '../web/seasonal.mjs'
import {kinship} from '../web/pedigree.mjs'
import {year} from '../web/weeklyFamilies.mjs'

test('Same summer opportunities, one partner per island, all seven neighbours in seven years',()=>{
  const counts={}
  for(const panel of ['L72','P72','R72','S72','S500']){
    let calls=0
    for(let i=0;i<8;i++){
      const visited=new Set()
      for(let y=1;y<=1000;y++){
        const a=invitation(panel,1,y,i,1)
        const b=invitation(panel,1,y,a.peer,1)
        assert.ok(a.peer!==i && b.peer===i && b.seed===a.seed && b.slot===a.slot)
        visited.add(a.peer)
        if(y===7)assert.equal(visited.size,'LP'.includes(panel[0])?1:7)
        if(invitation(panel,1,y,i))calls++
      }
    }
    counts[panel]=calls
  }
  assert.equal(new Set(Object.values(counts)).size,1)
  assert.ok(counts.L72>650 && counts.L72<950)
})

test('All starting sizes include the same original families and no orphan parent IDs',()=>{
  const make=k=>simplify(watchWorld(98858007+k,false,true,true,true,true,true),true)
  let previous=[]
  for(const n of [72,150,300,500]){
    const initial=make(0),time=initial.time+2*year
    const people=seedFamilies({time,origin:initial.origin,camps:initial.camps},initial,n,make)
    assert.equal(people.length,n)
    const identity=({id,born,parents,genes,loadVariants,tribe})=>({id,born,parents,genes,loadVariants,tribe})
    assert.deepEqual(people.slice(0,previous.length).map(identity),previous.map(identity))
    for(const p of people){
      if(p.youngest!=null)assert.equal(people[p.youngest].parents[0],p.id)
      assert.ok(p.parents.every(i=>i<p.id && people[i].born<p.born && people[i].tribe===p.tribe))
      assert.ok([...p.loadVariants.single,...p.loadVariants.double].every(v=>Math.floor(v/3)<=p.id))
    }
    previous=people
  }
})

test('The recessive upper scenario is bounded and integrates to its childhood target',()=>{
  const p={loadVariants:{double:[4]}}
  let survival=1
  for(let week=1;week<=522;week++)survival*=childSurvival(p,week*7/365,7)
  assert.ok(Math.abs(1-survival-penetrance)<1e-10)
  assert.ok(Math.abs(1-(1-penetrance/64)**4-.035)<1e-12)
  assert.equal(childSurvival(p,12,7),1)
  assert.equal(childSurvival({loadVariants:{double:[]}},1,7),1)
})

function harbour(index,peer){
  const time=40*year
  const records=[[0,0,[]],[1,year,[]],[2,35*year,[0,1]],[3,0,[]]]
  const people=records.map(([id,born,parents])=>({id,born,parents,tribe:0,energy:100,
    skill:.6,sex:Number(id===1),partner:id<2?1-id:null,carer:id===2?1:null,
    agent:{id:'p'+id,experience:5},mealDue:.25,loadVariants:{single:[0,3],double:[]}}))
  return {index,peer,time,y:1,seed:1,base:0,records,people,camps:[{lots:[10,5,5],cost:0,x:1,z:2}],
    away:[],lineage:structuredClone(records),weekly:{clock:{opening:1,deferred:0,served:0,departed:0},strait:{migrants:{}}}}
}

test('A household moves intact, preserving parentage, partners, energy debt and variants across a third island',()=>{
  const a=harbour(0,1),b=harbour(1,0),c=harbour(2,1)
  b.camps[0].lots=[90,5,5]
  const registry=new Registry()
  const [send,land]=meet(registry,a,b,true)
  const totals=()=>({invitations:0,arrivals:0,departures:0,travel:0,families:0,familyMembers:0})
  const x=totals(),z=totals()
  applyVisit(a,send,x)
  applyVisit(b,land,z)
  assert.equal(x.departures,3)
  assert.equal(z.arrivals,3)
  assert.equal(a.people.length,1)
  assert.equal(b.people.length,7)
  assert.equal(x.travel,6)
  assert.equal(a.camps[0].lots.reduce((s,n)=>s+n),14)
  const [father,mother,child]=land.add
  assert.equal(mother.partner,father.id)
  assert.equal(father.partner,mother.id)
  assert.equal(kinship(b,mother.id,child.id),.25)
  assert.equal(kinship(b,0,child.id),0)
  assert.equal(child.agent.experience,5)
  registry.receive(c)
  const third=registry.transfer(1,2,[child],0)
  const home=registry.transfer(2,0,third.add,0)
  assert.equal(home.records.length,0)
  assert.equal(home.add[0].id,2)
  assert.deepEqual(home.add[0].parents,[0,1])
  assert.deepEqual(home.add[0].loadVariants.single,[0,3])
})

test('No empty hosts, foodless journeys, separated children or departures by the active relief crew',()=>{
  for(const edit of [(a,b)=>{b.people=[]},a=>{a.camps[0].lots=[0,0,0]},a=>a.away.push(0),a=>{a.people[2].crossed=true}]){
    const a=harbour(0,1),b=harbour(1,0)
    b.camps[0].lots=[90,5,5]
    edit(a,b)
    const [send,land]=meet(new Registry(),a,b,true)
    assert.ok(!send.drop && !land.add)
  }
})

import {Grounds,households,found} from '../tools/territory.mjs'
import {contact,unload} from '../tools/voyages.mjs'

test('A paid survey precedes a real family landing. Passage and food are separate',()=>{
  const a=harbour(0,1),b=harbour(1,0),registry=new Registry(),routes=new Map()
  b.people=[]
  b.weekly.clock.opening=0
  b.camps[0].area=12
  b.camps[0].food=50
  b.camps[0].lots.fill(0)
  a.camps[0].lots=[30,5,5]
  a.baseCall=b.baseCall=true
  const stats=()=>({scouts:0,settlers:0,colonies:0,invitations:0,departures:0,arrivals:0,
    families:0,familyMembers:0,sent:0,received:0,travel:0})
  const s=stats(),t=stats()
  const trip=()=>{
    const [send,land]=contact(routes,registry,a,b,false)
    unload(a,send,s)
    unload(b,land,t)
  }
  trip()
  assert.equal(s.scouts,1)
  assert.equal(b.people.length,0)
  assert.equal(a.camps[0].cost,4)
  for(const w of [a,b])Object.assign(w,{baseCall:false,base:4,records:[],y:8})
  trip()
  assert.equal(t.colonies,1)
  assert.equal(t.settlers,3)
  assert.equal(s.travel,6)
  assert.equal(s.departures,t.arrivals)
  assert.equal(kinship(b,b.people[0].id,b.people[2].id),.25)
  assert.equal(s.sent,t.received)
  assert.ok(Math.abs(a.camps[0].stock+a.camps[0].preserved-27)<1e-8)
  assert.ok(Math.abs(b.camps[0].stock+b.camps[0].preserved-3)<1e-8)
})

test('Known routes can deliver surplus, expired routes cannot',()=>{
  for(const y of [15,16]){
    const a=harbour(0,1),b=harbour(1,0)
    a.baseCall=b.baseCall=false
    a.y=b.y=y
    b.camps[0].lots=[1,0,0]
    const [offer,receive]=contact(new Map([['0/1',{last:1}]]),new Registry(),a,b,false)
    assert.equal(!!offer.send,y===15)
    if(!offer.send)continue
    const s={sent:0,aid:0,gifts:0,returns:0},t={received:0}
    unload(a,offer,s)
    unload(b,receive,t)
    assert.equal(s.sent,t.received)
    assert.ok(Math.abs(s.sent-5.64)<1e-8)
    assert.ok(Math.abs([...a.camps[0].lots,...b.camps[0].lots].reduce((x,y)=>x+y)-19)<1e-8)
  }
})

test('Local stock stays depleted across moves, competing claims and recovery',()=>{
  const a={x:1,z:0},b={x:2,z:0}
  const land=new Grounds([a,b],[[{reach:[2,0],capacity:20,stock:20},{reach:[0,2],capacity:20,stock:20}]])
  const harvest=(amount,...cs)=>land.harvest({stock:[amount],capacity:[40]},cs.map(c=>({c,request:30})),[1]).flat()
  assert.deepEqual(harvest(40,a,a),[10,10])
  assert.deepEqual(harvest(20,a),[0])
  assert.deepEqual(harvest(25,a),[5])
  assert.deepEqual(harvest(20,b),[20])
  assert.equal(land.survey(a).food,0)
  assert.equal(land.survey(b).food,0)
})

test('Crowding splits whole families only when both sides can eat',()=>{
  const w={time:40*year,weekly:{relief:{trips:[]},catchment:{grounds:{survey:()=>({food:140})}}}}
  const people=Array.from({length:10},(_,i)=>harbour(0,1).people.slice(0,3).map(p=>({...p,
    id:p.id+i*3,partner:p.partner==null?null:p.partner+i*3,parents:p.parents.map(id=>id+i*3),
    carer:p.carer==null?null:p.carer+i*3}))).flat()
  const c={store:1,dried:0,potential:20}
  w.weekly.relief.trips=[{crew:[1]}]
  const party=households(w,people)
  assert.equal(party.length,15)
  assert.ok(party.every(p=>p.id>2 && p.parents.every(id=>party.some(q=>q.id===id))))
  assert.equal(found(w,people,c,c,false,()=>false),undefined)
  assert.deepEqual(found(w,people,c,c,false,()=>true),party)
})

test('A remembered passage can carry an eligible adult, never a protected dependant',()=>{
  const a=harbour(0,1),b=harbour(1,0)
  a.people[3].unpairedSince=0
  b.people[3].unpairedSince=0
  b.people[3].sex=1
  a.baseCall=b.baseCall=false
  a.y=b.y=8
  const [send,land]=contact(new Map([['0/1',{last:1}]]),new Registry(),a,b,false)
  assert.deepEqual(send.drop,[3])
  assert.equal(land.add[0].partner,null)
  assert.ok(send.exchange && send.repeat)
})

test('Outer-band effort is bounded and introducing a real stock error still fails',()=>{
  const c={x:1,z:0},row={reach:[1],capacity:20,stock:20}
  const land=new Grounds([c],[[row]])
  const [[got]]=land.harvest({stock:[20],capacity:[20]},[{c,request:7}],[1])
  assert.ok(Math.abs(got-5.5)<1e-8)
  assert.equal(row.stock,14.5)
  assert.throws(()=>land.harvest({stock:[21],capacity:[20]},[],[1]),/Territory balance/)
})

test('Return sensitivity changes only the crossing restriction after seven years',()=>{
  for(const [years,renew,expected] of [[6,true,0],[7,false,0],[7,true,1]]){
    const a=harbour(0,1),b=harbour(1,0)
    a.people[0].crossed=true
    a.people[0].movedAt=a.time-years*year
    b.people=[]
    a.baseCall=b.baseCall=false
    a.y=b.y=8
    const routes=new Map([['0/1',{landing:{source:0,y:1,j:0,food:100}}]])
    const audit={landed:0,alreadyCrossed:0}
    const [,arrival]=contact(routes,new Registry(),a,b,true,audit,renew)
    assert.equal(+!!arrival.colony,expected)
    assert.equal(audit.landed,expected)
    assert.equal(audit.alreadyCrossed,1-expected)
  }
})
