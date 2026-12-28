import test from 'node:test'
import assert from 'node:assert/strict'
import {startField} from '../web/fieldDiet.mjs'
import {startProvisioning} from '../web/provisioningStudy.mjs'
import {startDaily,planWeek,openDay,distributeDay} from '../web/dailyFood.mjs'
import {crossing,openStrait} from '../web/islandContact.mjs'
import {kinship} from '../web/pedigree.mjs'
import {studySite} from '../tools/validation-islands.mjs'
import {simplify,project} from '../web/seasonal.mjs'
import {enableWeekly} from '../web/weekly.mjs'
import {restoreRiver} from '../web/seasonalRiver.mjs'
import {configurePanel} from '../web/frontier.mjs'
import {calibrate} from '../web/weeklyCalibration.mjs'
import {beginLogistics} from '../web/weeklyLogistics.mjs'
import {startScale} from '../web/weeklyScale.mjs'
import {generationAudit} from '../tools/generation-audit.mjs'
import {year} from '../web/weeklyFamilies.mjs'

const history=()=>Array.from({length:366},(_,day)=>{
  const n=Math.floor(day/3)
  return {day,work:6,people:12,camps:[[12,24000,0,n*60000,0,0,0,0,0,0,0,0]],
    inventory:{risk:[day*100,day*100,day*100],loss:[day*20,day*2,day],landed:[n*20000,0,n*40000],
      returns:day && day%3===0?[[0,11,20000,0,0],[0,17,0,0,40000]]:[]}}
})
const total=a=>a.reduce((s,n)=>s+n,0)
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b)

test('Daily budgets preserve weekly totals and true fishing dates, including blank days',()=>{
  const w={quarter:0,origin:1,weekly:{stores:[],stats:{}}}
  const bad=history()
  bad[3].inventory.returns=[]
  assert.throws(()=>startDaily(w,bad,true),/mismatch/)
  startDaily(w,history(),true)
  for(const [quarter,span] of [[0,7],[1,8],[3,6]]){
    w.quarter=quarter
    const r={i:0,span,production:13,fish:2,band:[],c:{}}
    const daily=Array(span).fill(0)
    daily[4]=2
    planWeek(w,r,{daily})
    close(total(r.schedule.days.map(d=>d.land)),13)
    assert.deepEqual(r.schedule.days.map(d=>d.harvest),daily)
    assert.ok(r.schedule.days.some(d=>!d.land && !d.harvest))
    for(let i=0;i<span;i++){
      openDay(w,r,i)
      assert.equal(r.fish,daily[i])
      assert.equal(r.span,1)
    }
  }
})

test('A delivery at the closing 08:00 cannot displace food eaten overnight',()=>{
  const r={need:1,c:{lots:[0,1,0]},fish:0,arrival:{batches:[[8,1,0,0]],scale:1}}
  distributeDay(r,[],(lots,order,amount)=>{
    const fresh=Math.min(lots[0],amount)
    lots[0]-=fresh
    lots[1]-=amount-fresh
  })
  assert.deepEqual(r.c.lots,[1,0,0])
  const h=history()
  h[3].inventory.returns[0][1]=8
  assert.throws(()=>startDaily({weekly:{stores:[]}},h,true),/Out-of-order/)
})

test('A later return cannot replenish an empty pantry a day early',()=>{
  const w={quarter:0,weekly:{stats:{noReturn:0,campDays:0}}}
  const r={schedule:{grossLand:5,days:[{land:0,harvest:0},{land:10,harvest:0}]},c:{}}
  openDay(w,r,0)
  assert.equal(r.production,0)
  assert.equal(w.weekly.stats.noReturn,1)
  openDay(w,r,1)
  assert.equal(r.production,10)
})

for(const arm of [null,'B','field'])test('Daily energy and reserve accounts survive a full year and JSON restart '+(arm??'legacy'),async()=>{
  const world=studySite(0,false,true).island(true,true)
  const w=simplify(world,true,true),h=history()
  enableWeekly(w,w.people)
  configurePanel(w)
  calibrate(w,'J',h)
  beginLogistics(w,{timed:0},true)
  startScale(w,h,'B')
  const audit=generationAudit(w,world,h,'F',1,false)
  startDaily(w,h,true)
  if(arm)startProvisioning(w,[h,h],'B',90)
  if(arm==='field'){
    world.calibration.adultHours=[24,24]
    world.calibration.adultEnergy=[2820,2330]
    for(const d of h){
      d.expense=d.day*200000
      d.crops=Array(15).fill(0)
      d.crops[3]=d.camps[0][3]
      d.standing=d.limit=Array(15).fill(4000)
    }
    startField(w,world,[h,h],'B')
  }
  await project(w,w.setup)
  audit.finish()
  const save=()=>JSON.parse(JSON.stringify(w))
  const copy=save()
  restoreRiver(copy)
  for(let i=1;i<4;i++){
    await project(w,w.setup)
    audit.finish()
    await project(copy,copy.setup)
  }
  assert.equal(audit.periods.length,1)
  assert.equal(w.time,8+year)
  assert.ok(w.weekly.stats.noReturn>0)
  assert.equal(w.weekly.weeks,52)
  if(arm==='field'){
    const {totals,field}=w.weekly.field
    assert.ok(totals.dietDays>0 && totals.proteinG>0 && totals.carbG>0 && totals.fatG>0)
    assert.ok(Math.abs(totals.oral-4*(totals.proteinG+totals.carbG)-9*totals.fatG)<.001)
    assert.ok(field.picked>0)
  }
  if(arm){
    assert.ok(w.weekly.stats.quickDraw>0)
    assert.ok(w.people.some(p=>Number.isFinite(p.quickKcal)))
  }
  assert.deepEqual(save(),JSON.parse(JSON.stringify(copy)))
})

function island(origin){
  const w={time:30*year,quarter:121,origin,setup:{geo:'ridge'},weekly:{daily:{}},
    camps:[{x:1,z:2,lots:[1,5,4],cost:0}],people:[],lineage:[]}
  for(let id=0;id<3;id++){
    const born=id===2?10*year:-14*year
    const parents=id===2?[0,1]:[]
    w.lineage.push([id,born,parents,0])
    w.people.push({id,born,parents,tribe:0,sex:origin===1?1:0,energy:100,
      unpairedSince:id===2?0:w.time,agent:{id:'p'+id,experience:12},
      loadVariants:{single:[0,3,3*id+2],double:[]}})
  }
  return w
}
function pair(){
  const a=island(1),b=island(2)
  openStrait(a,2)
  openStrait(b,1)
  return [a,b]
}

test('A summer crossing moves a single person with ancestry, load and experience intact',()=>{
  const worlds=pair()
  assert.ok(crossing(...worlds,1))
  assert.throws(()=>crossing(...worlds,1),/repeated/)
  const [a,b]=worlds.sort((x,y)=>x.people.length-y.people.length)
  assert.equal(a.people.length,2)
  assert.equal(b.people.length,4)
  const p=b.people[3]
  assert.equal(p.agent.id,'p'+p.id)
  assert.equal(p.agent.experience,12)
  assert.deepEqual(p.parents,[3,4])
  assert.deepEqual(p.loadVariants.single,[9,12,17])
  assert.equal(kinship(b,p.id,3),.25)
  assert.equal(kinship(b,p.id,2),0)
  close(total(a.camps[0].lots),8)
  close((a.camps[0].store+a.camps[0].dried)*92,8)
  assert.equal(a.weekly.strait.outgoing,b.weekly.strait.incoming)
  assert.equal(b.weekly.strait.ids[p.id],2)
})

test('No crossings without an opportunity, a viable source or a synchronized partner',()=>{
  for(const mutate of [w=>w.people[2].delivery=w.time+1,w=>w.camps[0].lots=[0,1,1],
    w=>w.people[2].partner=1,w=>w.people[0].born=w.time]){
    const worlds=pair()
    for(const w of worlds)mutate(w)
    if(worlds[0].people[0].born===worlds[0].time)for(const w of worlds)w.people[0].carer=2
    assert.equal(crossing(...worlds,1),false)
    for(const w of worlds)assert.equal(w.people.length,3)
  }
  const [a,b]=pair()
  assert.equal(crossing(a,b,0),false)
  b.time++
  assert.throws(()=>crossing(a,b),/Unpaired/)
})

test('A descendant returning after a restart retains the original grandparent and variant',()=>{
  const worlds=pair()
  assert.ok(crossing(...worlds,1))
  const [a,b]=JSON.parse(JSON.stringify(worlds)).sort((x,y)=>x.people.length-y.people.length)
  const migrant=b.people.at(-1),local=b.people[2]
  const id=b.lineage.length
  const born=b.time,parents=[migrant.id,local.id]
  b.lineage.push([id,born,parents,0])
  b.people.push({id,born,parents,tribe:0,sex:local.sex,energy:100,
    unpairedSince:born+18*year,loadVariants:{single:[migrant.loadVariants.single[0]],double:[]}})
  for(const w of [a,b]){
    w.time+=20*year
    w.quarter+=80
  }
  // Wait for the correct direction. No other resident is eligible.
  local.partner=migrant.id
  migrant.partner=local.id
  for(const p of a.people)p.unpairedSince=a.time
  const host={id:a.lineage.length,born,parents:[],tribe:0,sex:migrant.sex,energy:100,unpairedSince:a.time}
  a.lineage.push([host.id,born,[],0])
  a.people.push(host)
  for(let i=0;i<10;i++){
    if(crossing(a,b,1))break
    for(const w of [a,b]){w.quarter+=4;w.time+=year}
    for(const p of a.people)p.unpairedSince=a.time
  }
  const child=a.people.at(-1)
  assert.ok(child.crossed)
  assert.equal(child.parents[0],2)
  assert.deepEqual(child.loadVariants.single,[0])
  assert.equal(kinship(a,child.id,0),.125)
})

test('Travel carries meal debt without changing an earlier sire snapshot',()=>{
  const worlds=pair()
  const snapshots=new Map()
  for(const w of worlds){
    w.weekly.clock={opening:2,departed:1}
    w.people[2].mealDue=0.4
    snapshots.set(w,w.people[2].loadVariants)
  }
  assert.ok(crossing(...worlds,1))
  const [source,target]=worlds.sort((a,b)=>a.people.length-b.people.length)
  assert.equal(source.weekly.clock.departed,1.4)
  assert.equal(target.weekly.clock.opening,2.4)
  assert.deepEqual(snapshots.get(source).single,[0,3,8])
  assert.deepEqual(target.people.at(-1).loadVariants.single,[9,12,17])
})
