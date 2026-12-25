import test from 'node:test'
import assert from 'node:assert/strict'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {Timeline} from '../src/timeline.js'
import {yearHours,DAY} from '../src/species.js'
import {deliver,energyBalance,plantKcal,totalKcal,withdraw} from '../src/nutrition.js'
import {considerMove} from '../src/seasonalMoves.js'
import {estimateCache,routeSurvey} from '../src/cacheTrips.js'
import {hearthReport,routeExchange,returnStory} from '../src/community.js'
import {juvenilePatch,callDrive,driveGoal,driveStep,findHomes} from '../src/fieldCooperation.js'
import {gatherHour,planBasket} from '../src/gathering.js'
import {dist,passable,clearPath} from '../src/island.js'
import {checksum} from '../experiments/living-census.mjs'

const world=()=>rangeTrial(6648,'T')
const point=p=>({x:p.x,z:p.z})
const noop=()=>{}

test('Every Q and T pair starts with the same resources, people and pedigrees',()=>{
  for(const seed of studySeeds){
    const a=rangeTrial(seed,'Q'),b=rangeTrial(seed,'T')
    assert.ok(!a.subsistence && !a.range.logistics && b.subsistence && b.range.logistics)
    assert.ok(a.range.portions && b.range.portions && !b.magic)
    assert.equal(yearHours(b),8760)
    for(const key of ['people','groves','animals','fish','tribes','nutrition','region'])
      assert.deepEqual(b[key],a[key],seed+' '+key)
  }
})

test('Children gather only nearby, age-appropriate food and carry real portions',()=>{
  const w=world(),c=w.tribes[0],p=w.people[0]
  Object.assign(p,point(c),{hunger:65,born:w.time-6*8760,energy:80,thirst:0,hp:100,stamina:80})
  const g=Object.assign(w.groves.find(g=>g.kind===0),point(c),{amount:2})
  const root=Object.assign(w.groves.find(g=>g.kind===3),point(c),{amount:2})
  const choose=(years,sites)=>juvenilePatch(w,p,c,sites,years,10)
  assert.equal(choose(4,[g]),undefined)
  assert.equal(choose(6,[root]),undefined)
  assert.equal(choose(6,[g]),g)
  assert.equal(choose(6,[{...g,available:2,x:g.x+6}]),undefined)
  const before=totalKcal(c.diet.stock)
  assert.equal(gatherHour(w,p,g),.2)
  assert.equal(g.amount,1.8)
  assert.equal(totalKcal(c.diet.stock),before)
  assert.equal(choose(6,[g]),undefined)
  deliver(c,p)
  assert.equal(totalKcal(c.diet.stock)-before,plantKcal(0,c.diet)/5)
  assert.equal(energyBalance(w),0)
  p.born=w.time-10*8760
  assert.equal(choose(10,[root]),root)
  assert.equal(planBasket(w,p,c,root).units,.25)
  p.lastBasketDay=Math.floor(w.time/DAY)
  assert.equal(choose(10,[root]),undefined)
})

test('A drive requires a helper, actual positions and a free exit, and cannot grant a kill',()=>{
  const w=world(),[p,q]=w.people
  const site=w.groves.find(g=>[1,2,3,4,5,6].every(i=>passable(g.x+i,g.z)) && clearPath(g,{x:g.x+6,z:g.z}))
  const a={...point(site),x:site.x+3,uid:999,kind:0,pace:1,profile:{scale:1,party:2},dependent:()=>false}
  for(const h of [p,q])Object.assign(h,point(site),{born:w.time-20*8760,energy:75,hp:90,stamina:80,
    thirst:0,ill:0,action:'hunt',hunting:a.uid,skills:{spear:.8},body:{day:10}})
  callDrive(w,p,a,[p])
  assert.equal(p.drive,undefined)
  callDrive(w,p,a,[p,q])
  assert.equal(q.drive.driver,p.id)
  assert.ok(driveGoal(w,q,a,[p,q]).x>a.x)
  assert.equal(driveGoal(w,p,a,[p,q]),a)
  const before=point(a)
  w.time++
  assert.ok(driveStep(w,a))
  assert.ok(dist(a,before)>0 && dist(a,before)<=1.55+1e-8)
  assert.equal(w.subsistence.stats.driveKills,0)
  a.pressure={at:w.time-1,driver:p.id}
  a.flee=w.time+2
  assert.equal(driveStep(w,a),false)
})

test('Early reviews require declining returns and a threatened margin while food remains',()=>{
  const w=world(),c=w.tribes[0]
  c.outlook={recent:.6,perPerson:2400,gap:3}
  c.diet.stock.fill(0)
  c.diet.stock[0]=2*c.size*2400
  assert.ok(considerMove(w,c))
  c.outlook.recent=1.2
  assert.ok(!considerMove(w,c))
  c.outlook.recent=.6
  c.diet.stock[0]=0
  assert.ok(!considerMove(w,c))
})

test('A traveller must see the cache and bring the observation back',()=>{
  const w=world(),c=w.tribes[0],p=w.people[0]
  const s={owner:c.id,x:c.x+10,z:c.z,stock:withdraw(c,2400)}
  w.region.caches.push(s)
  Object.assign(p,point(s))
  routeSurvey(w,p,c)
  assert.equal(estimateCache(w,c,s),0)
  Object.assign(p,point(c))
  routeSurvey(w,p,c)
  assert.equal(estimateCache(w,c,s),2400)
  assert.equal(totalKcal(s.stock),2400)
  assert.equal(energyBalance(w),0)
})

test('A relayed surplus expires at the original date and cannot spread a third time',()=>{
  const w=world(),[c,h,donor]=w.tribes
  const p=w.people[0],q=w.people.find(a=>a.tribe===h.id)
  h.contacts={[donor.id]:{...point(donor),at:w.time}}
  h.provisionNews={[donor.id]:{donor:donor.id,at:w.time,surplus:true}}
  q.homeTrail=hearthReport(w,h)
  p.action=q.action='explore'
  routeExchange(w,p,q)
  assert.equal(p.lead.id,donor.id)
  w.time+=2*DAY
  returnStory(w,p,c)
  assert.equal(c.provisionNews[donor.id].at,w.time-2*DAY)
  assert.ok(c.provisionNews[donor.id].relayed)
  assert.notEqual(hearthReport(w,c).lead?.id,donor.id)
  w.time+=6*DAY
  assert.equal(hearthReport(w,h).lead,undefined)
})

test('Orphans need real contact, a willing household and a nursing adult in infancy',()=>{
  const w=world(),[c,h]=w.tribes
  const p=w.people[0],q=w.people.find(a=>a.tribe===h.id)
  p.born=w.time-100
  p.parents=[1,2]
  Object.assign(q,point(h),{born:w.time-24*8760,hunger:10,hp:95,lactatingUntil:0,ill:0,sex:1})
  h.diet.stock[0]=h.size*2400*2
  const check=()=>findHomes(w,[p,q],noop)
  check()
  assert.equal(p.tribe,c.id)
  w.people[1].died=w.people[2].died=1
  check()
  assert.equal(p.tribe,c.id)
  Object.assign(p,point(q))
  check()
  assert.equal(p.tribe,c.id)
  q.lactatingUntil=w.time+72
  const before=[c.size,h.size]
  check()
  assert.equal(p.tribe,h.id)
  assert.equal(p.guardian,q.id)
  assert.deepEqual(p.parents,[1,2])
  assert.deepEqual([c.size,h.size],[before[0]-1,before[1]+1])
  assert.equal(w.subsistence.stats.neighborCare,1)
  check()
  assert.equal(w.subsistence.stats.neighborCare,1)
})

test('Rewinding a T world restores the same rule set and decisions',()=>{
  const t=Timeline.fresh(world())
  assert.equal(t.origin.rules.range,'T')
  for(let i=0;i<96;i++)t.advance()
  const hash=checksum(t.current)
  t.seek(8)
  t.seek(104)
  assert.equal(checksum(t.current),hash)
  assert.equal(energyBalance(t.current),0)
})
