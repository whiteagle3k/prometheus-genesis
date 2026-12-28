import test from 'node:test'
import assert from 'node:assert/strict'
import {fitCorridor,provisionBank,closeBanks,canSplit,packStores} from '../web/corridor.mjs'
import {linkDistance,resettle} from '../web/frontier.mjs'
import {holdoutSeeds,validationSeeds,studySite} from '../tools/validation-islands.mjs'
import {studySeeds} from '../src/annualPersistence.js'

test('Frozen independent cohort preserves layout counts without reusing worlds',()=>{
  assert.equal(new Set([...studySeeds,...validationSeeds,...holdoutSeeds]).size,48)
  const cohort=process.env.EVOSIM_COHORT
  try{
    process.env.EVOSIM_COHORT='holdout'
    assert.throws(()=>studySite(0,true))
    assert.throws(()=>studySite(24,false))
    const layouts=holdoutSeeds.map((seed,i)=>{
      const s=studySite(i,false)
      assert.equal(s.seed,seed)
      return s.layout
    })
    for(const [layout,n] of [['rivers',12],['inlets',6],['ridge',6]])
      assert.equal(layouts.filter(v=>v===layout).length,n)
  }finally{
    if(cohort==null)delete process.env.EVOSIM_COHORT
    else process.env.EVOSIM_COHORT=cohort
  }
})

test('All foods use one shared labour budget and the 365-day seasonal calendar',()=>{
  const history=Array.from({length:366},(_,day)=>({day,work:5,camps:[[10,0,0,day*2400*6,day*2400*3,day*2400]]}))
  const effort=[92,92,91,90].map(days=>({gross:days*10,care:days*2}))
  const fit=fitCorridor([history,history],effort)
  assert.deepEqual(fit.map(r=>r.days),[92,92,91,90])
  for(const s of fit){
    assert.equal(s.rate,2.5)
    assert.equal(s.peak,10)
    assert.deepEqual(s.mix,[.6,.3,.1])
  }
  assert.throws(()=>fitCorridor([history],effort))
})

test('Exterior yield requires work, respects scarcity, and pays for the first season of learning',()=>{
  const sample={days:92,rate:2,upper:3,novice:1,peak:10,mix:[.6,.3,.1]}
  const corridor={fit:Array(4).fill(sample),available:0,unused:0,harvest:[0,0,0]}
  const w={quarter:8,weekly:{corridor}}
  const r={c:{depth:5,potential:12,outside:true,stock:50,preserved:0},span:7,need:5,
    weatherFactor:1,supply:1,weights:[1,1,1]}
  provisionBank(w,r,0,0)
  assert.equal(r.plants,0)
  provisionBank(w,r,2,1)
  assert.equal(r.plants,8.4)
  provisionBank(w,r,100,2)
  assert.equal(r.plants,42)
  closeBanks(w,[r])
  assert.equal(corridor.unused,920-14-70)
  w.quarter++
  provisionBank(w,r,2,0)
  assert.equal(r.plants,16.8)
  closeBanks(w,[r])
  corridor.harvest[0]++
  assert.throws(()=>closeBanks(w,[r]))
})

test('Food carried out is debited once and remains available on the next seasonal clock',()=>{
  const w={quarter:11,weekly:{corridor:{packed:0}}}
  const a={stock:14,preserved:6,lots:[7,6,7]},b={stock:0,preserved:0}
  assert.equal(packStores(w,a,b,5,2,10),8)
  assert.equal(b.stock+b.preserved,8)
  assert.equal(a.stock+a.preserved,12)
  assert.ok(Math.abs((b.store+b.dried)*90-8)<1e-8)
  assert.equal(w.weekly.corridor.packed,8)
  const band=Array.from({length:8},(_,id)=>({id}))
  assert.equal(canSplit(band,band.slice(0,5),()=>true),false)
  assert.equal(canSplit(band,band.slice(0,4),p=>p.id<5),false)
  assert.equal(canSplit(band,band.slice(0,4),()=>true),true)
})

test('New sites need a paid expedition and a resident family, no automatic replenishment',()=>{
  const c={outside:true,depth:6,x:208,z:0,potential:9,support:7,pressure:true,cost:0,
    lastGap:.1,routes:{},store:10/92,stock:10,dried:0,preserved:0,lots:[5,0,5]}
  const corridor={mobile:true,packed:0,refused:0,foundings:0}
  const w={time:26288,quarter:10,camps:[c],region:{km:1},counts:{relocations:0},
    weekly:{panel:{expanded:true,selective:true,seed:42},corridor,relief:{trips:[]},
      rangeStudy:{active:true,terrain:{seed:81},pressureMoves:0,opens:0,maxDepth:0},
      stats:{surveys:0,extensions:0,outerMoves:0,resettlements:0}}}
  w.people=Array.from({length:14},(_,id)=>({id,tribe:0,born:-20*8760,energy:70,parents:[]}))
  w.people[0].partner=1
  w.people[1].partner=0
  w.people[2].born=w.time-300
  w.people[2].parents=[0,1]
  assert.equal(linkDistance(w,c,{outside:true,x:184,depth:4}),24)
  assert.equal(linkDistance(w,c,{outside:true,x:-184,depth:4}),Infinity)
  assert.equal(linkDistance(w,c,{outside:true,x:172,depth:3}),Infinity)
  resettle(w)
  assert.equal(w.people.length,14)
  assert.equal(w.camps.length,2)
  assert.equal(w.camps[1].depth,7)
  assert.equal(corridor.foundings,1)
  assert.ok(c.cost>0 && w.camps[1].cost>0)
  assert.equal(c.stock+w.camps[1].stock,10)
  assert.deepEqual(w.people.filter(p=>p.tribe===1).map(p=>p.id),[0,1,2])
})
