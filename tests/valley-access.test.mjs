import test from 'node:test'
import assert from 'node:assert/strict'
import {Valley,band,observeSupport} from '../tools/valley.mjs'
import {provisionBank,closeBanks} from '../web/corridor.mjs'
import {harvestWeek,trackFieldBalance} from '../web/fieldDiet.mjs'

const a={x:0,z:0},b={x:12,z:0,outside:true},c={x:24,z:0,outside:true}
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+' vs '+expected)
function plot(stock,reach){return {stock,capacity:stock,reach,area:4}}

test('Two camps divide a single stock even across the centre boundary',()=>{
  function run(order){
    const row=plot(6,[1,1,0]),v=new Valley([a,b,c],[[row]])
    const requests=new Map([[a,10],[b,20],[c,50]])
    const taken=v.harvest({stock:[6]},order.map(c=>({c,request:requests.get(c)})),[1])
    close(row.stock,0)
    close(v.stats.joint,6)
    close(v.stats.walking,6*(7/5.5-1))
    close(v.stats.effort,v.stats.unspent+v.stats.walking+6)
    close(v.survey(a).food,0)
    close(v.harvest({stock:[0]},[{c:b,request:500}],[1])[0][0],0)
    return taken.flat()
  }
  for(const [x,y] of [run([a,b,c]),run([c,b,a]).reverse()].map(r=>[r,[2,4,0]]))
    x.forEach((v,i)=>close(v,y[i]))
})

test('Out of range and out of season food cannot substitute for a local shortage',()=>{
  assert.deepEqual([0,5.5,6,7,7.01].map(band),[2,2,1,1,0])
  const plots=[[plot(1,[2]),plot(99,[0])],[plot(120,[2])],[plot(70,[1])]]
  const v=new Valley([a],plots)
  const [picked]=v.harvest({stock:[100,120,70]},[{c:a,request:8}],[.75,0,.25])
  close(picked[0],1)
  close(picked[1],0)
  close(picked[2],5.5)
  close(plots[0][1].stock,99)
  close(v.stats.unspent,0)
})

test('Joint bank claims debit the mixed-food work budget only once',()=>{
  const home={...b,stock:0,preserved:0,potential:12,depth:1}
  const fit={days:7,peak:10,rate:1,upper:1,mix:[.5,.25,.25]}
  const corridor={fit:[fit],harvest:[0,0,0],available:0,unused:0}
  const field={stock:[3],initial:3,capacity:[3],loss:0,picked:0,grown:0,limited:0}
  trackFieldBalance(field)
  const w={quarter:0,weekly:{corridor,landscape:{},field:{field,totals:{plant:0,game:0}},
    catchment:{grounds:new Valley([a,home],[[plot(3,[2,2])]])},trial:{close(){},open:()=>({share:[1]})},
    basin:{shared:true,settle(r){home.remaining-=r.plants;corridor.harvest[0]+=r.plants}}}}
  // Only test deferred plants here. The other resources keep their own budgets.
  home.capacity=[0,20,20]
  home.wild=[0,20,20]
  w.weekly.landscape.unmet=[0,0,0]
  const bank={c:home,span:7,need:1,supply:1,weights:[1],weatherFactor:1}
  provisionBank(w,bank,2,0)
  close(bank.plants,0)
  close(bank.request,7)
  const central={c:a,request:7,game:0,span:7}
  harvestWeek(w,[central,bank],0)
  close(central.plants,1.5)
  close(bank.plants,1.5)
  close(field.picked,3)
  close(field.stock[0],0)
  closeBanks(w,[bank])
  close(corridor.unused,70-7-1.5)
})

test('Food support counts daily flows once and resets between censuses',()=>{
  let count=0
  const w={quarter:0,onWeek(){count++}}
  const report=observeSupport(w)
  const row={band:[a,b],span:1,need:2,fish:1,production:1,spoiled:1,balance:-1}
  for(let i=0;i<365;i++){
    w.quarter=i<92?0:i<184?1:i<275?2:3
    w.onWeek(row)
  }
  const r=report()
  assert.equal(count,365)
  close(r.support,1)
  close(r.lean,.5)
  close(r.gap,365)
  assert.equal(report().support,null)
})

test('A nearby substitute saves a long walk and leaves the remote patch untouched',()=>{
  const home=plot(15,[2]),far=plot(200,[1])
  const valley=new Valley([a],[[far],[home]])
  const [picked]=valley.harvest({stock:[200,15]},[{c:a,request:12}],[.9,.1])
  close(picked[0],0)
  close(picked[1],12)
  close(valley.stats.walking,0)
  close(far.stock,200)
  close(home.stock,3)
})
