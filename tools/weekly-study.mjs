import {generationAudit} from './generation-audit.mjs'
import {studySite} from './validation-islands.mjs'
import {startScale} from '../web/weeklyScale.mjs'
import {scaleAudit} from './scaleAudit.mjs'
import {beginLogistics} from '../web/weeklyLogistics.mjs'
import {calibrate,demographicCensus} from '../web/weeklyCalibration.mjs'
// Alternate starting point for the projection: the actual end of the first or second
// Watch year. The hourly checkpoint is private intermediate data.
import {configurePanel} from '../web/frontier.mjs'
import {weeklyAudit} from './weekly-audit.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {watchWorld,mainlandWatch} from '../src/annualPersistence.js'
import {age,inside,fertile} from '../web/weeklyFamilies.mjs'
import {enableWeekly} from '../web/weekly.mjs'
import {simplify,project,newborn} from '../web/seasonal.mjs'
import {restoreRiver} from '../web/seasonalRiver.mjs'
import {participants} from '../web/participants.mjs'


const [index,kind,arm,file,end='200',trial]=process.argv.slice(2)
const panel=trial!=null
const legacy=!panel && arm==='A'
if(panel)assert.ok(arm==='B' && ['A','B','C','D','E','F','G'].includes(trial))
const mainland=kind==='m'
const {seed,island}=studySite(index,mainland)
assert.ok(['i','m'].includes(kind) && (mainland?['A','B','C']:['A','B','D']).includes(arm))
const world=JSON.parse(readFileSync(file,'utf8'))
const base=(world.time-8)/8760
assert.equal(world.origin,seed)
assert.equal(world.setup.geo==='earth',mainland)
assert.ok((base===1 || base===2) && world.campNetwork && world.riverAccess && world.riverRecovery)
const experiment=process.env.EVOSIM_WEEKLY_STUDY
if(experiment){
  assert.ok(['A','B','C','D','E','F','G','H','J'].includes(experiment))
  assert.equal(process.env.EVOSIM_ROUTE_PANEL,'B')
}
// Check a held-out year with the same boundary as the hourly reference.
// The 198-year projection retains the established finite regional network.
const supply=process.env.EVOSIM_SUPPLY
if(supply){
  assert.ok(base===2 && experiment==='J' && ['A','B','C','D','E','F'].includes(supply))
  assert.equal(world.logisticsStudy?.sharing,({B:true,C:false,D:true,F:true})[supply])
  assert.equal(!!world.logisticsStudy?.carry,supply==='F')
}
const validateSupply=process.env.EVOSIM_VALIDATE_SUPPLY==='1'
if(validateSupply)assert.ok(supply==='B' && +end===3 && trial==='B')
const scale=process.env.EVOSIM_SCALE
if(scale){
  assert.ok(['A','B','L','S','R','M'].includes(scale) && supply==='B')
  assert.equal(!!world.logisticsStudy.mobility,scale==='M')
}
const closed=experiment && (base===1 || validateSupply)
const source=mainland && !closed && arm==='B'?watchWorld((seed^0x769631ac)>>>0):null
const update=panel && !['A','G'].includes(trial)
const expanded=mainland && !closed && update && trial!=='C'
if(panel)assert.equal(!!world.reliefStudy,!['A','F'].includes(trial))
const extra=expanded?[0x653329c,0x14e4afa,0x37591a83].map(s=>watchWorld((seed^s)>>>0)):[]
const initial=simplify(mainland?mainlandWatch(seed):island(false),true)
const w=simplify(world,true,true)
restoreRiver(w)
// Preserve the habitat baseline and re-pair the random stream for the
// projection. Keep the actual animal abundance and inheritance stream.
w.baseline=initial.baseline
w.seed=initial.seed
w.quarter=4*base
w.river.grams=world.foodAccess.fishGrams
const roster=w.people
// One-hour action cues expire at the handoff. Preserve utility state and
// experience, but do not repeat an alarm or hunt for the next 199 years.
for(const p of roster){
  p.action=null
  if(p.agent)p.agent.action=null
  p.hunting=p.pursuit=p.migrating=null
}
for(const r of w.fish)if(r.agent)delete r.agent.source
w.people=roster.filter(p=>!p.died)
const losses=roster.filter(p=>p.died)
for(const p of losses)w.lineage[p.id][4]=p.died
for(const p of w.people){
  if(p.due)p.nextBirth=Infinity
  else if(p.nextChild>w.time)p.nextBirth=4*base+Math.ceil((p.nextChild-w.time)/2190)
}
const {births,deaths}=world.counts
assert.equal(losses.length,deaths)
const arrivals=roster.length-72-births
assert.ok(arrivals>=0)
Object.assign(w.counts,{births,deaths,hungerDeaths:losses.filter(p=>p.reason==='Hunger').length})
const stock=g=>{
  const rs=w.fish.filter(r=>!!r.grayling===g)
  const occupied=rs.filter(r=>r.available || r.eggs || r.young.some(Boolean))
  return [rs.reduce((s,r)=>s+r.available,0),rs.length-occupied.length,
    new Set(rs.map(r=>r.river)).size-new Set(occupied.map(r=>r.river)).size]
}

const annual=[],events=[],seasons=[]
if(!legacy)enableWeekly(w,roster,source)
if(arm==='D')w.weekly.allowCousins=true
if(update)configurePanel(w,{extra,adaptive:trial!=='D',gatherings:trial!=='E'})
const routes=process.env.EVOSIM_ROUTE_PANEL
if(routes){
  assert.ok(['A','B','C','D','E','F'].includes(routes) && panel)
  assert.equal(!!world.routeStudy,'BCD'.includes(routes))
  assert.equal(trial,'DF'.includes(routes)?'C':'B')
  if(expanded && 'BE'.includes(routes))w.weekly.panel.selective=true
  w.weekly.panel.recordReasons=true
  const stats=w.weekly.stats
  Object.assign(stats,{infantHunger:0,toddlerHunger:0,childHunger:0,adultHunger:0})
  w.onHungerLoss=p=>{
    if(!inside(w,p))return
    const a=age(w,p)
    stats[a<1?'infantHunger':a<3?'toddlerHunger':a<18?'childHunger':'adultHunger']++
  }
}
const budget={personDays:0,daysShort:0,plant:0,game:0,fish:0,demand:0}
if(experiment){
  if(experiment==='G')w.river.noTake=true
  else if(experiment!=='A')calibrate(w,experiment,JSON.parse(readFileSync(file+'.days')))
  if('HJ'.includes(experiment) && world.counts.hunts){
    const landed=world.tribes.reduce((s,c)=>s+c.diet.delivered[1],0)
    w.weekly.calibration.perKill=landed/world.counts.hunts
    w.weekly.stats.observedPerKill=w.weekly.calibration.perKill
  }
  if(supply && 'BCEF'.includes(supply)){
    const ledger=JSON.parse(readFileSync(file+'.observations')).supply.year
    beginLogistics(w,ledger,supply!=='C')
  }
  w.onWeek=r=>{
    if(r.c.outside)return
    budget.personDays+=r.span*r.band.length
    if(r.balance<0)budget.daysShort+=r.span*r.band.length
    budget.game+=r.game*r.span*2400
    budget.plant+=((r.grossLand??r.production)-r.game*r.span)*2400
    budget.fish+=r.fish*2400
    budget.demand+=r.span*r.need*2400
  }
}
if(scale && scale!=='A')startScale(w,JSON.parse(readFileSync(file+'.days')),scale==='M'?'B':scale)
const generation=process.env.EVOSIM_GENERATION
if(generation)assert.ok(scale==='B' && world.setup.geo===(mainland?'earth':studySite(index,false).layout))
const observe=generation ? generationAudit(w,world,JSON.parse(readFileSync(file+'.days')),generation,+end,closed)
  : scale && closed ? scaleAudit(w,scale) : null
const audit=!routes && panel && ['A','B'].includes(trial) && base===2?weeklyAudit(w,file):undefined
w.onCrossing=e=>events.push(e)
const backend=participants({...process.env,EVOSIM_ENTITIES:'native'})
try{
  for(let y=base;y<=+end;y++){
    if(y>base)for(let q=0;q<4;q++){
      await project(w,w.setup,backend)
      observe?.finish()
      if(closed)seasons.push({end:(w.time-8)/24-base*365,people:w.people.length,
        hunger:w.counts.hungerDeaths-annual[0].hungerDeaths,...budget})
      if(legacy && y===base+1)for(const m of w.people.slice())if(m.due && m.due<=w.time){
        newborn(w,m,roster[m.mate])
        m.due=null
      }
    }
    const s=w.weekly?.stats??{}
    const residents=w.people.filter(p=>inside(w,p))
    const row={year:y,people:residents.length,births:w.counts.births-(s.externalBirths??0),
      arrivals:arrivals+(s.arrivals??0),departures:s.departures??0,deaths:w.counts.deaths-(s.externalDeaths??0),
      hungerDeaths:w.counts.hungerDeaths-(s.externalHunger??0),outside:w.people.length-residents.length,
      externalBirths:s.externalBirths??0,externalDeaths:s.externalDeaths??0,
      kg:w.river.grams/1000,trout:stock(false)[0],grayling:stock(true)[0],
      troutLostRivers:stock(false)[2],graylingLostRivers:stock(true)[2],
      camps:new Set(residents.map(p=>p.tribe)).size,children:residents.filter(p=>age(w,p)<18).length}
    assert.equal(w.time,8+y*8760)
    assert.equal(row.people,72+row.births+row.arrivals-row.departures-row.deaths)
    assert.equal(row.outside,(w.weekly?.externalFounders??0)+row.externalBirths-row.externalDeaths+row.departures-(s.arrivals??0))
    assert.ok(Math.abs(w.social.stats.sent-w.social.stats.received)<1e-6)
    if(panel)Object.assign(row,{settled:new Set(w.people.filter(p=>!inside(w,p)).map(p=>p.tribe)).size,
      exteriorSites:w.camps.filter(c=>c.outside).length,founders:w.weekly.externalFounders??0})
    if(experiment)Object.assign(row,demographicCensus(w,residents))
    if(generation){
      const partners=new Map(residents.map(p=>[p.id,p]))
      row.pairs=residents.filter(p=>{
        const f=partners.get(p.partner)
        return p.sex && f && f.partner===p.id && f.tribe===p.tribe && fertile(w,p) && fertile(w,f)
      }).length
    }
    annual.push(row)
  }
  if(audit)assert.equal(audit.length,w.counts.hungerDeaths-annual[0].hungerDeaths)
  if(w.weekly?.logistics){
    const stats=w.weekly.stats
    stats.pending=w.camps.reduce((s,c)=>s+(c.inTransit?.amount??0),0)
    assert.ok(Math.abs(stats.deferred-stats.arrived-stats.abandonedLoads-stats.pending)<1e-5)
    assert.ok(Math.abs(stats.reliefGiven-stats.reliefReceived)<1e-6)
  }
  console.log(JSON.stringify({seed,kind,scale,generation,periods:observe?.periods,check:observe?.report,arm:supply??experiment??routes??trial??arm,annual,events:experiment?undefined:events,budget:experiment?budget:undefined,seasons:closed?seasons:undefined,audit,early:world.reliefStudy,stats:{...w.social.stats,...w.weekly?.stats}}))
}finally{await backend.close()}
