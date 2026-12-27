import test from 'node:test'
import assert from 'node:assert/strict'
import {watchWorld} from '../src/annualPersistence.js'
import {routeChoices,startRoute,markDelivery,costRoute,netRate} from '../src/routeStudy.js'
import {season} from '../src/species.js'
import {worthMoving} from '../web/frontier.mjs'
import {routeAudit} from '../tools/routeAudit.mjs'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

function world(){
  const w=watchWorld(6648,false,true,true,true,true,true)
  const c=w.tribes[0]
  w.routeStudy={}
  w.time=9
  c.diet.stock.fill(0)
  c.size=12
  const p=w.people.find(p=>p.tribe===0 && w.time-p.born>=18*8760)
  Object.assign(p,{hp:100,energy:100,stamina:100,thirst:0,hunger:30,x:c.x,z:c.z,load:0})
  return {w,p,c}
}

test('Net harvest falls with work time, distance and body mass',()=>{
  const {w,p,c}=world()
  const t={x:c.x-1,z:c.z}
  assert.equal(netRate(w,p,c,{x:c.x+1,z:c.z},1800,1),-Infinity)
  const rate=netRate(w,p,c,t,1800,1)
  assert.ok(rate>0 && rate<netRate(w,p,c,c,1800,1))
  assert.ok(netRate(w,p,c,t,1800,2)<rate)
  p.body.mass*=1.5
  assert.ok(netRate(w,p,c,t,1800,1)<rate)
  assert.ok(netRate(w,p,c,t,0,1)<0)
})

test('Cost follows the loaded leg across a save, empty trips have no food credit',()=>{
  const {w,p,c}=world()
  const target={x:c.x+2,z:c.z}
  p.action='forage'
  startRoute(w,p,target)
  p.lastKcal=110
  w.time++
  costRoute(w,p,2)
  assert.equal(p.routes,undefined)
  c.diet.delivered[0]+=900
  markDelivery(p,c,0)
  const q=JSON.parse(JSON.stringify(p))
  q.lastKcal=140
  w.time++
  costRoute(w,q,2)
  assert.equal(q.routes[0].net,325)
  assert.equal(w.routeStudy.spent,250)
  assert.equal(w.routeStudy.kept,900)
  assert.equal(w.routeStudy.km,4*w.region.km)
  startRoute(w,q,target)
  q.action='return'
  w.time++
  costRoute(w,q,0)
  assert.equal(w.routeStudy.empty,1)
  assert.equal(w.routeStudy.kept,900)
  assert.ok(q.routes[0].net<325)
  assert.equal(p.routes,undefined)
})

test('Seasonal search uses only personal records and preserves urgent choices',()=>{
  const {w,p,c}=world()
  const options=()=>[['drink',2,'Thirst',c],['explore',.4,'Curiosity',p.dest]]
  const run=()=>{
    delete p.sweep
    const list=options()
    routeChoices(w,p,c,list,1)
    assert.equal(list[0][1],2)
    return list[1]
  }
  const t=run()[3]
  assert.equal(t.day,0)
  w.time+=8760
  p.routes=[{x:t.x,z:t.z,at:9,retry:60,net:250,season:season(w)}]
  assert.equal(run()[3].learned,true)
  p.routes[0].season=(season(w)+1)%4
  assert.ok(!run()[3].learned)
  p.thirst=90
  assert.equal(run()[0],'return')
  assert.ok(c.diet.stock.every(k=>k===0))
})

test('Relocation weighs travel, sustained demand and recently moved dependants',()=>{
  const w={time:12000}, c={potential:10,lastGap:.09}, target={potential:12,lastGap:0}
  const q={movedAt:11980}
  assert.equal(worthMoving(w,c,target,[{},q],10,5,20),false)
  assert.equal(worthMoving(w,c,target,[{}],10,5,20),true)
  assert.equal(worthMoving(w,c,target,[{}],10,12,20),false)
  c.lastGap=.3
  assert.equal(worthMoving(w,c,target,[{},q],10,5,20),true)
})

test('Infant audit keeps a 720-hour window across years and separates other milk',()=>{
  const dir=mkdtempSync(join(tmpdir(),'routes-'))
  try{
    const c={diet:{stock:[0,0,0]}},m={id:0,x:0,z:0,born:-20*8760,tribe:0}
    const p={id:1,parents:[0],tribe:0,born:8700,x:0,z:0}
    const w={time:8700,tribes:[c],people:[m,p],region:{km:.2}}
    for(const i of [1,2]){
      const a=routeAudit(w,join(dir,''+i),i===2?join(dir,'1'):null)
      a.before()
      for(let j=0;j<360;j++){
        w.time++
        w.onIntake(p,12,'milk')
        w.onMilkOffer(p,{id:5},12,12,'fed')
        a.after()
      }
      if(i===2){
        w.time++
        a.capture(p,c)
      }
      a.finish()
    }
    const [loss]=JSON.parse(readFileSync(join(dir,'2.observations'))).losses
    assert.equal(loss.hours,720)
    assert.equal(loss.milk,719*12)
    assert.equal(loss.otherMilk,loss.milk)
  }finally{rmSync(dir,{recursive:true})}
})

test('Native decisions preserve routes and energy across checkpoint and audit attachment',async t=>{
  const {available,participants}=await import('../web/participants.mjs')
  if(!available())return t.skip('Local Prometheus worker unavailable')
  const {prepareAgents}=await import('../src/entities.js')
  const {tick}=await import('../src/world.js')
  const {hydrate}=await import('../src/resources.js')
  const {energyBalance}=await import('../src/nutrition.js')
  const backend=participants({ ...process.env, EVOSIM_ENTITIES:'native' })
  const w=watchWorld(6648,false,true,true,true,true,true)
  w.routeStudy={}
  w.reliefStudy={calls:0,reviews:0,gatherHours:0}
  const run=async(x,n,a)=>{
    for(let i=0;i<n;i++){
      a?.before()
      await prepareAgents(x,backend)
      tick(x)
      a?.after()
    }
  }
  try{
    await run(w,36)
    assert.ok(w.routeStudy.trips>0)
    assert.ok(w.people.some(p=>p.routes?.length))
    const copy=hydrate(JSON.parse(JSON.stringify(w)))
    await run(w,24)
    await run(copy,24,routeAudit(copy))
    const state=x=>x.people.map(p=>[p.id,p.x,p.z,p.action,p.outing,p.routes,p.sweep,p.lastKcal])
    assert.deepEqual(JSON.parse(JSON.stringify(state(copy))),JSON.parse(JSON.stringify(state(w))))
    assert.deepEqual(copy.routeStudy,w.routeStudy)
    assert.equal(copy.seed,w.seed)
    assert.equal(energyBalance(copy),0)
    assert.equal(energyBalance(w),0)
  }finally{await backend.close()}
})
