import test from 'node:test'
import assert from 'node:assert/strict'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {checksum} from '../experiments/living-census.mjs'
import {rangeMove,rememberKill} from '../src/territory.js'
import {tick} from '../src/world.js'
import {dist,clearPath} from '../src/island.js'
import {huntable} from '../src/annual.js'
import {nursingBudget,mobilise} from '../src/winterAccess.js'
import {nurse} from '../src/households.js'
import {bankWork,fishingMethod} from '../src/leanSeason.js'
import {spend} from '../src/nutrition.js'
import {noteKill,recallGround,arrangeCare,brushTrip,shelter} from '../src/recovery.js'
import {terrain} from '../src/herds.js'

test('AC changes no founder, starting resource or weather stream on any island',()=>{
  for(const seed of studySeeds){
    const a=rangeTrial(seed,'AB'),b=rangeTrial(seed,'AC'),d=rangeTrial(seed,'AD')
    assert.equal(d.resilience.searchMemory,true)
    delete d.resilience.searchMemory
    d.range.mode='AC'
    assert.equal(checksum(b),checksum(d))
    assert.equal(a.region.area,72/.0444)
    delete b.recovery
    delete b.milkStress
    b.range.mode='AB'
    assert.equal(checksum(b),checksum(a))
  }
})

test('Milk reserve availability tapers and cannot be spent twice in an hour',()=>{
  const w=rangeTrial(731,'AC')
  const mother={reserve:30000,fatLimit:30000},child={born:w.time}
  const amount=()=>nursingBudget(w,mother,child)
  assert.equal(amount(),37.5)
  mother.deficitHours=42
  assert.equal(amount(),31.5)
  const before=w.provisioning.used
  mobilise(w,mother,30)
  assert.ok(amount()<=1.5)
  assert.equal(mother.reserve,29970)
  assert.equal(w.provisioning.used,before+30)
  w.time++
  mother.deficitHours=24*20
  assert.ok(amount()<=170/24)
  mother.reserve=0
  assert.equal(amount(),0)
  mother.reserve=800
  child.born=w.time-4380
  assert.equal(amount(),0)
})

test('A nearby backup is assigned before a loss. No remote or duplicate milk',()=>{
  const w=rangeTrial(731,'AC')
  const [child,mother,donor]=w.people
  for(const p of [child,mother,donor])Object.assign(p,{tribe:0,x:w.tribes[0].x,z:w.tribes[0].z})
  Object.assign(child,{parents:[mother.id],born:w.time-100,hunger:35})
  Object.assign(donor,{sex:1,lactatingUntil:w.time+100,youngest:null,hunger:20,ill:false})
  const alive=[child,mother,donor]
  const before=w.households.stats.milk
  donor.x+=4
  arrangeCare(w,child,alive)
  assert.equal(child.backup,undefined)
  donor.x=child.x
  arrangeCare(w,child,alive)
  assert.equal(child.backup,donor.id)
  assert.equal(w.households.stats.milk,before)
  mother.died=w.time-1
  arrangeCare(w,child,alive)
  assert.equal(child.guardian,donor.id)
  assert.deepEqual(child.parents,[mother.id])
  donor.milkAt=w.time
  donor.milkUsed=20
  nurse(w,child,alive)
  assert.equal(w.recovery.backupMilk,10)
  assert.equal(donor.milkUsed,30)
  assert.equal(w.recovery.matches,1)
})

test('Seasonal wolf routes are local memories. Stale, out-of-season and recent sites are excluded',()=>{
  const w=rangeTrial(731,'AC')
  const wolf=w.animals.find(a=>a.kind===7),r=w.ranges.packs[wolf.pack]
  const other=w.groves.find(g=>dist(g,wolf)>14 && dist(g,wolf)<47 && clearPath(wolf,g))
  assert.ok(other)
  const source=wolf.x
  noteKill(w,wolf)
  wolf.x=other.x;wolf.z=other.z
  const recall=()=>recallGround(w,wolf,r,50,true,()=>0,0)
  assert.equal(recall(),undefined)
  w.time+=36
  assert.equal(recall().x,source)
  w.time+=100*24
  assert.equal(recall(),undefined)
  w.time+=265*24
  assert.ok(recall().annual)
  w.time+=8760
  assert.equal(recall(),undefined)
})

test('Daytime cover needs food and low disturbance. The deer rest trial permits boar hunting',()=>{
  const w=rangeTrial(731,'AC')
  const deer=w.animals.find(a=>a.kind===0 && huntable(w,a))
  const boar=w.animals.find(a=>a.kind===1 && huntable(w,a))
  const g=w.groves.find(g=>terrain(w,g)===0)
  deer.x=g.x;deer.z=g.z
  g.browse=0
  shelter(w,deer,[g],()=>false)
  assert.equal(deer.shelter,undefined)
  g.browse=1
  shelter(w,deer,[g],()=>true)
  assert.equal(deer.shelter,undefined)
  shelter(w,deer,[g],()=>false)
  assert.equal(deer.shelter.until,w.time+6)
  assert.equal(g.browse,1)
  w.deerRest=true
  assert.ok(!huntable(w,deer) && huntable(w,boar))
})

test('Camp wood is finite, travels with its carrier and pays for a shared trap and repairs',()=>{
  const w=rangeTrial(731,'AC')
  const c=w.tribes[0],r=w.fish[0],[a,b]=w.people
  w.weather=null
  w.wood=[]
  r.replenish(r.capacity)
  c.wood=3
  for(const p of [a,b])Object.assign(p,{x:c.x,z:c.z,action:'fish',load:0,tribe:c.id,practice:{fish:12}})
  brushTrip(w,a,c,r)
  assert.equal(a.brush,undefined)
  c.wood=5
  brushTrip(w,a,c,r)
  brushTrip(w,a,c,r)
  assert.equal(c.wood,4)
  spend(w,c,a,10,1,a)
  assert.ok(w.recovery.brushCost>0)
  const stock=r.available
  for(const p of [a,b])Object.assign(p,{x:r.x,z:r.z})
  assert.equal(fishingMethod(w,a,r),'build')
  assert.equal(r.available,stock)
  assert.equal(r.barrier.builder,a.id)
  assert.equal(w.recovery.brushUsed,1)
  b.born=a.born+16*8760
  assert.equal(fishingMethod(w,b,r),'trap')
  assert.equal(w.recovery.youngerChecks,1)
  w.time=r.barrier.until-1
  const old=r.barrier.until
  fishingMethod(w,b,r)
  assert.equal(r.barrier.until,old)
  assert.equal(w.recovery.noBrush,1)
  Object.assign(b,{x:c.x,z:c.z})
  brushTrip(w,b,c,r)
  Object.assign(b,{x:r.x,z:r.z})
  assert.equal(fishingMethod(w,b,r),'build')
  assert.equal(w.recovery.repairs,1)
  assert.equal(c.wood,3)
  assert.equal(r.available,stock)
  assert.ok(r.barrier.until>old)
  assert.equal(w.recovery.brushUsed,2)
  b.practice.fish=1
  bankWork(w,a,r)
  bankWork(w,b,r)
  assert.equal(w.recovery.olderLessons,1)
})

test('Save and restore preserve caregiver, food and route records with no pending transfers',()=>{
  const w=rangeTrial(6648,'AD')
  for(let i=0;i<36;i++)tick(w)
  const restored=JSON.parse(JSON.stringify(w))
  for(let i=0;i<12;i++){tick(w);tick(restored)}
  assert.deepEqual(JSON.parse(JSON.stringify(restored)),JSON.parse(JSON.stringify(w)))
  assert.deepEqual(w.reunion.waiting,[])
})

test('AD patrols actually select a remembered site a year after the kill',()=>{
  const w=rangeTrial(731,'AD')
  const a=w.animals.find(b=>b.kind===7)
  const r=w.ranges.packs[a.pack]
  const next=w.groves.find(g=>dist(g,a)>14 && dist(g,a)<30 && clearPath(a,g))
  w.animals=[a]
  const site={x:a.x,z:a.z}
  rememberKill(w,a)
  a.x=next.x;a.z=next.z
  w.time+=8760
  r.trail=[]
  rangeMove(w,a,true)
  assert.equal(w.recovery.seasonRoutes,1)
  assert.deepEqual(a.dest,site)
})
