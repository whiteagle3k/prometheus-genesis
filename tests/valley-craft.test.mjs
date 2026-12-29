import test from 'node:test'
import assert from 'node:assert/strict'
import {startCraft} from '../tools/valley-craft.mjs'
import {provisionBank} from '../web/corridor.mjs'
const year=8760
function setup(teaching=true,id=4){
  const person=(id,tribe)=>({id,name:'P'+id,tribe,parents:[],born:-20*year,generation:0,
    x:0,z:0,energy:100,hunger:0,genes:{learn:.5,dexterity:0},agent:{goal:'learn'}})
  const p=person(id,0),q=person(9,1),w={time:0,origin:1,yearDays:365,weekly:{weeks:0},people:[p,q]}
  const row=p=>({c:{x:0,z:0},i:p.tribe,span:7,adults:[p],band:[p],game:0,plants:1})
  const craft=startCraft(w,teaching),r=row(p),s=row(q)
  const tick=(busy=false)=>{
    craft.begin()
    const net=craft.plan(r,2,busy)
    craft.returned(r)
    w.time+=168
    w.weekly.weeks++
    return net
  }
  return {w,p,q,craft,r,s,tick}
}

test('A workshop uses prior harvest, personal practice, a shaft and four hours even on failure',()=>{
  for(const id of [0,4]){
    const {w,p,r,tick,craft}=setup(true,id)
    r.plants=0
    for(let i=0;i<4;i++)assert.equal(tick(),2)
    assert.equal(r.bench.wood,0)
    assert.equal(p.practice,undefined)
    r.plants=1
    for(let i=0;i<4;i++)tick()
    assert.equal(tick(true),2)
    for(let i=0;i<3;i++)tick()
    assert.equal(tick(),2-.5/7)
    assert.equal(r.bench.wood,8)
    const counts=craft.census().craft
    assert.equal(counts.attempts,1)
    assert.equal(counts.failures,Number(!id))
    assert.equal(counts.trialDays,.5)
    assert.equal(w.innovation.uses,Number(!!id))
    if(id)assert.ok(r.carryFactor>1 && r.carryFactor<=1.05)
  }
})
test('Demonstration requires repeated contact and follows the actual inventor across a death',()=>{
  for(const enabled of [false,true]){
    const {w,p,q,r,s,craft,tick}=setup(enabled)
    for(let i=0;i<5;i++)tick()
    const id=p.tools.forage.id
    const contact=new Map([['0/1',1]])
    craft.share([r,s],contact) // old demonstration
    assert.equal(q.observed,undefined)
    for(let i=0;i<3;i++){
      craft.returned(r)
      craft.share([r,s],new Map())
      assert.equal(q.know,undefined)
      craft.share([r,s],contact)
      craft.share([r,s],contact)
      if(i<2)assert.equal(q.know,undefined)
      w.time+=168
    }
    assert.equal(craft.census().craft.intercamp,Number(enabled))
    if(!enabled)continue
    assert.equal(q.know[id].chain.root,p.id)
    w.people=[q]
    w.time=year
    assert.equal(craft.census().craft.afterFounder,0)
    craft.plan(s,2,false)
    craft.returned(s)
    w.time=2*year
    assert.equal(craft.census().craft.afterFounder,1)
    w.time=4*year
    craft.begin()
    assert.equal(craft.census().craft.living,0)
    assert.equal(q.tools.forage,undefined)
    assert.equal(craft.census().craft.designs,1)
  }
})
test('A tool cannot raise fish or game returns or breach the exterior cap',()=>{
  const fit={rate:1,upper:1,novice:1,mix:[.5,.3,.2],days:92,peak:12}
  const run=(carryFactor,work)=>{
    const corridor={fit:[fit],available:0,harvest:[0,0,0]}
    const r={c:{potential:12,stock:10,preserved:0},need:1,supply:1,weatherFactor:1,
      span:7,weights:[1],carryFactor}
    provisionBank({quarter:0,weekly:{corridor,basin:{shared:true}}},r,work,0)
    return r
  }
  const base=run(1,8),tool=run(1.1,8)
  assert.ok(tool.request>base.request)
  assert.equal(base.game,tool.game)
  assert.equal(base.bankFish,tool.bankFish)
  assert.equal(run(1.1,20).request,run(1,20).request)
})
test('A newly learned composite needs materials before it can affect a strike',()=>{
  const {w,p,craft}=setup()
  const id='fish-taper-fibre-bone'
  p.know={[id]:{at:0,teacher:1,uses:0}}
  p.tools={fish:{id,steps:['taper','fibre','bone'],merit:.4}}
  p.wear={fish:0}
  w.innovation.stats[id]={uses:0}
  assert.equal(craft.strike(p),0)
  assert.equal(w.innovation.uses,0)
  p.wear.fish=1
  assert.equal(craft.strike(p),.4)
  assert.equal(craft.strike(p),0)
  assert.equal(w.innovation.uses,1)
})
