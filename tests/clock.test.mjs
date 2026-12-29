import test from 'node:test'
import assert from 'node:assert/strict'
import {backgroundRisk} from '../src/demography.js'
import {freshWatch} from '../src/annualPersistence.js'
import {hungerKcal,expenditure} from '../src/nutrition.js'
import {useReserve} from '../src/provisioning.js'
import {capacity} from '../src/stamina.js'
import {zoneFor} from '../src/scenarios.js'
import {rand} from '../src/island.js'
import {quarterEvents,blockBackground,startClock,settleMeals,checkClock,growRoster,youthCost} from '../web/clock.mjs'
import {settleReserves} from '../web/provisioningStudy.mjs'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)
function world(arm='B'){
  const w={time:8,yearDays:365,weekly:{reunion:{sites:[]}},people:[]}
  startClock(w,arm)
  return w
}
test('Closed comparison is opt-in and rejects a different year or a second handoff',()=>{
  const w=world('E')
  assert.throws(()=>startClock(w,'B'))
  delete w.weekly.clock
  w.yearDays=48
  assert.throws(()=>startClock(w,'B'))
  assert.throws(()=>startClock({...w,yearDays:365},'unknown'))
})

test('Every 365-day midnight is priced once, including age thresholds and short final weeks',()=>{
  for(const years of [0,.9,4.91,14.7,44.88,64.7,80]){
    const w=world()
    const p={born:8-years*8760}
    let nightly=1,weekly=1
    for(let d=1;d<=365;d++){
      const age=Math.max(0,(d*24-p.born-24)/8760)
      nightly*=1-backgroundRisk(age,w)
    }
    for(const n of [92,92,91,90]){
      for(let d=0;d<n;d+=7){
        const span=Math.min(n-d,7)
        w.time+=span*24
        weekly*=1-blockBackground(w,p,span)
      }
    }
    assert.equal(w.time,8768)
    close(weekly,nightly)
  }
  assert.equal(blockBackground(world(),{born:1},7),0)
})

const meal=(p,gap,a=25)=>({p,a,unit:1,start:10,limit:10,gap})
test('Cumulative shortfalls use the hourly threshold and do not invent tissue on repayment',()=>{
  const w=world(),p={hunger:40},hourly={reserve:24000}
  w.people.push(p)
  const c=w.weekly.clock, stats={quickDraw:0,slowDraw:0,uncovered:0}
  const ledger={provisioning:{used:0}}
  let hunger=p.hunger
  for(const kcal of [240,480,1440,480,240]){
    hunger=useReserve(ledger,hourly,hunger+kcal/hungerKcal)
    const x=meal(p,kcal/2400)
    assert.equal(settleMeals([x],0,c),0)
    settleReserves([x],0,1,stats)
    close(hunger*hungerKcal,p.mealDue)
    close(stats.quickDraw+stats.slowDraw,ledger.provisioning.used)
  }
  const x=meal(p,0)
  close(settleMeals([x],.5,c),.5)
  close(x.mealPaid,1200)
  close(p.mealDue,2880)
  assert.equal(x.gap,0)
  const clone=structuredClone(w)
  close(checkClock(clone).outstanding,2880)
  clone.people[0].mealDue++
  assert.throws(()=>checkClock(clone),/imbalance/)
})

test('Only spend actual surplus once and never use solids for a milk-only infant',()=>{
  const w=world(),c=w.weekly.clock
  const rows=w.people=[{hunger:10},{hunger:30},{hunger:20}]
  const a=rows.map((p,i)=>meal(p,0,i===2?.2:55))
  close(settleMeals(a,.4,c),.4)
  assert.deepEqual(a.map(x=>x.mealPaid),[240,720,0])
  const removed=w.people.pop()
  c.departed+=removed.mealDue
  close(checkClock(w).outstanding,960)
})

test('Use the hourly growth curve, winter expenditure and neonatal reserve only once',()=>{
  const w=freshWatch(6648)
  const child=w.people.find(p=>w.time-p.born<12*8760)
  w.camps=w.tribes
  w.quarter=3
  const initial=child.reserve
  growRoster(w)
  assert.equal(child.reserve,initial)
  assert.equal(child.fatLimit,capacity(w,child))
  assert.equal(youthCost(w,child),24*expenditure(w,child,0,zoneFor(w).winter))
  delete child.reserve
  child.born=w.time
  growRoster(w)
  assert.equal(child.reserve,Math.floor(.8*child.fatLimit))
  child.reserve=1
  growRoster(w)
  assert.equal(child.reserve,1)
})

test('Co-parent probe respects the latest mutual evidence, residence, eligibility and kin',()=>{
  const roster=()=>{
    const w=world()
    delete w.weekly.clock
    w.people=[0,1,2].map(id=>({id,sex:id===1?0:1,parents:[],tribe:0,born:-25*8760}))
    w.lineage=w.people.map(({id,born,parents})=>[id,born,parents,0])
    w.lineage.push([3,-5000,[0,1],0])
    return w
  }
  for(const arm of ['S','E','P']){
    const w=roster()
    startClock(w,arm)
    assert.equal(w.people[0].partner,arm==='P'?1:undefined)
    assert.equal(w.people[1].partner,arm==='P'?0:undefined)
  }
  const w=roster()
  w.people[2].delivery=100
  w.people[2].sire={id:1}
  startClock(w,'P')
  assert.equal(w.people[0].partner,undefined)
  assert.equal(w.people[1].partner,2)
  assert.equal(w.weekly.clock.restored,1)
  for(const change of [{tribe:1},{born:-10*8760},{parents:[0]},{partner:2}]){
    const w=roster()
    Object.assign(w.people[1],change)
    startClock(w,'P')
    assert.equal(w.weekly.clock.restored,0)
  }
})

test('Matched event calendar ignores intervening family draws and preserves legacy streams',()=>{
  const a=world('U').weekly,b=world('V').weekly
  const old={seed:831},ref={...old}
  a.seed=b.seed=831
  for(let i=0;i<500;i++){
    const multiple=i%4!==0
    const previous={epidemic:rand(ref)<.015,conflict:multiple && rand(ref)<.012}
    assert.deepEqual(quarterEvents(old,multiple),previous)
    assert.equal(old.seed,ref.seed)
    rand(b)
    assert.deepEqual(quarterEvents(a,multiple),quarterEvents(b,multiple))
    assert.equal(a.seed,ref.seed)
    if(i===120)b.clock=structuredClone(b.clock)
  }
  assert.deepEqual(a.clock.events,b.clock.events)
  assert.ok(a.clock.events.calendar.some(Boolean))
})

test('Long projections retain sub-millikcal accuracy without masking a real debt discrepancy',async()=>{
  const {trackMeals,mealFlow}=await import('../web/clock.mjs')
  const w=world(),c=w.weekly.clock
  c.deferred=c.served=1e11
  trackMeals(c)
  for(let i=0;i<10000;i++)mealFlow(c,'deferred',.1)
  mealFlow(c,'served',1000)
  checkClock(w)
  assert.ok(c.audit.rawPeak>.001)
  assert.ok(c.audit.peak<.001)
  w.people.push({mealDue:.002})
  assert.throws(()=>checkClock(w),/imbalance/)
})
