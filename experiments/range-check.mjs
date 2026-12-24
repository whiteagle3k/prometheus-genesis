// Two short incident reconstructions. The clock starts on day 1 at 08:00.
// The observation windows below use elapsed hours, not calendar midnights.
import assert from 'node:assert/strict'
import {rangeTrial} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {dist} from '../src/island.js'
import {totalKcal,energyBalance} from '../src/nutrition.js'

const a=rangeTrial(4943,'A')
let empty=0
for(let h=1;h<=9328;h++){
  tick(a)
  if(h>9328-168 && totalKcal(a.tribes[a.people[73].tribe].diet.stock)===0)empty++
}
const child=a.people[73]
assert.equal(child.reason,'Hunger')
assert.equal(child.died,a.time)
assert.equal(empty,163)
assert.equal(totalKcal(a.tribes[child.tribe].diet.stock),24619)
assert.equal(energyBalance(a),0)
console.log('A · seed 4943 · person 73 · 163 empty pantry hours in the last week')

for(const arm of ['B','E','Q']){
  const w=rangeTrial(4943,arm),c=w.tribes[1]
  let attempts=0
  for(let h=0;h<370*24;h++)tick(w)
  const start=totalKcal(c.diet.delivered)
  for(let i=0;i<24;i++){
    tick(w)
    const t=w.time%24
    if(t>=7&&t<=19)attempts+=w.people.filter(p=>!p.died && p.tribe===1 && w.time-p.born>14*8760 && p.action==='forage').length
  }
  const brought=totalKcal(c.diet.delivered)-start
  const nearby=w.groves.filter(g=>dist(c,g)<12).reduce((n,g)=>n+g.available,0)
  assert.equal(energyBalance(w),0)
  if(arm==='B'){
    assert.equal(attempts,83)
    assert.equal(brought,0)
    assert.equal(nearby,83)
  }
  console.log(arm,{attempts,brought,nearby,people:c.size,hunger:w.people.filter(p=>p.reason==='Hunger').length})
}

// The sole Q incident with food at the current hearth.
const q=rangeTrial(13883,'Q')
let pantryHours=0,motherHours=0,milkHours=0,helperHours=0,nurseHours=0
const camp=q.tribes[1]
let firstWeek
for(let h=1;h<=52627;h++){
  tick(q)
  if(h===19136-168)firstWeek={...camp.ledger}
  if(h===19136){
    assert.equal(q.people[36].died,q.time)
    console.log('Camp 1 · hunt ledger during the week before the first loss',
      camp.ledger.attempts-firstWeek.attempts,camp.ledger.kills-firstWeek.kills)
  }
  if(h===19711){
    assert.equal(q.people[17].died,q.time)
    const ages=q.people.filter(p=>p.tribe===1 && !p.died).map(p=>Math.floor((q.time-p.born)/8760))
    assert.equal(ages.length,6)
    assert.ok(ages.every(age=>age<12))
    console.log('Camp 1 · ages after the last adult died',ages)
  }
  if(h<=52627-168)continue
  const p=q.people[95],c=q.tribes[p.tribe],m=q.people[p.parents[0]]
  if(totalKcal(c.diet.stock))pantryHours++
  if(m && !m.died && m.hp>0 && dist(m,p)<=5)motherHours++
  const helpers=q.people.filter(a=>a!==m && a.sex && !a.died && a.hp>0 && a.tribe===p.tribe && a.lactatingUntil>q.time && a.hunger<70 && !a.raiding)
  if(helpers.length)helperHours++
  if(helpers.some(a=>dist(a,p)<=3))nurseHours++
  if(p.hunger<85)milkHours++
}
const infant=q.people[95],mother=q.people[infant.parents[0]]
assert.equal(infant.died,q.time)
assert.equal(infant.reason,'Hunger')
assert.equal(energyBalance(q),0)
console.log({pantryHours,motherHours,helperHours,nurseHours,hoursBelow85:milkHours,
  motherDied:mother?.died,motherCause:mother?.reason,infantDied:infant.died,infantBorn:infant.born})
