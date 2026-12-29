import {test} from 'node:test'
import assert from 'node:assert/strict'
import {installBasin,joinBanks} from '../tools/basin.mjs'
import {renewHabitat,settleCell,habitatCensus} from '../web/settlement.mjs'
import {startTrial} from '../tools/field-trials.mjs'
import {pressure} from '../tools/basin-pressure.mjs'
import {fieldEnergy} from '../web/fieldDiet.mjs'
import {mainlandWatch,watchWorld} from '../src/annualPersistence.js'
import {simplify} from '../web/seasonal.mjs'
import {enableWeekly} from '../web/weekly.mjs'
import {configurePanel} from '../web/frontier.mjs'
import {familyBudget} from '../web/weeklyCalibration.mjs'

const fill=n=>Array(15).fill(n)
function sample(){
  const bank={outside:true,capacity:[3000,0,0],potential:12,wild:[3000,0,0]}
  const w={quarter:8,camps:[bank],people:[{tribe:0}],weekly:{
    corridor:{fit:[{days:92,peak:12,mix:[1,0,0]}],harvest:[0,0,0]},
    stats:{extensions:0},catchment:{area:288},field:{field:{stock:fill(10),capacity:fill(20),
      seasons:[{weeks:[{share:[.5,.5,...Array(13).fill(0)]}]}]}},
    landscape:{policy:'area',grown:[0,0,0],opening:[3000,0,0],unmet:[0,0,0],shed:0},
    trial:{loss:true,crop:[[fill({rate:.2,loss:.5})]]}}}
  installBasin(w,'W')
  return w
}
test('An exterior catchment uses the same calendar and area-scaled plants once',()=>{
  const w=sample(),{basin,corridor}=w.weekly,c=w.camps[0]
  assert.equal(c.capacity[0],150)
  assert.equal(c.wild[0],75)
  renewHabitat(w,1,1)
  assert.equal(c.wild[0],75)
  basin.open(0)
  assert.equal(c.wild[0],90)
  corridor.harvest[0]+=basin.take(c,20)
  assert.equal(corridor.harvest[0],12)
  assert.equal(basin.take(c,1),0)
  basin.close()
  assert.equal(c.wild[0],39)
  assert.equal(habitatCensus(w).unmet[0],9)
  const other={outside:true,potential:12}
  settleCell(w,other)
  assert.equal(other.wild[0],45)
  assert.equal(other.basket[0],3)
  w.people[0].tribe=1
  basin.open(0)
  assert.equal(c.basket[0],2)
  assert.equal(other.basket[0],4.4)
  basin.close()
  habitatCensus(w)
})
test('The combined ablation keeps trips and visits but drops only the recovery cap',()=>{
  const year=Array.from({length:366},()=>({standing:fill(1),limit:fill(2),crops:fill(0),grown:fill(0),shed:fill(0)}))
  const trials=['Y','Z','H','T'].map(arm=>{
    const w={weekly:{rounds:{},catchment:{area:144}}}
    startTrial(w,[year,year],arm)
    return w.weekly.trial
  })
  for(const key of ['loss','plan','referrals','close','open','renew','closeCells'])assert.equal(trials[0][key],trials[1][key])
  assert.deepEqual(trials.map(t=>[t.local,t.taper]),[[true,true],[false,false],[true,false],[false,true]])
})
function valley(){
  const camp=column=>({column,lateral:0,x:100+column,z:0,potential:12,stock:60,preserved:0,
    lots:[60,0,0],cost:0,outside:true,routes:{},lastGap:0})
  const camps=[camp(1),camp(2)]
  camps[0].routes[1]={seen:6,spare:true,x:102,z:0}
  const adult={tribe:0,born:-24*8760,energy:65},child={tribe:0,born:-2*8760}
  const bands=[[adult,child],[{...adult,tribe:1}]]
  return {bands,camps,people:bands.flat(),quarter:0,time:0,counts:{relocations:0},
    weekly:{weeks:12,corridor:{packed:0},landscape:{},relief:{trips:[]}},social:{ties:{},stats:{mergers:0}}}
}
test('A small band can move intact once, paying for the walk and carrying only accessible food',()=>{
  const w=valley(),busy=new Set()
  joinBanks(w,w.bands,busy)
  assert.equal(w.weekly.landscape.joined,1)
  assert.equal(w.weekly.landscape.leftBehind,56)
  assert.deepEqual(w.people.map(p=>p.tribe),[1,1,1])
  assert.equal(w.camps[1].stock,64)
  assert.equal(w.camps[0].stock,0)
  assert.equal(w.camps[1].cost,24/1.7/8)
  assert.equal(busy.size,2)
})
test('Stale information, insufficient stores, no escort, danger and pending deliveries block moves',()=>{
  for(const change of [w=>w.weekly.weeks++,w=>w.camps[1].stock=5,w=>w.people[0].energy=0,
    w=>w.social.ties['1/0']={hostile:1},w=>w.weekly.relief.trips.push({from:2,to:1})]){
    const w=valley()
    change(w)
    joinBanks(w,w.bands,new Set())
    assert.equal(w.counts.relocations,0)
  }
})

test('Pressure removes available food once, expires unfilled orders and never adds rations',()=>{
  const crops=fill(0)
  const day={crops:[...crops]}
  crops[0]=4.25*fieldEnergy(0)*2400
  const take=pressure([day,...Array(365).fill({crops})])
  const w={groves:[{kind:0,available:2,harvest(_w,n){return Math.min(this.available,n)}}]}
  assert.equal(take(w,0).removed,0)
  assert.equal(take(w,1).removed,2*fieldEnergy(0))
  assert.equal(take(w,2).removed,2*fieldEnergy(0))
})

test('Late mainland founders keep delivery dates after IDs and clocks change',()=>{
  const seed=6648
  const w=simplify(mainlandWatch(seed),true,true)
  w.time+=2*8760
  enableWeekly(w,w.people,watchWorld((seed^0x769631ac)>>>0))
  const extra=[0x653329c,0x14e4afa,0x37591a83].map(s=>watchWorld((seed^s)>>>0))
  configurePanel(w,{extra})
  const imported=w.people.slice(-72)
  let infants=0
  for(const p of imported){
    const kids=imported.filter(q=>q.parents[0]===p.id)
    if(!kids.length)continue
    assert.equal(p.lastDelivery,Math.max(...kids.map(q=>q.born)))
    for(const kid of kids)if(w.time-kid.born<4380){
      const budget=familyBudget(w,imported.filter(q=>q.tribe===kid.tribe))
      const child=budget.find(r=>r.p===kid)
      assert.equal(child.milk,child.base)
      assert.ok(budget.find(r=>r.p===p).food>budget.find(r=>r.p===p).base)
      infants++
    }
  }
  assert.ok(infants>0)
})
