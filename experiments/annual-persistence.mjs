// Each process models one island. A year is exactly 8,760 hourly transitions.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {tick, familyStats} from '../src/world.js'
import {annualIsland} from '../src/annualPersistence.js'
import {yearHours} from '../src/species.js'
import {energyBalance} from '../src/nutrition.js'
import {balance, closeKin} from '../src/wolves.js'
import {residual} from '../src/reserves.js'
import {cached} from '../src/seasons.js'
import {mouseCount,mouseKcal} from '../src/woodMice.js'
const [variant,number,limit='200',diagnosticFile,omit]=process.argv.slice(2)
const seed=Number(number),years=Number(limit)
assert.ok(Number.isInteger(seed)&&Number.isInteger(years)&&years>0)
const w=annualIsland(seed,variant)
// Short, matched sensitivity runs. The main four arms never set this flag.
// Apply each change before the first tick with the same opening energy.
if (omit) {
  assert.equal(variant,'seasonal')
  assert.ok(['trips','memory','reserves','storage'].includes(omit))
  w.foraging[omit]=false
  if(omit==='memory') w.foraging.reserves=false // cannot propose an unremembered site
  if(omit==='storage') {
    for (const {diet} of w.tribes) diet.stock.length=3
    for (const cache of w.region.caches) cache.stock.length=3
  }
}
if(variant!=='control') assert.ok(w.persistence)
const start=w.time
assert.equal(yearHours(w),8760)
assert.equal(w.people.length,72)
let wolfEnd=0,humanEnd=0,lastBirth=0,lastLitter=0,pairDays=0,lastPairDay=0
let wolfDays=0,hours=0,days=0
function wolves(){return w.animals.filter(a=>a.kind===7&&!a.dead)}
function pairs(group){
  return group.filter(a=>a.sex&&a.adult(w.time)&&group.some(b=>!b.sex&&a.pack===b.pack&&
    b.adult(w.time)&&a.partner===b.uid&&b.partner===a.uid&&!closeKin(a,b))).length
}
// Optional read-only replay. Keep the final 30 days at hourly precision
// even if the last death occurs between the daily or annual censuses.
const records=[], window=[]
function observe(hour) {
  const b=w.links.wolves,k=w.packs.kills,group=wolves()
  const n=kind=>w.animals.filter(a=>a.kind===kind&&!a.dead).length
  const observation={variant,seed,hour,wolves:group.length,founders:group.filter(a=>!a.parents.length).length,
    adults:group.filter(a=>a.adult(w.time)).length,adultPairs:pairs(group),
    pups:w.wildlife[7].born,yearlings:b.yearlings,starved:b.starved,orphaned:b.orphaned,early:b.early,aged:b.age,
    deer:n(0),boar:n(1),hare:n(2),wolfHours:w.calibration.wolfHours,
    ungulates:k[0]+k[1]+k[3]+k[4]+k[5],hares:k[2],attacks:w.packs.attempts,
    eaten:b.eaten,spent:Math.round(b.spent),milk:Math.round(b.milk),removed:Math.round(b.removed),
    initial:Math.round(b.initial),reserves:Math.round(group.reduce((sum,a)=>sum+(a.kcal??0),0))}
  assert.ok(Math.abs(observation.initial+observation.eaten-observation.spent-observation.removed-observation.reserves)<=2)
  window[hour%721]=observation
  if(hour%8760===0) records.push({...observation,mark:'census'})
  if(wolfEnd) {
    records.push({...window[Math.max(0,hour-720)%721],mark:'beforeLoss'},{...observation,mark:'loss'})
  }
}
function trialMeasures() {
  const f=w.frontier
  if(!f)return {}
  const m=f.mice, v=f.visitors, field=w.fieldwork, meat=w.packs.meat
  if(m) {
    assert.equal(mouseCount(m),m.initial+m.born-m.lost-m.caught)
    assert.equal(m.energy,m.caught*mouseKcal)
    assert.ok(m.pupCaught<=m.caught && m.pupCaught<=m.pupAttempts && m.caught<=m.attempts)
  }
  assert.equal(w.households.stats.arrivals,v?.arrivals??0)
  return {
    ...(w.foraging ? seasonalMeasures() : {}),
    arrivals:v?.arrivals??0,contactWindows:v?.attempts??0,
    newcomerBirths:w.people.filter(p=>p.parents.some(id=>w.people[id]?.external)).length,
    extraTrips:v?.trips??0,intercampTrips:w.links.trips,settled:w.links.settled,crossBirths:w.links.crossBirths,
    sharedKcal:Math.round(f.sharedKcal),mouseStock:m?mouseCount(m):0,miceBorn:m?.born??0,
    miceLost:m?.lost??0,miceCaught:m?.caught??0,mouseEnergy:m?.energy??0,mouseAttempts:m?.attempts??0,
    pupMice:m?.pupCaught??0,pupMouseAttempts:m?.pupAttempts??0,pupHares:f.hareCatches,pupHareAttempts:f.hareAttempts,
    deerBorn:w.wildlife[0].born,boarBorn:w.wildlife[1].born,
    pregnantDeer:f.herdState.initialPregnancies[0],pregnantBoar:f.herdState.initialPregnancies[1],
    youngHuman:f.youngHuman,youngWolf:f.youngWolf,youngHumanKg:f.youngHumanKg,youngWolfKg:f.youngWolfKg,
    humanKillKg:meat.human.created,humanCutKg:meat.human.human,wolfScavengeKg:meat.human.wolf,
    foxScavengeKg:meat.human.fox,humanSpoiledKg:meat.human.spoiled,
    wolfKillKg:meat.wolf.created,wolfEatKg:meat.wolf.wolf,humanScavengeKg:meat.wolf.human,
    wolfSpoiledKg:meat.wolf.spoiled,allDeliveredKg:field.deliveredKg,cutHours:field.cuttingHours,
    dressingHours:f.dressingHours,transitLoss:field.transitLoss,spillKcal:field.spillKcal,
  }
}
function seasonalMeasures() {
  const stats = w.foraging.stats
  const study = { cacheSaved: w.region.saved, cacheRot: w.region.rot, cacheUsed: w.region.retrieved,
    plantDelivered: w.tribes.reduce((n, c) => n + c.diet.delivered[0], 0),
    plantWaste: w.tribes.reduce((n, c) => n + c.diet.waste[0], 0) }
  for (const key of ['starts','workHours','baskets','topUps','plantUnits','rootBaskets','rootUnits',
    'harvestKcal','learned','lessons','childLessons','seasonalVisits','annualVisits','taughtVisits',
    'seasonalMisses','reservesMade','reservesUsed','reservedUnits','reservesExpired']) {
    study[key] = stats[key] ?? 0
    assert.ok(Number.isSafeInteger(study[key]) && study[key] >= 0, key)
  }
  return study
}
function census(year){
  const group=wolves(), b=w.links.wolves,r=w.region
  const living=w.people.filter(p=>!p.died)
  const n=k=>w.animals.filter(a=>a.kind===k&&!a.dead).length
  const food=i=>w.tribes.reduce((sum,c)=>sum+c.diet.eaten[i],0)
  assert.equal(w.time-start,year*8760)
  assert.equal(w.people.length,72+w.counts.births+w.households.stats.arrivals)
  assert.equal(living.length,w.people.length-w.counts.deaths)
  assert.equal(group.length+b.age+b.starved+b.orphaned+b.early,8+w.wildlife[7].born)
  for(const key of Object.keys(w.packs.meat))assert.equal(balance(w,key),0)
  for(const k of [0,1,2]){
    const s=w.wildlife[k]
    assert.equal(n(k),s.initial+s.born-s.hunted-s.lost)
  }
  assert.equal(energyBalance(w),0)
  assert.equal(r.saved,r.rot+r.retrieved+cached(w))
  assert.equal(r.moveDays.reduce((sum,n)=>sum+n,0),r.moves)
  if(w.persistence?.mobility) assert.equal(w.seasonalMoves.moves,r.moves)
  assert.ok(Math.abs(residual(w))<Math.max(0.1,b.spent*1e-9))
  console.log(JSON.stringify({variant,...(omit ? {omit} : {}),seed,year,hour:w.time-start,climate:w.climate.seed,
    people:living.length,camps:new Set(living.map(p=>p.tribe)).size,
    possiblePairs:w.tribes.reduce((sum,c)=>sum+familyStats(w,c.id).pairs,0),
    births:w.counts.births,deaths:w.counts.deaths,hunger:w.people.filter(p=>p.died&&p.reason==='Hunger').length,
    lastBirth,humanEnd,personHours:hours,campDays:days,moves:r.moves,moveKm:r.moveKm,
    spring:r.moveDays[0],summer:r.moveDays[1],autumn:r.moveDays[2],winter:r.moveDays[3],
    plants:food(0),meat:food(1),fish:food(2),hunts:w.counts.hunts,
    wolves:group.length,adultPairs:pairs(group),packs:new Set(group.map(a=>a.pack)).size,
    wolfEnd,wolfDays,pairDays,lastPairDay,lastLitter,pups:w.wildlife[7].born,litters:w.packs.litters,
    yearlings:b.yearlings,starved:b.starved,orphaned:b.orphaned,early:b.early,aged:b.age,
    wolvesKcal:b.eaten,wolfKills:w.packs.kills.reduce((a,b)=>a+b,0),attempts:w.packs.attempts,
    deer:n(0),boar:n(1),hare:n(2),...trialMeasures()}))
}
census(0)
if(diagnosticFile)observe(0)
let lastLost=0
for(let h=1;h<=years*8760;h++){
  hours+=w.people.length-w.counts.deaths
  const born=w.counts.births,litter=w.packs.litters
  tick(w)
  if(born!==w.counts.births)lastBirth=h
  if(litter!==w.packs.litters)lastLitter=h
  if(!humanEnd&&w.people.length===w.counts.deaths)humanEnd=h
  if(!wolfEnd&&w.wildlife[7].lost!==lastLost){
    lastLost=w.wildlife[7].lost
    if(!wolves().length)wolfEnd=h
  }
  if(diagnosticFile && (!wolfEnd || h===wolfEnd))observe(h)
  if(h%24===0){
    days+=w.tribes.filter(c=>c.size).length
    if(!wolfEnd){
      const group=wolves()
      wolfDays+=group.length
      if(pairs(group)){pairDays++;lastPairDay=h/24}
    }
  }
  if(h%8760===0)census(h/8760)
}
if(diagnosticFile) writeFileSync(diagnosticFile,JSON.stringify(records)+'\n')
