// Two under-six-month hunger deaths on 3701 in the archived AB control.
// Fork once at the earlier birth, compare both families through 90 further days.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {rangeTrial} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {energyBalance} from '../src/nutrition.js'
import {residual} from '../src/reserves.js'
const island=rangeTrial(3701,'AB')
const pairs=[[72,53,8681],[73,51,8648]]
while(island.time<6738)tick(island)
assert.equal(island.people[72].born,6738)
const initial=JSON.stringify(island)
const rows=['branch,hour,child,mother,childAlive,motherAlive,milk,allDonorsCost,motherNursingCost,motherMilkReserve,childHunger,motherHunger,childReserve,motherReserve,childHp,motherHp']
for(const branch of ['AB','milkFromBirth']){
  const w=JSON.parse(initial)
  if(branch==='milkFromBirth')w.milkStress={hours:0}
  const intake=new Map()
  w.onIntake=(p,n,type)=>{
    if(type==='nursing'||type==='milk')intake.set(p.id,(intake.get(p.id)??0)+n)
  }
  while(w.time<8681+90*24){
    intake.clear()
    tick(w)
    for(const [id,mother] of pairs){
      const p=w.people[id],m=w.people[mother]
      if(!p)continue
      assert.equal(p.parents[0],mother)
      const milk=intake.get(id)??0
      rows.push([branch,w.time,id,mother,+!p.died,+!m.died,milk,milk/.8,intake.get(mother)??0,
        m.reserveMilkAt===w.time?m.reserveMilkCost:0,...['hunger','reserve','hp'].flatMap(k=>
          [p,m].map(q=>q.died&&q.died!==w.time?'':q[k]))].join(','))
    }
  }
  assert.equal(energyBalance(w),0)
  assert.ok(Math.abs(residual(w))<.01)
  for(const [id,mother,end] of pairs){
    if(branch==='AB')assert.equal(w.people[id].died,end)
    console.log(branch,id,w.people[id].died,mother,w.people[mother].died)
  }
}
writeFileSync(join(process.argv[2],'families.csv'),rows.join('\n')+'\n')
