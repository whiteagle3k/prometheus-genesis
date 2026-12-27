import test from 'node:test'
import assert from 'node:assert/strict'
import {foodClasses,fitStores,startStores,ageStores,closeStores,carryLots} from '../web/weeklyStores.mjs'
import {conceptionRate,fertile,year} from '../web/weeklyFamilies.mjs'
import {studySite,validationSeeds} from '../tools/validation-islands.mjs'
import {studySeeds} from '../src/annualPersistence.js'
import {simplify,project} from '../web/seasonal.mjs'
import {enableWeekly} from '../web/weekly.mjs'
import {restoreRiver} from '../web/seasonalRiver.mjs'
import {configurePanel} from '../web/frontier.mjs'
import {calibrate} from '../web/weeklyCalibration.mjs'
import {beginLogistics} from '../web/weeklyLogistics.mjs'
import {startScale} from '../web/weeklyScale.mjs'
import {generationAudit} from '../tools/generation-audit.mjs'

const history=()=>Array.from({length:366},(_,day)=>({
  day,work:6,people:12,camps:[[12,(day>184 && day<=275?60:12)*2400,0,24000*day,0,0,0,0,0,0,0,0]],
  inventory:{risk:[day*100,day*100,0],loss:[day*20,day*2,0],landed:[day*30,day*10,day*60]}
}))
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b)

test('Independent layouts have unique starts and cannot enter the mainland set',()=>{
  assert.equal(new Set([...validationSeeds,...studySeeds]).size,24)
  for(const [index,seed] of validationSeeds.entries()){
    const site=studySite(index,false,true)
    assert.equal(site.seed,seed)
    assert.equal(site.layout,index%2?'ridge':'inlets')
    assert.throws(()=>studySite(index,true,true))
    assert.equal(studySite(index,false,false).seed,studySeeds[index])
  }
})

test('Only owned, co-located food is imported. Subsets and acorns count once',()=>{
  assert.deepEqual(foodClasses([13,5,7,2,4,1,1,2,3,4]),[12,6,7])
  assert.throws(()=>foodClasses([2,0,0,3]))
  const w={weekly:{scale:{storage:true}},camps:[{store:3/92}]}
  const cache={owner:0,x:1,z:0,stock:[0,0,2400,0,0,0,0,0,2400]}
  const world={tribes:[{id:0,x:1,z:0,diet:{stock:[4800,0,0,2400]}}],
    region:{caches:[cache,{...cache,x:2},{...cache,owner:1}]}}
  startStores(w,world,history())
  assert.deepEqual(w.camps[0].lots,[1,1,1])
  assert.throws(()=>startStores(w,world,history()))
  assert.throws(()=>fitStores(history().slice(1)))
  const h=history()
  h[92].inventory.loss[0]=1e9
  assert.throws(()=>fitStores(h))
})

test('Mix, decay, processing, outgoing aid and relocation conserve rations',()=>{
  const w={quarter:3,weekly:{stores:fitStores(history()),calibration:{carryDays:2}}}
  const c={lots:[6,2,2],stock:8,preserved:2}
  const r={c,adults:[{}],band:[{},{}],production:0,fish:2,need:1,span:1}
  const loss=ageStores(w,r)
  close(r.inventory.drying,.2)
  close(r.inventory.lost[0],1)
  close(r.inventory.lost[1],3.8*.02)
  assert.equal(r.inventory.ceiling,10)
  const excess=closeStores(r,11-loss-2)
  close(c.stock+c.preserved+excess+loss+2,11)
  const d={}
  const before=[...c.lots]
  carryLots(c,d,.3,false)
  for(let i=0;i<3;i++)close(c.lots[i]+d.lots[i],before[i])
  carryLots(c,null,.25,false)
  close(c.lots[2],before[2]*.7*.25)
  carryLots(c,d,.2,true)
  assert.deepEqual(c.lots,[0,0,0])
})

test('Same-day consumption has no storage loss. No processing without labour',()=>{
  const w={quarter:0,weekly:{stores:fitStores(history()),calibration:{carryDays:1}}}
  const r={c:{stock:0,preserved:0},adults:[],band:[{}],production:0,fish:7,need:1,span:7}
  close(ageStores(w,r),0)
  r.fish=14
  const lost=ageStores(w,r)
  assert.equal(r.inventory.drying,0)
  close(closeStores(r,7-lost),6-lost)
  close(r.c.stock,1)
})

test('Age taper is opt-in. The same cutoff applies to match census and formation',()=>{
  const w={time:45*year,weekly:{}},p={born:3*year,sex:1}
  assert.equal(fertile(w,p),false)
  w.weekly.ageSchedule=true
  assert.equal(fertile(w,p),true)
  p.born=0
  assert.equal(fertile(w,p),false)
  assert.deepEqual([34,35,40,45].map(conceptionRate),[1,.4,.15,0])
})

test('Experimental projection survives a seasonal restart, including stock and family state',async()=>{
  const world=studySite(0,false,true).island(true,true)
  const w=simplify(world,true,true),h=history()
  enableWeekly(w,w.people)
  configurePanel(w)
  calibrate(w,'J',h)
  beginLogistics(w,{timed:0},true)
  startScale(w,h,'B')
  const audit=generationAudit(w,world,h,'B',1,false)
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
  assert.deepEqual(save(),JSON.parse(JSON.stringify(copy)))
})
