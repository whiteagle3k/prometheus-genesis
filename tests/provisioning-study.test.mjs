import test from 'node:test'
import assert from 'node:assert/strict'
import {freshWatch,watchWorld} from '../src/annualPersistence.js'
import {Timeline} from '../src/timeline.js'
import {departFamily,travelFamilies} from '../src/passage.js'
import {changeHome} from '../src/settlements.js'
import {tick} from '../src/world.js'
import {energyBalance} from '../src/nutrition.js'
import {fitProvisioning,settleReserves,startProvisioning} from '../web/provisioningStudy.mjs'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b)
const counters=()=>({quickDraw:0,quickGain:0,slowDraw:0,slowGain:0,debtCleared:0,uncovered:0})
const adult=(start,gap=0)=>({p:{},unit:1,start,limit:24,gap})

test('Debt is settled before new storage and a depleted pantry cannot refill body fat',()=>{
  const stats=counters(),a=adult(-1),b=adult(0)
  close(settleReserves([a,b],1.3,2,stats),1)
  close(a.gain,1)
  assert.equal(b.gain,0)
  assert.equal(stats.debtCleared,2400)
  const infant={...adult(-1),limit:-1,unit:.25}
  assert.equal(settleReserves([infant],20,1,stats),0)
  assert.equal(infant.gain,0)
})

test('Rapid reserve draw never creates energy and the same deficit cannot be paid twice',()=>{
  const stats=counters(),a=adult(.5,.2)
  close(settleReserves([a],0,1,stats),0)
  close(stats.quickDraw,400)
  close(stats.slowDraw,80)
  close(a.p.quickKcal,0)
  a.start=.3
  a.gap=.4
  close(settleReserves([a],0,1,stats),0)
  close(stats.quickDraw,400)
  close(stats.slowDraw,800)
  close(stats.uncovered,240)
  a.start=-.1
  a.gap=0
  close(settleReserves([a],5,1,stats),.35)
  close(a.gain,.3)
  close(a.p.quickKcal,400)
  close(stats.quickGain+stats.slowGain,480)
  close(stats.debtCleared,240)
})

test('Seasonal hazards are exposure weighted and sealed before forecast',()=>{
  function year(risk,loss){
    return Array.from({length:366},(_,day)=>({day,camps:[[2,4800,24000]],
      inventory:{risk:[risk*day,0,100*day],loss:[loss*day,0,Math.max(0,day-359)*2]}}))
  }
  const years=[year(10,2),year(90,3)]
  const stores=Array.from({length:4},()=>({rates:[0,.003,0]}))
  const fit=fitProvisioning(years,stores,90)
  close(fit.protectedLimit,5)
  close(fit.target,6)
  assert.equal(fit.rates.flat().length,52)
  assert.deepEqual(fit.rates[0][0],[.05,.003,0])
  close(fit.rates[3][12][2],.02)
  assert.throws(()=>fitProvisioning([...years,years[1]],stores,90))
  const w={weekly:{daily:{irregular:true},stats:{},stores}}
  startProvisioning(w,years,'B',90)
  years[0][7].inventory.loss[0]=200
  assert.deepEqual(w.weekly.provision.stores,fit)
  assert.throws(()=>startProvisioning(w,years,'B',90))
  assert.throws(()=>fitProvisioning(years,stores,90))
})

test('New Watch resolves travel and care from hour one, old recordings restart unchanged',()=>{
  const t=Timeline.fresh(freshWatch(78))
  assert.ok(t.origin.dayOne)
  assert.ok(t.current.logisticsStudy.carry && t.current.logisticsStudy.sharing)
  const w=t.current
  for(let n=0;n<36;n++)tick(w)
  assert.equal(energyBalance(w),0)
  const copy=Timeline.restore(JSON.parse(JSON.stringify(t.snapshot())))
  const restart=copy.restart(78).current
  while(restart.time<w.time)tick(restart)
  assert.deepEqual(restart.logisticsStudy,w.logisticsStudy)
  assert.deepEqual(restart.tribes.map(c=>c.diet.stock),w.tribes.map(c=>c.diet.stock))
  assert.equal(Timeline.fresh(watchWorld(78)).restart(78).current.logisticsStudy,undefined)
  assert.equal(freshWatch(12,true).logisticsStudy,undefined)
})

for(const cancel of [false,true])test('A birth during migration stays with the family on '+(cancel?'turnback':'arrival'),()=>{
  const w=freshWatch(10949)
  const [from,to]=w.tribes
  const adult=sex=>w.people.find(p=>p.tribe===from.id && p.sex===sex && w.time-p.born>=18*8760)
  const mother=adult(1),father=adult(0)
  Object.assign(mother,{x:from.x,z:from.z,mate:father.id,due:w.time+1})
  const id=w.people.length
  assert.ok(departFamily(w,[mother],from,to))
  tick(w)
  const child=w.people[id]
  assert.equal(child.parents[0],mother.id)
  assert.equal(child.tribe,from.id)
  assert.ok(child.passage)
  assert.deepEqual(w.passages[0].ids,[mother.id,id])
  const counts=[from.size,to.size]
  if(cancel)to.closed=w.time
  for(const p of [mother,child])Object.assign(p,{x:to.x,z:to.z})
  travelFamilies(w,changeHome,()=>{})
  assert.equal(mother.tribe,cancel?from.id:to.id)
  assert.equal(child.tribe,mother.tribe)
  assert.equal(child.birthCamp,from.id)
  assert.equal(child.passage,undefined)
  assert.deepEqual([from.size,to.size],cancel?counts:[counts[0]-2,counts[1]+2])
  assert.equal(energyBalance(w),0)
})
