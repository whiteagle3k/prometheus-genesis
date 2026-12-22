// Follow-up to the early deer and human declines. This is a separate,
// short factorial on the same islands. No branching from a later census.
import assert from 'node:assert/strict'
import { annualIsland, studySeeds } from '../src/annualPersistence.js'
import { tick } from '../src/world.js'
import { energyBalance } from '../src/nutrition.js'
import { balance } from '../src/wolves.js'
import { residual } from '../src/reserves.js'

const [arm, ...list] = process.argv.slice(2)
const seeds = list.length ? list.map(Number) : studySeeds
assert.ok(['combined','neither','calendar','rates','closed'].includes(arm))
for(const seed of seeds) {
  assert.ok(studySeeds.includes(seed))
  const w = annualIsland(seed, arm==='combined' ? arm : 'closed')
  if(w.frontier && arm!=='closed') w.frontier.diet = arm==='neither' ? false : arm
  assert.equal(w.yearDays,365)
  const start = w.time
  for(let year=1;year<=3;year++) {
    for(let i=0;i<8760;i++) tick(w)
    assert.equal(w.time-start, year*8760)
    assert.equal(energyBalance(w),0)
    assert.ok(Math.abs(residual(w))<0.1)
    for(const key of Object.keys(w.packs.meat))assert.equal(balance(w,key),0)
    const n = kind=>w.animals.filter(a=>!a.dead && a.kind===kind).length
    const food = i=>w.tribes.reduce((sum,c)=>sum+c.diet.eaten[i],0)
    const people = w.people.length-w.counts.deaths
    const row = {arm,seed,year,climate:w.climate.seed,people,births:w.counts.births,
      hunger:w.people.filter(p=>p.died && p.reason==='Hunger').length,
      plants:food(0),meat:food(1),fish:food(2),hunts:w.counts.hunts,
      wolves:n(7),wolfHours:w.calibration.wolfHours,
      ungulateKills:[0,1,3,4,5].reduce((s,k)=>s+w.packs.kills[k],0),
      humanKillKg:w.packs.meat.human.created,humanCutKg:w.packs.meat.human.human,
      humanSpoiledKg:w.packs.meat.human.spoiled,allDeliveredKg:w.fieldwork.deliveredKg}
    for(const [k,name] of ['deer','boar'].entries()){
      const {initial,born,hunted,lost} = w.wildlife[k]
      assert.equal(n(k),initial+born-hunted-lost)
      row[name]=n(k)
      row[name+'Born']=born
      row[name+'Hunted']=hunted
      row[name+'Wolves']=w.packs.kills[k]
      row[name+'Other']=lost-w.packs.kills[k]
      assert.ok(row[name+'Other']>=0)
    }
    console.log(JSON.stringify(row))
  }
}
