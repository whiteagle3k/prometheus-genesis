import test from 'node:test'
import assert from 'node:assert/strict'
import { annualIsland } from '../src/annualPersistence.js'
import { mouseDay, mouseCount, mouseKcal, pounce, shareWithPup } from '../src/woodMice.js'
import { huntTogether, balance } from '../src/wolves.js'
import { huntable } from '../src/annual.js'
import { collect } from '../src/harvest.js'
import { consume, metabolicHour, residual } from '../src/reserves.js'
import { Animal, Carcass, hydrate } from '../src/resources.js'
import { DAY } from '../src/species.js'
import { dist } from '../src/island.js'
import { Timeline } from '../src/timeline.js'
import { tick } from '../src/world.js'
import { mouseStrike, drawMouse } from '../src/mouseScene.js'

const island=()=>annualIsland(6648,'closed')
function family(w,days) {
  const [sire,dam]=w.animals.filter(a=>a.kind===7)
  const pup=new Animal(w,dam,7,[dam,sire],0)
  pup.pack=dam.pack
  pup.born=w.time-days*DAY
  w.animals.push(pup)
  const group=[dam,pup]
  for(const a of group) metabolicHour(w,a,dam,group)
  return {dam,pup,group}
}
test('A close-up follows the recorded catch or escape and ends with the paws down',()=>{
  const shot=t=>mouseStrike(t,true,1)
  assert.ok(shot(0.26).lift>0)
  assert.equal(shot(0.32).hide,1)
  const miss=mouseStrike(0.4,false,1)
  assert.equal(miss.hide,0)
  assert.ok(miss.lateral>0.5)
  assert.equal(shot(0.56).advance+shot(0.56).focus+shot(0.56).lift+shot(0.56).reach,0)
  let parts=0
  const model=()=> (...args)=>{
    assert.ok(args.slice(1).every(Number.isFinite))
    parts++
  }
  const render=pose=>drawMouse(pose,1,1,0,1,1,()=>0,model)
  render(shot(0.32))
  assert.equal(parts,0)
  render(miss)
  assert.ok(parts>0)
})

test('A finite mouse colony can die out without reappearing, and copies retain identical cohorts',()=>{
  const w=island(), m=w.frontier.mice, first=Object.values(m.patches)[0]
  assert.equal(mouseCount(m),m.initial)
  assert.equal(mouseKcal,28)
  assert.equal(annualIsland(6648,'noMice').frontier.mice,null)
  m.lost+=first.adults
  first.adults=0
  const copy=hydrate(JSON.parse(JSON.stringify(w)))
  for(let day=1;day<=730;day++){
    w.time=copy.time=day*DAY
    mouseDay(w)
    mouseDay(copy)
    assert.equal(mouseCount(m),m.initial+m.born-m.lost-m.caught)
  }
  assert.equal(first.adults+first.nests+first.weaned+first.older,0)
  assert.ok(m.born>0)
  assert.deepEqual(copy.frontier.mice,m)
})
test('A pup must be old enough and local. A pounce debits one mouse with no kg rounding',()=>{
  const w=island(), m=w.frontier.mice
  w.time=5
  const {pup}=family(w,89)
  const [key,g]=Object.entries(m.patches)[0]
  const [x,z]=key.split(':').map(n=>Number(n)*12+1)
  Object.assign(pup,{x,z})
  assert.equal(pounce(w,pup),false)
  pup.born-=90*DAY
  assert.equal(pounce(w,{...pup,x:1e6}),false)
  // Deterministic encounter and strike.
  m.seed=1972
  const before=mouseCount(m),local=g.adults,kcal=pup.kcal
  assert.equal(pounce(w,pup),true)
  assert.equal(m.pupCaught,1)
  assert.equal(pup.mouseCatch,w.time)
  assert.equal(mouseCount(m),before-1)
  assert.equal(g.adults,local-1)
  assert.equal(pup.kcal,kcal+28)
  assert.equal(w.links.wolves.eaten,28)
  assert.ok(Math.abs(residual(w))<1e-6)
})
test('A shared meal debits a fed adult and never counts as a second kill',()=>{
  const w=island()
  const {dam,pup,group}=family(w,100)
  assert.equal(shareWithPup(w,pup,group),false)
  consume(w,dam,3)
  pup.kcal-=3000
  w.links.wolves.spent+=3000
  pup.condition=pup.kcal/pup.normal
  const food=w.links.wolves.eaten, before=pup.kcal, giver=dam.kcal
  assert.equal(shareWithPup(w,pup,[{...dam,pack:-10},pup]),false)
  assert.equal(shareWithPup(w,pup,group),true)
  assert.equal(shareWithPup(w,pup,group),false)
  assert.equal(w.links.wolves.eaten,food)
  assert.equal(pup.kcal-before,w.frontier.sharedKcal)
  assert.equal(giver-dam.kcal,w.frontier.sharedKcal)
  assert.ok(Math.abs(residual(w))<1e-6)
})
test('An independent hare catch enters both the prey and the carcass ledger',()=>{
  const w=island()
  const {pup}=family(w,220)
  w.time+=(4-(w.time+pup.uid)%4)%4
  const hare=w.animals.find(a=>a.kind===2)
  Object.assign(hare,{x:pup.x,z:pup.z})
  const near=(a,list,r,valid)=>list.find(b=>dist(a,b)<r && valid(b))
  w.frontier.seed=1972
  huntTogether(w,pup,{group:[pup]},near,Carcass,[],new Map())
  assert.equal(w.frontier.hareAttempts,1)
  assert.equal(w.frontier.hareCatches,1)
  assert.equal(w.wildlife[2].lost,1)
  assert.equal(w.packs.kills[2],1)
  assert.equal(balance(w,'wolf'),0)
  assert.ok(Math.abs(residual(w))<1e-6)
})
test('Hunters leave dependent deer alone and share the preparation cost once',()=>{
  const w=island(), a=w.animals.find(a=>a.kind===0)
  a.born=w.time-149*DAY
  assert.equal(huntable(w,a),false)
  a.born-=DAY
  assert.equal(huntable(w,a),true)
  assert.equal(huntable({time:w.time},a),false)
  const c=new Carcass(w,a,70)
  w.carcasses.push(c)
  for(const p of w.people.slice(0,2)) {
    p.action='butcher'
    collect(w,p,c,()=>{})
    assert.equal(c.available,70)
  }
  assert.equal(c.dressing,0)
  assert.equal(w.frontier.dressingHours,2)
  assert.equal(w.frontier.youngHumanKg,70)
  assert.equal(balance(w,'human'),0)
})
test('The timeline can reconstruct the island rules and opening state from its seed',()=>{
  const history=Timeline.fresh(island())
  const restored=Timeline.restore(JSON.parse(JSON.stringify(history.snapshot())))
  assert.equal(restored.origin.rules.frontier,'closed')
  const replay=hydrate(JSON.parse(restored.first))
  for(let i=0;i<30;i++){
    tick(history.current)
    tick(replay)
  }
  assert.deepEqual(replay.frontier,history.current.frontier)
  assert.deepEqual(replay.links,history.current.links)
})
