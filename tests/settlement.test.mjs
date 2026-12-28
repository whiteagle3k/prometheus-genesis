import test from 'node:test'
import assert from 'node:assert/strict'
import {startLandscape,cellAt,renewHabitat,takeWild,habitatCensus,seasonalEstimate,
  hostRisk,scoutBank,surveyedSite,settleCell} from '../web/settlement.mjs'
import {linkDistance} from '../web/frontier.mjs'
import {chooseResidence} from '../web/weeklyFamilies.mjs'

const location=()=>({outside:true,x:184,z:0,potential:12,depth:4,cost:0,
  stock:90,preserved:0,routes:{},lastGap:0})
function world(){
  const fit=[92,92,91,90].map(days=>({days,peak:20,mix:[.8,.15,.05],novice:2,rate:2.4}))
  const w={origin:6648,quarter:8,time:17528,region:{km:1},camps:[location()],people:[],
    weekly:{rangeStudy:{terrain:{seed:99},residence:true},panel:{expanded:true},
      catchment:{effort:[2,3,2,1].map(rate=>({rate}))},stats:{surveys:0,extensions:0},
      corridor:{fit,harvest:[0,0,0]}}}
  for(let id=0;id<4;id++)w.people.push({id,tribe:0,born:w.time-30*8760,energy:100,parents:[]})
  startLandscape(w)
  return w
}

test('A 12 km grid permits lateral dispersal without shortening diagonal journeys',()=>{
  const w=world(),c=w.camps[0],p=cellAt(w,1,4,1)
  assert.equal(linkDistance(w,c,p),12)
  assert.equal(p.depth,5)
  assert.equal(linkDistance(w,c,cellAt(w,1,5,1)),12*Math.SQRT2)
  assert.equal(linkDistance(w,c,cellAt(w,1,5,2)),Infinity)
  assert.equal(linkDistance(w,c,cellAt(w,-1,4,0)),Infinity)
  assert.equal(cellAt(w,1,4,3),null)
  assert.equal(cellAt(w,1,10,0),null)
  assert.equal(cellAt(w,1,4,1).potential,p.potential)
  assert.equal(w.camps.length,1)
})

test('All three resources are finite, recover on vacant land and reconcile independently',()=>{
  const w=world(),c=w.camps[0]
  w.people=[]
  for(let k=0;k<3;k++){
    const take=takeWild(w,c,k,2*c.capacity[k])
    assert.equal(take,c.capacity[k])
    w.weekly.corridor.harvest[k]+=take
    assert.equal(takeWild(w,c,k,1),0)
  }
  assert.deepEqual(habitatCensus(w).standing,[0,0,0])
  renewHabitat(w,1,1)
  for(const [k,n] of habitatCensus(w).standing.entries()){
    assert.ok(n>0 && n<c.capacity[k])
    const got=takeWild(w,c,k,1)
    w.weekly.corridor.harvest[k]+=got
    assert.ok(got>0 && got<1)
  }
  for(let t=0;t<100;t++){
    w.quarter++
    renewHabitat(w,1,1)
  }
  assert.deepEqual(habitatCensus(w).standing,c.capacity)
  w.weekly.corridor.harvest[1]++
  assert.throws(()=>habitatCensus(w),/Unbalanced/)
})

test('Survey results require a paid trip, a returning scout and a feasible second season',()=>{
  const w=world(),c=w.camps[0],party=w.people.slice(0,2)
  scoutBank(w,c,w.people)
  assert.equal(c.cost,24/28)
  assert.equal(surveyedSite(w,c,party),undefined)
  w.quarter++
  assert.equal(surveyedSite(w,c,party),undefined)
  c.cost=0
  w.weekly.corridor.fit[3].rate=.1
  assert.equal(surveyedSite(w,c,party),undefined)
  assert.equal(w.weekly.landscape.declines,1)
  assert.equal(w.camps.length,1)
  scoutBank(w,c,w.people)
  w.quarter++
  c.cost=0
  w.people[0].tribe=1
  assert.equal(surveyedSite(w,c,party),undefined)
  w.people[0].tribe=0
  scoutBank(w,c,w.people)
  w.quarter++
  c.cost=0
  const site=surveyedSite(w,c,party)
  assert.equal(site.j,-1)
  assert.equal(w.camps.length,1)
  settleCell(w,site.target)
  assert.equal(w.camps.length,2)
  assert.equal(site.target.stock,0)
  assert.equal(w.people.length,4)
  habitatCensus(w)
})

test('Prior scarcity and the coming season affect residence without changing either pantry',()=>{
  const w=world(),c=w.camps[0]
  const d={...location(),x:196}
  w.camps.push(d)
  const [m,f]=w.people
  f.tribe=1
  w.people[2].tribe=1
  assert.equal(seasonalEstimate(w,10,3),5)
  assert.equal(seasonalEstimate(w,10,1),15)
  assert.equal(chooseResidence(w,m,f,true),true)
  c.lastGap=.3
  assert.equal(chooseResidence(w,m,f,true),false)
  c.lastGap=0
  c.support=3
  c.capacityHistory={x:c.x,z:c.z,quarters:[null,{at:5,net:1,days:92,need:192,residents:184}]}
  assert.ok(hostRisk(w,c,[m,f,w.people[3]])>0)
  assert.equal(chooseResidence(w,m,f,true),false)
  assert.equal(c.stock+d.stock,180)
  assert.equal(w.weekly.landscape.rerouted,2)
})
