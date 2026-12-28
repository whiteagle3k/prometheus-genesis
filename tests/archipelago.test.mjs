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
