import test from 'node:test'
import assert from 'node:assert/strict'
import { watchWorld } from '../src/annualPersistence.js'
import { Timeline } from '../src/timeline.js'
import { tick } from '../src/world.js'
import { forecast } from '../src/observation.js'
import { spearAccuracy } from '../src/riverFood.js'
import { fishingFrame } from '../src/spearfishing.js'
import { accuracyAt, clearThrow, projectile } from '../src/handSpear.js'
import { fieldStep, advanceSites, pullLimit, weight, spoilFieldLoads } from '../src/fieldCamp.js'
import { takeMeat } from '../src/wolves.js'
import { sceneMetre } from '../src/sceneScale.js'
import { dist } from '../src/island.js'

test('Visible strikes count only elapsed outcomes and match the actual finite catch',()=>{
  const w=watchWorld(78),p=w.people[56]
  const before=JSON.stringify(w)
  const bout=forecast(w).fishing.get(p.id)
  assert.equal(JSON.stringify(w),before)
  assert.equal(fishingFrame(bout,0).attempts,0)
  assert.equal(fishingFrame(bout,4).attempts,1)
  assert.equal(fishingFrame(bout,14).caught,0)
  assert.equal(fishingFrame(bout,15).caught,1)
  tick(w)
  assert.deepEqual(bout.passes,p.lastFishing.passes)
  assert.equal(p.lastFishing.passes.length,22)
  assert.equal(p.lastFishing.caught,10)
  assert.equal(fishingFrame(bout,3600).caught,p.lastFishing.caught)
  const fisher={skills:{spear:.75},practice:{fish:24},genes:{dexterity:.5,aim:.525}}
  assert.ok(Math.abs(spearAccuracy({},fisher)-.52)<1e-6)
  assert.ok(spearAccuracy({weather:1},fisher)<spearAccuracy({},fisher))
})

test('Range, a bystander and time of flight constrain a hand throw',()=>{
  const w=watchWorld(106,true),m=sceneMetre(w)
  const p={...w.tribes[0],y:0},q={...p,x:p.x+9*m,y:m}
  assert.ok(accuracyAt(5)>accuracyAt(10))
  assert.equal(accuracyAt(21),0)
  assert.ok(clearThrow(p,q,[p],m))
  assert.ok(!clearThrow(p,q,[p,{x:p.x+4*m,z:p.z}],m))
  const shot={speed:16,hit:true},end=(9-1.74)/16
  assert.ok(!projectile(shot,-.1,p,q,m))
  assert.ok(projectile(shot,end/2,p,q,m).y>1.5*m)
  assert.ok(dist(projectile(shot,end-1e-8,p,q,m),q)<1e-5*m)
  assert.ok(!projectile(shot,end+.1,p,q,m))
})

test('An unsuccessful volley sends live prey out of spear range on the same tick',()=>{
  // Replay the documented miss with its original river economy.
  const w=watchWorld(60,true,true,false)
  while(w.time<12)tick(w)
  const animal=w.animals.find(a=>a.aimedAt===w.time && a.woolly)
  const at={x:animal.x,z:animal.z}
  const shot=forecast(w).impacts.get(animal)
  assert.equal(shot.kill,false)
  tick(w)
  assert.ok(!animal.dead && animal.flee>w.time)
  assert.ok(dist(at,animal)>20*sceneMetre(w))
  assert.equal(w.fieldSites.length,0)
})

function hunt(){
  const history=Timeline.fresh(watchWorld(106,true,false))
  while(history.current.time<32)history.advance()
  return history
}
test('Cold island 106 produces an unforced joint hunt, a runner and perishable deliveries',()=>{
  const history=hunt(),w=history.current
  const tracks=forecast(w)
  const target=w.animals.find(a=>a.aimedAt===32 && a.kind===9)
  assert.ok(target.woolly)
  assert.equal(tracks.throws.size,5)
  assert.ok(tracks.impacts.get(target).kill)
  assert.equal(w.fieldSites.length,0)
  history.advance()
  const s=w.fieldSites[0], c=w.tribes[s.tribe]
  const carcass=w.carcasses.find(a=>a.uid===s.uid)
  assert.ok(carcass.fieldSite)
  assert.equal(w.people.filter(p=>p.fieldTrip?.role==='runner').length,1)
  assert.equal(s.reported,undefined)
  assert.equal(c.fieldReturns,undefined)
  while(w.time<110)history.advance()
  assert.ok(s.reported>s.at && s.established)
  assert.ok(c.fieldReturns.kg>0 && c.fieldReturns.cured>0)
  assert.ok(c.fieldReturns.ivory>0 && c.fieldReturns.hide>0)
  assert.ok(c.fieldReturns.kg<=s.cut && s.cut<=carcass.capacity)
  assert.ok(c.fieldReturns.fat<c.fieldReturns.kg)
  assert.equal(c.travois,undefined)
  const returns=structuredClone(c.fieldReturns)
  const replay=history.restart(106)
  while(replay.current.time<110)replay.advance()
  assert.deepEqual(replay.current.tribes[s.tribe].fieldReturns,returns)
})

test('Six pullers move one load. Too little traction stalls it. Arrival credits the load once',()=>{
  const w=hunt().current
  tick(w)
  const s=w.fieldSites[0],c=w.tribes[s.tribe],noop=()=>{}
  const car=w.carcasses.find(a=>a.uid===s.uid)
  // Controlled transport trial, with prior woodworking and a prepared load.
  s.stock.fresh=takeMeat(w,car,230,'human')
  s.stock.hide=4
  s.hide-=4
  s.wood=6
  s.established=true
  s.reported=w.time
  const team=w.people.filter(p=>p.tribe===s.tribe).slice(0,6)
  for(const p of team){
    Object.assign(p,{x:s.x,z:s.z,hp:100,energy:100,stamina:100,thirst:0,hunger:0,
      load:0,ill:0,wound:0,errand:null,trek:null,expedition:null,lactatingUntil:0,due:null,
      restUntil:0,born:-30*365*24,body:{...p.body,mass:82,power:1,pace:3},tools:{},
      fieldTrip:{role:'worker',uid:s.uid,ready:w.time}})
  }
  team[0].tools.forage={steps:['split']}
  team[1].tools.fish={steps:['weave']}
  assert.equal(pullLimit(w,s,c,[team[0]]),0)
  advanceSites(w,team,noop)
  assert.ok(s.sled)
  assert.equal(s.sled.crew.length,6)
  const cargo=weight(s.sled.cargo)
  assert.equal(cargo,204)
  assert.equal(cargo+weight(s.stock)+(s.rack?.kg??0)+2,234)
  const start={...s.sled}
  function step(active){
    w.time++
    for(const p of active)assert.ok(fieldStep(w,p,c,team,noop))
    advanceSites(w,team,noop)
  }
  team[0].wound=w.time+2
  assert.equal(fieldStep(w,team[0],c,team,noop),false)
  step(team.slice(1,3))
  assert.equal(dist(s.sled,start),0)
  assert.equal(c.fieldReturns,undefined)
  step(team)
  assert.ok(dist(s.sled,start)>0)
  for(const p of team)assert.ok(dist(p,s.sled)<4*sceneMetre(w))
  for(let i=0;i<8 && s.sled;i++)step(team)
  assert.ok(!s.sled)
  assert.equal(c.fieldReturns.teamKg,cargo)
  assert.equal(c.fieldReturns.trips,1)
  assert.equal(c.fieldReturns.kg,cargo)
  assert.ok(team.every(p=>!p.fieldTrip))
  w.time=s.expires
  const leftover=s.stock.fresh
  spoilFieldLoads(w,team)
  spoilFieldLoads(w,team)
  assert.equal(s.spoiled,leftover)
  assert.equal(s.stock.fresh,0)
  assert.equal(c.fieldReturns.kg,cargo)
})
