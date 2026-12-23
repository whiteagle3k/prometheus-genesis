import test from 'node:test'
import assert from 'node:assert/strict'
import { updateOutlook, dailyDemand, forecast, onSiteDays, riskDays } from '../src/foodOutlook.js'
import { DAY } from '../src/species.js'
import { dayFood } from '../src/nutrition.js'
import { gatherNeed } from '../src/seasons.js'

function setup() {
  const c={id:1,size:2,x:0,z:0,diet:{expense:0,delivered:[0,0,0],stock:[9600,0,0]}}
  const w={time:5,yearDays:365,tribes:[c],region:{caches:[]},resilience:{stats:{},planning:true}}
  updateOutlook(w)
  function day(ratio=1) {
    w.time+=DAY
    c.diet.expense+=2*dayFood
    c.diet.delivered[1]+=ratio*2*dayFood
    updateOutlook(w)
  }
  return {w,c,day}
}
test('Only owned food at the current hearth is available to the forecast',()=>{
  const {w,c}=setup()
  w.region.caches.push({owner:1,x:1,z:0,stock:[9600,0,0]},{owner:2,x:0,z:0,stock:[9600,0,0]})
  assert.equal(onSiteDays(w,c),2)
  w.region.caches.push({owner:1,x:0,z:0,stock:[0,4800,0]})
  assert.equal(dailyDemand(c),4800)
  assert.equal(onSiteDays(w,c),3)
  assert.equal(forecast(w,c),2)
  assert.equal(riskDays(w,c),3)
})
test('Shortfalls increase gathering pressure without creating food, peeking at weather or counting a day twice',()=>{
  const {w,c,day}=setup()
  Object.defineProperty(w,'weather',{get(){throw Error('Weather not yet observed')}})
  day(0)
  assert.equal(c.outlook.warning,true)
  assert.equal(gatherNeed(w,c,0),1.08)
  assert.ok(Math.abs(riskDays(w,c)-0.6)<1e-8)
  const before=JSON.stringify(c)
  updateOutlook(w)
  assert.equal(JSON.stringify(c),before)
  assert.equal(w.resilience.stats.warningDays,1)
  assert.deepEqual(c.diet.stock,[9600,0,0])
  for(let n=0;n<10;n++) day(1.5)
  assert.equal(c.outlook.warning,false)
  assert.equal(c.outlook.gap,0)
})
test('A complete poor March influences the following February only when March enters the seven-day outlook',()=>{
  const {w,c,day}=setup()
  for(let n=0;n<30;n++) day(0)
  assert.equal(c.outlook.observations[3],undefined)
  day(0)
  assert.equal(c.outlook.observations[3],0)
  while(w.time<357*DAY)day()
  assert.ok(c.outlook.gap<0.01)
  assert.equal(w.resilience.stats.memoryWarnings,undefined)
  day()
  assert.ok(Math.abs(c.outlook.gap-2.8)<1e-6)
  assert.equal(w.resilience.stats.memoryWarnings,1)
  assert.equal(riskDays(w,c),0)
})
test('A partial month under 14 recorded days leaves no seasonal prior',()=>{
  const {w,c,day}=setup()
  w.time+=25*DAY
  delete c.outlook
  updateOutlook(w)
  for(let n=0;n<7;n++)day(0)
  assert.equal(c.outlook.observations[3],undefined)
})
