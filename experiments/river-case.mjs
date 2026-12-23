// Matched replay of the specific death from thirst during recovery in year one.
// Run from the project root and redirect stdout to docs/resilience-trials/river-case.json.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { annualIsland } from '../src/annualPersistence.js'
import { tick } from '../src/world.js'
import { hydrate } from '../src/resources.js'
import { dist, clearPath, water } from '../src/island.js'

const seed=2089,variant='resilientCold',id=36
const fork=8647
const w=process.argv[2] ? hydrate(JSON.parse(readFileSync(process.argv[2],'utf8'))) :
  annualIsland(seed,variant,{deepRest:true})
const hour=world=>world.time-8
while(hour(w)<fork)tick(w)
assert.equal(hour(w),fork)
assert.equal(w.people[id].awakeHours,47)
const round=n=>+n.toFixed(3)
function state(world) {
  const p=world.people[id],c=world.tribes[p.tribe]
  const km=world.region.km
  const nearest=water.filter(b=>clearPath(p,b)).sort((a,b)=>dist(p,a)-dist(p,b))[0]
  return {hour:hour(world),clock:world.time%24,action:p.action,reason:p.reason,
    hp:round(p.hp),hunger:round(p.hunger),thirst:round(p.thirst),
    stamina:round(p.stamina),awake:p.awakeHours,owed:p.recoveryLeft??0,
    kmToCamp:round(km*dist(p,c)),kmToVisibleBank:nearest?round(km*dist(p,nearest)):null,
    hearthWater:c.water,hearthFood:c.food,flask:p.flask??0,load:p.load,cargo:p.cargo}
}
function observe(branch) {
  const series=[state(branch)]
  const p=branch.people[id]
  while(hour(branch)<8760 && !p.died) {
    tick(branch)
    const s=state(branch)
    if(s.hour<=fork+30 || p.died || s.hour===8760)series.push(s)
  }
  return series
}
const after=hydrate(structuredClone(w))
after.riverCare=true
const before=observe(w),revised=observe(after)
assert.deepEqual(before[0],revised[0])
assert.equal(before.at(-1).hour,8662)
assert.equal(before.at(-1).reason,'Thirst')
assert.ok(revised.some(s=>s.action==='drink' && s.thirst===0 && s.hour<8662))
assert.ok(revised.some(s=>s.hour===8662 && s.hp>0))
assert.ok(revised.some(s=>s.hour===8650 && s.thirst===0 && s.kmToVisibleBank===0))
assert.ok(revised.some(s=>s.hour===8663 && s.owed===0))
assert.equal(revised.at(-1).reason,'Hunger')
console.log(JSON.stringify({seed,variant,id,name:w.people[id].name,
  note:'Same history through hour 8647. Only the new branch enables emergency water access. Hours since opening at 08:00. Distances are straight lines. Bank distance requires a walkable line, regardless of light. Health is clamped to zero at death.',
  before,revised},null,2))
