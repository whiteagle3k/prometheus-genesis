import test from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {watchWorld,mainlandWatch} from '../src/annualPersistence.js'
import {walkingPace,activePace} from '../src/walking.js'
import {planBasket,gatherHour,workQuarters} from '../src/gathering.js'
import {childrenFirst,atTable,packMeal,followCarrier,nurse} from '../src/households.js'
import {energyBalance,pantry,deposit,totalKcal} from '../src/nutrition.js'
import {beginLogistics,settleLoads,deliverLand,shareShortfall} from '../web/weeklyLogistics.mjs'
import {tick} from '../src/world.js'
import {hydrate} from '../src/resources.js'
import {prepareAgents} from '../src/entities.js'
import {participants,available} from '../web/participants.mjs'

const trial=()=>{
  const w=watchWorld(6648,false,true,true,true,true,true)
  w.logisticsStudy={sharing:true}
  w.routeStudy={}
  w.reliefStudy={calls:0,reviews:0,gatherHours:0}
  return w
}
test('Travel, arrival work and loads use the same ecological distance on both maps',()=>{
  for(const w of [trial(),mainlandWatch(6648)]){
    w.logisticsStudy={sharing:false}
    const p={body:{pace:2.9,loaded:.8},stamina:80,x:0,z:0}
    assert.ok(Math.abs(walkingPace(w)*w.region.km-3.528)<1e-8)
    const speed=activePace(w,p)
    for(const [travel,ticks] of [[0,4],[.01,3],[.25,3],[.5,2],[.76,0],[1.2,0]])
      assert.equal(workQuarters(w,p,{x:travel*speed,z:0}),ticks)
    p.load=1
    assert.equal(activePace(w,p),speed*.8)
    p.stamina=0
    assert.equal(activePace(w,p),speed*.8*.72)
  }
})

test('Uncompleted picking work cannot appear as a fresh full basket after travel',()=>{
  const w=trial(),p=w.people[0],c=w.tribes[p.tribe]
  Object.assign(p,{x:c.x,z:c.z,load:0,born:w.time-30*8760})
  const site={x:c.x,z:c.z,kind:0,available:4,uid:444,
    harvest(w,n){assert.ok(n<=this.available);this.available-=n;return n}}
  assert.ok(planBasket(w,p,c,site))
  assert.equal(gatherHour(w,p,site,0),0)
  assert.equal(gatherHour(w,p,site,1),0)
  assert.equal(p.gatherTrip.credit,500)
  const copy=JSON.parse(JSON.stringify(p))
  w.time++
  assert.equal(gatherHour(w,copy,site),2)
  assert.equal(copy.load,2)
  assert.equal(site.available,2)
  assert.equal(w.foraging.stats.workHours,1.25)
})

test('A depleted diner has a bounded priority and a distant diner needs a ration',()=>{
  const w=trial(),c=w.tribes[0]
  c.diet=pantry()
  deposit(c,[1200,0,0])
  const person=id=>({id,x:c.x,z:c.z,hp:100,energy:50,tribe:0,hunger:80,
    born:-30*8760,reserve:10000,lastKcal:100})
  const fit=person(0),weak=person(1),away=person(2)
  weak.reserve=0
  away.x+=.151/w.region.km
  assert.ok(!atTable(w,away,c))
  childrenFirst(w,[away,fit,weak])
  assert.equal(totalKcal(c.diet.stock),0)
  assert.equal(totalKcal(c.diet.eaten),1200)
  assert.equal(away.hunger,80)
  assert.equal((fit.hunger-weak.hunger)*48,600)
  deposit(c,[60000,0,0])
  away.born=w.time-8760
  packMeal(w,away,c)
  assert.ok(!away.rations)
  away.x=c.x
  packMeal(w,away,c)
  assert.ok(away.rations>0)
})

const model=()=>{
  const w={weekly:{calibration:{milk:true},weeks:0,stats:{}},camps:[{x:0,z:1}]}
  beginLogistics(w,{timed:4,travelHours:24},true)
  return w
}
test('Delayed returns survive a checkpoint exactly once and cannot follow an abandoned camp',()=>{
  let w=model()
  const week=n=>{
    settleLoads(w)
    const row={c:w.camps[0],production:n,span:7}
    deliverLand(w,row)
    w.weekly.weeks++
    return row.production
  }
  assert.equal(week(28),27)
  w=JSON.parse(JSON.stringify(w))
  assert.equal(week(28),28)
  w.camps[0].x=5
  assert.equal(week(0),0)
  assert.equal(week(0),0)
  assert.equal(w.weekly.stats.deferred,2)
  assert.equal(w.weekly.stats.arrived,1)
  assert.equal(w.weekly.stats.abandonedLoads,1)
})

test('Weekly priority conserves kcal across unequal ages without converting solids into milk',()=>{
  const w=model()
  const rows=[{a:28,start:6,gap:1,unit:1.2},{a:1,start:1,gap:1,unit:.4},
    {a:.3,start:0,gap:3,unit:.2},{a:21,start:8,gap:2,unit:1}]
  const deficit=()=>rows.reduce((s,x)=>s+x.gap*x.unit,0)
  const before=deficit()
  shareShortfall(w,{balance:-1,span:7,c:{},family:[{},{},{},{production:300}]},rows)
  assert.equal(rows[1].gap,.75)
  assert.equal(rows[2].gap,3)
  assert.equal(rows[3].gap,2)
  assert.ok(Math.abs(before-deficit())<1e-10)
  assert.equal(w.weekly.stats.reliefReceived,.1)
})

test('A carried infant can feed after a real leg, but not after a broken handoff',()=>{
  const w=trial()
  Object.assign(w.logisticsStudy,{carry:true,separated:0,carriedHours:0})
  const m=w.people[0],p=w.people[1]
  Object.assign(m,{x:10,z:0,lastX:0,lastZ:0,sex:1,youngest:p.id,lactatingUntil:10000,hunger:15})
  Object.assign(p,{x:.2,z:0,born:w.time-30,parents:[m.id],hunger:40,tribe:m.tribe})
  const last={id:m.id,x:0,z:0,at:w.time-1,camp:m.tribe}
  p.carriedBy={...last,at:w.time-2}
  followCarrier(w,p)
  assert.equal(p.x,.2)
  p.carriedBy={...last,camp:m.tribe+1}
  followCarrier(w,p)
  assert.equal(p.x,.2)
  p.carriedBy={...last}
  followCarrier(w,p)
  assert.equal(p.x,m.x)
  assert.equal(w.logisticsStudy.separated,1)
  const before=m.hunger
  nurse(w,p,[m,p])
  assert.ok(p.hunger<40 && m.hunger>before)
  assert.ok(Math.abs((40-p.hunger)-.8*(m.hunger-before))<1e-8)
  m.x=20
  followCarrier(w,p)
  assert.equal(p.x,10)
})

test('Native logistics replay preserves actions, inventory, claims and reserves',async t=>{
  if(!available())return t.skip('Prometheus worker unavailable')
  const backend=participants({...process.env,EVOSIM_ENTITIES:'native'})
  try{
    const w=trial()
    Object.assign(w.logisticsStudy,{carry:true,separated:0,carriedHours:0})
    const run=async(x,n)=>{for(let i=0;i<n;i++){await prepareAgents(x,backend);tick(x)}}
    await run(w,30)
    const resumed=hydrate(JSON.parse(JSON.stringify(w)))
    await run(w,36)
    await run(resumed,36)
    const census=x=>JSON.parse(JSON.stringify([x.seed,x.routeStudy,x.logisticsStudy,x.tribes.map(c=>c.diet.stock),
      x.people.map(p=>[p.id,p.action,p.gatherTrip,p.carriedBy,p.hunger,p.reserve,p.load,p.tribe,p.died])]))
    assert.deepEqual(census(w),census(resumed))
    assert.ok(w.routeStudy.kept>0)
    assert.equal(energyBalance(w),0)
    assert.equal(energyBalance(resumed),0)
  }finally{await backend.close()}
})

// These exports contain only identifiers, landscape names and numeric cells.
function exported(suffix){
  const url=new URL('../docs/river-food/logistics'+suffix+'.csv',import.meta.url)
  const [header,...lines]=readFileSync(url,'utf8').trim().split('\n')
  const fields=header.split(',')
  return lines.map(line=>{
    const values=line.split(',')
    assert.equal(values.length,fields.length)
    return Object.fromEntries(fields.map((f,i)=>[f,values[i]]))
  })
}
const matches=(x,y)=>x.terrain===y.terrain && x.seed===y.seed && x.arm===y.arm
const sum=(rows,key)=>rows.reduce((s,row)=>s+Number(row[key]),0)

test('Each camp ledger and infant age band reconciles with the corresponding local census',()=>{
  const camps=exported('-camps'),nursing=exported('-nursing')
  const years=exported('-hourly').filter(x=>x.period==='year')
  assert.equal(years.length,96)
  for(const year of years){
    const local=camps.filter(c=>matches(c,year))
    const infants=nursing.filter(c=>matches(c,year))
    assert.equal(infants.length,4)
    for(const key of ['personDays','hunger','plants','meat','fish','eaten','waste'])
      assert.equal(sum(local,key),Number(year[key]),key)
    assert.equal(sum(infants,'deaths'),Number(year.under3))
    assert.equal(infants.find(x=>x.ageMonths==='0-5').deaths,year.under6months)
    assert.equal(+year.stocked + +year.noStores,Number(year.hunger))
  }
})

test('All 144 projections balance local mortality and food transfers across the handoff',()=>{
  const transfers=exported('-transfers')
  const census=exported('').filter(x=>x.year==='2' || x.year==='3' || x.year==='200')
  const checks=exported('-validation')
  assert.equal(transfers.length,144)
  for(const r of transfers){
    const [start,next,end]=census.filter(c=>matches(r,c))
    assert.equal(end.hungerDeaths-start.hungerDeaths,Number(r.hunger))
    assert.equal(+end.people + +end.outside,Number(end.network))
    assert.ok(Math.abs(r.deferred-r.arrived-r.abandonedLoads-r.pending)<1e-5)
    assert.ok(Math.abs(r.reliefGiven-r.reliefReceived)<1e-5)
    if(r.arm!=='B')continue
    const seasons=checks.filter(c=>c.seed===r.seed && c.terrain===r.terrain)
    assert.deepEqual(seasons.map(c=>+c.day),[92,184,275,365])
    for(const row of seasons)assert.equal(row.start,start.people)
    if(r.terrain==='i'){
      assert.equal(seasons[3].weeklyPeople,next.people)
      assert.equal(+seasons[3].weeklyHunger,next.hungerDeaths-start.hungerDeaths)
    }
  }
})
