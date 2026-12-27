import test from 'node:test'
import assert from 'node:assert/strict'
import {watchWorld} from '../src/annualPersistence.js'
import {connectCamps,teachRoutes,followAid} from '../src/campNetwork.js'
import {Timeline} from '../src/timeline.js'
import {distribute,seasonalCouncil} from '../web/seasonalCamps.mjs'
import {simplify,project} from '../web/seasonal.mjs'
import {restoreRiver} from '../web/seasonalRiver.mjs'
import {walkKm} from '../src/riverAccess.js'
import {tick} from '../src/world.js'
import {energyBalance} from '../src/nutrition.js'

const founder=()=>watchWorld(6648,false,true,true,true,true,true)

test('Known routes start with addresses only. The historical control and restart retain their own rules',()=>{
  const a=watchWorld(6648), b=founder()
  assert.equal(a.campNetwork,undefined)
  assert.deepEqual(a.people,b.people)
  assert.deepEqual(a.fish,b.fish)
  for(const c of b.tribes){
    assert.ok(Object.keys(c.contacts).length<=2)
    for(const r of Object.values(c.contacts)){
      assert.deepEqual(Object.keys(r).sort(),['at','x','z'])
      assert.ok(walkKm(b,c,r)<=20)
    }
  }
  for(const w of [a,b]){
    const t=Timeline.fresh(w)
    const v=Timeline.restore(JSON.parse(JSON.stringify(t.snapshot()))).restart(w.origin)
    assert.equal(!!v.current.campNetwork,!!w.campNetwork)
    assert.ok(t.first===v.first)
  }
})

test('A seasonal observation needs a living teacher and retains its date after transfer',()=>{
  const w=founder(),c=w.tribes[0]
  const teacher={...c,id:777,born:-40*8760,banks:{22:{at:5,density:.3}}}
  const pupil={...c,id:778,born:-10*8760}
  const teach=()=>teachRoutes(w,c,[teacher,pupil])
  teacher.died=4
  teach()
  assert.equal(pupil.banks,undefined)
  delete teacher.died
  w.time=8760+30
  teach()
  assert.deepEqual(pupil.banks[22],{at:5,density:.3,taught:true})
  teach()
  assert.equal(w.campNetwork.lessons,1)
  w.time+=8760
  delete pupil.banks
  teach()
  assert.equal(pupil.banks,undefined)
})

test('Overlapping donor windows count independently and close only once',()=>{
  const w=founder(), c=w.tribes[0]
  c.aidWindows=[w.time,w.time+168]
  c.diet.stock[0]=100000
  followAid(w)
  assert.equal(w.campNetwork.followed,1)
  assert.equal(w.campNetwork.donorRisk,0)
  c.diet.stock.fill(0)
  followAid(w)
  followAid(w)
  assert.equal(w.campNetwork.followed,2)
  assert.equal(w.campNetwork.donorRisk,1)
})

test('Seasonal aid pays for a trip, respects closed routes and cannot duplicate calories',()=>{
  const w=simplify(founder())
  const i=0, j=+Object.keys(w.camps[i].routes)[0]
  const row=(id,land)=>({i:id,c:w.camps[id],land,need:10,fish:0,band:w.people.filter(p=>p.tribe===id),days:92})
  const rows=[row(i,6),row(j,14)]
  for(const t of rows)t.c.store=t.c.dried=0
  const route=w.camps[i].routes[j]
  route.x++
  distribute(w,rows)
  assert.equal(w.social.stats.sent,0)
  route.x--
  w.social.seed=1
  distribute(w,rows)
  const {sent,received,travel}=w.social.stats
  assert.ok(sent>0 && sent<=6*5.64 && travel>0)
  assert.ok(Math.abs(sent-received)<1e-8)
  assert.ok(Math.abs((20-rows[0].land-rows[1].land)*92-travel)<1e-8)
  assert.ok(rows[1].balance*92>=20)
})

test('A small group can merge into an occupied hearth without replacing its members or pedigree',()=>{
  const w=simplify(founder()), c=w.camps[0], j=+Object.keys(c.routes)[0]
  w.quarter=1
  w.people=w.people.filter(p=>p.tribe===j || (p.tribe===0 && p.born<-18*8760)).filter((p,i)=>p.tribe===j || i<3)
  const from=w.people.filter(p=>p.tribe===0)
  assert.ok(from.length)
  w.camps[j].potential=20
  c.store=10
  const before=JSON.stringify(w.lineage)
  seasonalCouncil(w)
  assert.ok(from.every(p=>p.tribe===j))
  assert.equal(w.social.stats.mergers,1)
  assert.ok(w.social.stats.abandoned>0)
  assert.equal(JSON.stringify(w.lineage),before)
})

test('The hourly energy ledger and seasonal network survive independent reloads',async()=>{
  const w=founder()
  connectCamps(w)
  for(let i=0;i<24*8;i++)tick(w)
  assert.equal(energyBalance(w),0)
  const v=simplify(w)
  const encode=x=>JSON.stringify(x)
  for(let k=0;k<4;k++)await project(v,v.setup)
  const restored=JSON.parse(encode(v))
  restoreRiver(restored)
  for(let k=0;k<6;k++){
    await project(v,v.setup)
    await project(restored,restored.setup)
  }
  assert.ok(encode(v)===encode(restored))
})
