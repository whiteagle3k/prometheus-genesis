// Observe the week before each incident in a deterministic replay. No
// telemetry, map or counter is made visible to the residents.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {rangeTrial} from '../src/annualPersistence.js'
import {plantKcal,totalKcal,energyBalance} from '../src/nutrition.js'
import {dist,gridFor,clearPath,bounds} from '../src/island.js'
import {layoutFor} from '../src/earth.js'
import {tick} from '../src/world.js'
import {huntable} from '../src/annual.js'
import {planBasket} from '../src/gathering.js'
import {tripRate} from '../src/access.js'
import {distances} from './range-land.mjs'

const [out,arm,id]=process.argv.slice(2)
const seed=Number(id),file=join(out,arm+'-'+seed)
const w=rangeTrial(seed,arm),start=w.time
const incidents=JSON.parse(readFileSync(file+(arm==='Q'?'.loss':'.peers'),'utf8'))
const grid=gridFor(layoutFor(w.setup))
const index=a=>Math.round(a.x)+bounds.x+(Math.round(a.z)+bounds.z)*(2*bounds.x+1)
const rows=[],week=168,checks=new Map()
for(const x of incidents){
  assert.ok(x.elapsed>week)
  for(let t=x.elapsed-week;t<x.elapsed;t++){
    if(!checks.has(t))checks.set(t,new Map())
    if(!checks.get(t).has(x.camp))checks.get(t).set(x.camp,[])
    checks.get(t).get(x.camp).push(x.person)
  }
}
function stores(c){
  const cache=w.region.caches.find(s=>s.owner===c.id && s.x===c.x && s.z===c.z)
  return totalKcal(c.diet.stock)+(cache?totalKcal(cache.stock):0)
}
const initial=new Map(),history=new Map()
function finances(c){
  return [c.diet.expense,totalKcal(c.diet.eaten),...c.diet.delivered,c.ledger.attempts,c.ledger.kills]
}
function stockNear(c){
  const d=distances(grid,[c],w.region.km)
  const inRange=a=>d[index(a)]<=4
  const stock=w.groves.filter(g=>g.available>0&&inRange(g))
  const plants=stock.reduce((v,g)=>v+Math.round(g.available*plantKcal(g.kind,c.diet)),0)
  const game=w.animals.filter(a=>huntable(w,a)&&inRange(a))
  return {patches:stock.length,plants,game:game.length,soloGame:game.filter(a=>a.profile.party===1).length}
}
function observe(id,people){
  const c=w.tribes[id]
  const workers=w.people.filter(a=>!a.died && a.tribe===id && w.time-a.born>=12*8760)
  const tasks=name=>workers.filter(a=>a.action===name).length
  const nearby=workers.filter(a=>dist(a,c)<=6).length
  const amounts={emptyHours:+!stores(c),gather:tasks('forage'),hunt:tasks('hunt'),fish:tasks('fish'),
    butcher:tasks('butcher'),walkHome:tasks('home'),noWorkerHours:+!nearby,movingHours:+!!c.relocation}
  if(w.time%24===12){
    const game=w.animals.filter(a=>huntable(w,a))
    const plants=w.groves.filter(g=>g.available>0)
    const visibility=p=>p.body?.day??10
    const sees=(p,g)=>dist(p,g)<visibility(p)&&clearPath(p,g)
    amounts.gameNoons=+workers.some(p=>game.some(a=>sees(p,a)))
    amounts.visibleNoons=+workers.some(p=>plants.some(g=>sees(p,g)))
    amounts.feasibleNoons=+workers.some(p=>!p.load && p.energy>=18 && p.thirst<=75 && !(p.wound>w.time) &&
      plants.some(g=>{
        if(!sees(p,g))return false
        const plan=planBasket(w,p,c,g)
        return plan && tripRate(w,p,c,g,plan.units*plan.kcal,plan.hours)>0
      }))
  }
  for(const person of people){
    if(!initial.has(person)){
      initial.set(person,finances(c))
      const opening=stockNear(c)
      history.set(person,{startPlants:opening.plants,startGame:opening.game,startWorkers:workers.length})
    }
    const acc=history.get(person)
    for(const [k,v] of Object.entries(amounts))acc[k]=(acc[k]??0)+v
  }
}
w.onLoss=(p,c)=>{
  if(p.reason!=='Hunger')return
  const x=incidents[rows.length]
  assert.deepEqual([p.id,c.id,w.time-start],[x.person,x.camp,x.elapsed])
  const workersLeft=w.people.filter(a=>!a.died && a.hp>0 && a.tribe===c.id && w.time-a.born>=12*8760).length
  const [expense,eaten,plantsIn,meatIn,fishIn,attempts,kills]=finances(c).map((v,i)=>v-initial.get(p.id)[i])
  const h=history.get(p.id)
  assert.ok(h.feasibleNoons>=0 && h.feasibleNoons<=7)
  rows.push({arm,seed,elapsed:x.elapsed,camp:c.id,person:p.id,size:c.size,localKcal:stores(c),
    ...stockNear(c),expense,eaten,plantsIn,meatIn,fishIn,...h,workersLeft,attempts,kills})
}
while(rows.length<incidents.length){
  const t=w.time-start
  assert.ok(t<incidents.at(-1).elapsed)
  const groups=checks.get(t)
  if(groups)for(const [id,people] of groups)observe(id,people)
  tick(w)
}
assert.equal(energyBalance(w),0)
writeFileSync(file+'.field',JSON.stringify(rows),{flag:'wx'})
