import test from 'node:test'
import assert from 'node:assert/strict'
import { annualIsland } from '../src/annualPersistence.js'
import { livingState, decisionsFor } from '../src/living.js'
import { decisionContext, updatePolicy, localSurplus, obligation, deliveredGift, routeExchange, returnStory } from '../src/community.js'
import { attackMemory, hearReport, bringReport } from '../src/exchange.js'
import { DAY, yearHours } from '../src/species.js'
import { tick } from '../src/world.js'
import { dist } from '../src/island.js'
import { planBatches, guidedTick } from '../web/decisions.mjs'
import { scoutChoice } from '../src/scouting.js'
import { observer } from '../experiments/community-observer.mjs'
import { Timeline } from '../src/timeline.js'
import { checksum } from '../experiments/living-census.mjs'
import { recordText } from '../src/recordText.js'
import { setLanguage } from '../src/i18n.js'

function world(){
  const w=annualIsland(731,'resilient',{nightRest:true,deepRest:true,riverCare:true,
    openCulture:true,adaptiveCulture:true,community:true})
  w.living=livingState(731)
  return w
}
test('Only a local cache enters a surplus report and the report must reach home',()=>{
  const w=world(),p=w.people[0],home=w.tribes[p.tribe],host=w.tribes[1]
  host.size=8
  host.food=0
  host.diet.stock.fill(0)
  const a={owner:host.id,x:host.x+1,z:host.z,stock:[35000,0,0]}
  w.region.caches=[a]
  assert.equal(localSurplus(w,host),false)
  a.x=host.x
  p.x=host.x;p.z=host.z
  hearReport(w,p,host)
  assert.equal(p.provisionNews.surplus,true)
  a.stock[0]=0
  bringReport(w,p,home)
  assert.equal(home.provisionNews?.[1],undefined)
  p.x=home.x;p.z=home.z
  bringReport(w,p,home)
  assert.equal(home.provisionNews[1].surplus,true)
  assert.equal(localSurplus(w,host),false)
})
test('Delivered gifts offset obligations, age out and lose protection on attack',()=>{
  const w=world()
  deliveredGift(w,0,1,9600)
  w.time+=yearHours(w)
  assert.equal(obligation(w,0,1),4800)
  deliveredGift(w,1,0,2400)
  assert.equal(obligation(w,0,1),2400)
  assert.equal(w.community.stats.returnedAid,2400)
  attackMemory(w,1,0)
  assert.equal(obligation(w,0,1),0)
})
test('Hearth directions must be brought home and retain the original date',()=>{
  const w=world(),p=w.people[0],q=w.people.find(x=>x.tribe!==p.tribe)
  const a=w.tribes[p.tribe],b=w.tribes[q.tribe]
  q.action=p.action='explore'
  returnStory(w,q,b)
  const at=w.time
  w.time+=2*DAY
  routeExchange(w,p,q)
  assert.equal(a.contacts,undefined)
  returnStory(w,p,a)
  assert.equal(a.contacts[b.id].at,at)
  b.x++
  assert.notEqual(a.contacts[b.id].x,b.x)
})
test('Delayed learning samples each result once, ages evidence and favours the better history',()=>{
  const w=world(),p=w.people[0],c=w.tribes[p.tribe]
  const decide=()=>decisionContext(w,p,'person','wood','fish',c)
  const set=n=>{p.hp=n;p.hunger=100-n;p.energy=n}
  const at=w.time
  for(let i=0;i<8;i++){
    set(60)
    const good=i%2
    decide().accept({pick:good?'fish':'wood',source:good?'teacher':'local'})
    set(good?100:10)
    w.time+=7*DAY
    updatePolicy(w,p)
    updatePolicy(w,p)
  }
  assert.equal(w.community.stats.weekReviews,8)
  assert.equal(w.community.stats.monthReviews,4)
  assert.ok(w.time-at<92*DAY)
  assert.equal(decide().prefer,'fish')
  w.time+=4*yearHours(w)
  assert.equal(decide().prefer,null)
})
test('Demographic observations cover distinct constraints without modifying a replay',()=>{
  const w=world(),before=checksum(w),o=observer(w)
  o.weekly()
  const t=o.report()
  assert.equal(t.residentWeeks,72)
  assert.equal(t.women,t.waiting+t.strained+t.noMatch+t.awayOnly+t.noBond+t.far+t.near)
  assert.equal(checksum(w),before)
})
const prepare=()=>{
  const w=world()
  while(w.time<19)tick(w)
  return w
}
test('Real scout sightings allow three tactics without leaking identifiers, and replay offline',async()=>{
  for(const pick of ['track','retreat','strike']){
    const w=prepare(),before=checksum(w)
    const rows=planBatches(w).flat()
    assert.equal(checksum(w),before)
    const item=rows.find(r=>r.id==='s16')
    assert.equal(item.facts.prey,'Wild boar')
    assert.deepEqual(item.options,['strike','track','retreat'])
    const teacher={remaining:true,ask:async input=>input.map(r=>{
      assert.deepEqual(Object.keys(r).sort(),['facts','options','role'])
      assert.ok(!('id'in r.facts||'x'in r.facts||'z'in r.facts))
      return {pick:r.role==='scout'?pick:r.options[0],confidence:r.role==='scout'?.92:.3}
    })}
    await guidedTick(w,teacher)
    const p=w.people[16]
    assert.equal(p.lastEncounter.source,'teacher')
    assert.equal(p.lastEncounter.pick,pick)
    assert.equal(p.action,({track:'explore',retreat:'withdraw',strike:'hunt'})[pick])
    if(pick!=='strike')assert.equal(p.hunting,null)
    if(pick==='track'){
      const point={x:p.tactic.x,z:p.tactic.z}
      const prey=w.animals.find(a=>a.uid===p.tactic.uid)
      assert.ok(dist(p,prey)>=3)
      prey.x+=100
      scoutChoice(w,p,w.tribes[p.tribe],w.people,null,10,()=>{})
      if(p.tactic)assert.deepEqual([p.tactic.x,p.tactic.z],[point.x,point.z])
      continue
    }
    const replay=prepare()
    decisionsFor(replay,{history:w.living.record})
    tick(replay)
    assert.equal(checksum(replay),checksum(w))
    assert.ok(Timeline.fresh(w).origin.rules.community)
  }
})
test('A stale target or low confidence cannot force an attack',()=>{
  const w=prepare(),base=prepare()
  const rows=planBatches(w).flat()
  const answers=Object.fromEntries(rows.filter(r=>r.role==='scout').map((r,i)=>
    [r.id,{signature:i?r.signature:'another boar',pick:'strike',confidence:i?.4:1}]))
  decisionsFor(w,{answers})
  tick(w);tick(base)
  assert.equal(checksum(w),checksum(base))
})
test('Scout encounters localize in history and on the actor card',()=>{
  for(const language of ['ru','zh','ko']){
    setLanguage(language,false)
    for(const verb of ['Tracking','Avoiding','Closing on']){
      assert.doesNotMatch(recordText('Mei · '+verb+' Wild boar','hunt'),/Wild boar|undefined/)
      assert.doesNotMatch(recordText(verb+' Wild boar'),/Wild boar|undefined/)
    }
  }
  setLanguage('en',false)
})

test('First-day recordings replay genuine choices and withhold only one answer per contrast',async()=>{
  const {scoutReplay}=await import('../src/scoutReplay.js')
  for(const seed of [3701,5869])for(const alt of [false,true]){
    const {timeline,id,at}=scoutReplay(seed,alt)
    const end=checksum(timeline.latest)
    timeline.seek(at)
    while(!timeline.rebuild(1000)){}
    const p=timeline.current.people[id]
    assert.equal(p.lastEncounter.source,alt?'local':'teacher')
    assert.equal(p.lastEncounter.pick,seed===3701?(alt?'track':'retreat'):'strike')
    assert.equal(p.lastEncounter.at,at)
    if(seed===5869){
      timeline.seek(16)
      while(!timeline.rebuild(1000)){}
      assert.equal(timeline.current.people[id].hp,73)
    }
    while(timeline.reviewing)timeline.advance()
    assert.equal(checksum(timeline.current),end)
  }
})
