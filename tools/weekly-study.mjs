import {pathToFileURL} from 'node:url'
import {observeKin} from './kin-observer.mjs'
import {startLandscape,habitatCensus} from '../web/settlement.mjs'
import {startCorridor} from '../web/corridor.mjs'
import {startRange,rangeSnapshot} from '../web/rangeStudy.mjs'
import {startClock,checkClock} from '../web/clock.mjs'
import {observeClock} from './clock-audit.mjs'
import {campHabitat} from '../web/seasonalAccess.mjs'
import {habitat,occupiedExposure} from '../web/catchment.mjs'
import {reliefState} from '../web/relief.mjs'
import {fieldLoss} from './field-loss.mjs'
import {startField} from '../web/fieldDiet.mjs'
import {startProvisioning} from '../web/provisioningStudy.mjs'
import {activate} from '../src/island.js'
import {layoutFor} from '../src/earth.js'
import {startDaily} from '../web/dailyFood.mjs'
import {openStrait,crossing} from '../web/islandContact.mjs'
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


const kinArm=process.env.EVOSIM_KIN_STUDY
const paired=kinArm==='C' || kinArm==='D'
const cadence=process.env.EVOSIM_CADENCE
const provisioning=process.env.EVOSIM_PROVISIONING
const fieldArm=process.env.EVOSIM_FIELD_ARM
const networkArm=process.env.EVOSIM_NETWORK_ARM
if(networkArm)assert.ok(fieldArm==='B' && ['A','C','B','D','E'].includes(networkArm))
if(fieldArm)assert.equal(provisioning,'B')
export async function* study(index,kind,arm,file,end='200',trial,other,founders,regional=false){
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
  assert.equal(!!world.logisticsStudy?.carry,supply==='F' || !!provisioning)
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
if(founders){
  assert.ok(mainland===regional && !kinArm && !paired && base===2 && !closed)
  w.people=founders(w,initial)
  w.lineage=w.people.map(p=>[p.id,p.born,p.parents,p.tribe])
  activate(layoutFor(w.setup))
}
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
const {births,deaths}=founders?{births:0,deaths:0}:world.counts
assert.equal(losses.length,deaths)
const arrivals=founders?0:roster.length-72-births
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
// Preserve published continuations, including the missing maternal
// history of the six late camps. F isolates the corrected handoff.
if(update)configurePanel(w,{extra,adaptive:trial!=='D',gatherings:trial!=='E',
  legacyBirths:!['F','V','I','J','R'].includes(process.env.EVOSIM_FIELD_FACTOR)})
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
if(cadence){
  assert.ok(['A','T','B','C'].includes(cadence) && generation==='F')
  if(cadence!=='A')startDaily(w,JSON.parse(readFileSync(file+'.days')),cadence!=='T')
  if(cadence==='C' || paired)openStrait(w,other)
}
if(provisioning){
  assert.ok(cadence==='B' && world.logisticsStudy.dayOne && /\.2$/.test(file))
  const histories=[file.slice(0,-1)+'1',file].map(f=>JSON.parse(readFileSync(f+'.days')))
  assert.ok(histories.every(h=>h.every(d=>d.seed===seed && d.care)))
  startProvisioning(w,histories,provisioning,world.households.stores?90:60)
  if(fieldArm){
    assert.ok(world.logisticsStudy.birthsInTransit)
    // Cross the visit policy with the two food policies on the islands.
    const extra={V:'A',L:'B'}[fieldArm]
    if(extra)assert.ok(!mainland && !closed && +end===200)
    startField(w,world,histories,extra??fieldArm)
    if(extra)w.weekly.field.extraVisits=fieldArm==='V'
    if(networkArm && networkArm!=='A'){
      w.weekly.catchment=habitat(w,world,histories)
      if(networkArm!=='C')w.weekly.reunion={spring:0,early:0}
      if(networkArm==='B' || networkArm==='E')w.weekly.relief=reliefState(w.origin)
      if(networkArm==='E'){
        const sites=[]
        for(const [i,t] of world.tribes.entries()){
          const seen=occupiedExposure(histories,i)
          const c=w.camps[i]
          const before=c.potential
          c.potential=campHabitat(world,t,seen).potential
          sites.push({days:seen.days,before,after:c.potential})
        }
        w.weekly.reunion.sites=sites
        w.weekly.reunion.deferred=0
      }
    }
  }
}
const clockArm=process.env.EVOSIM_CLOCK_ARM
if(clockArm){
  assert.ok(networkArm==='E' && world.demography && world.resilience?.physiology && closed && +end===3)
  startClock(w,clockArm)
}
const rangeArm=process.env.EVOSIM_RANGE_ARM
let trialRange
if(rangeArm){
  assert.ok(networkArm==='E' && !clockArm && world.demography && world.resilience?.physiology && base===2)
  trialRange=startRange(w,rangeArm,Number(process.env.EVOSIM_REPLICATE))
}
const clockAudit=clockArm?observeClock(w):undefined
const detail=process.env.EVOSIM_NETWORK_AUDIT==='1' && closed && ['B','E'].includes(networkArm)?[]:undefined
const lossTrace=process.env.EVOSIM_FIELD_TRACE==='1' && closed && fieldArm ? fieldLoss(w,detail) : undefined
const moves=trialRange && lossTrace?[]:undefined
if(moves)w.onUnionArrival=(from,to,added)=>{
  moves.push({day:(w.time-8)/24-base*365,from,to,added,
    after:w.people.filter(p=>p.tribe===to).length})
}
if(process.env.EVOSIM_RESIDENCE_CHECK==='1'){
  assert.ok(trialRange.active && (closed ? moves && +end===3 : +end===200 || process.env.EVOSIM_DISPERSAL==='smoke' ||
    (+end===1000 && process.env.EVOSIM_DISPERSAL==='millennium')))
  Object.assign(trialRange,{residence:true,redirects:0})
}
const dispersal=process.env.EVOSIM_DISPERSAL
let expansion
if(dispersal){
  assert.ok(['run','smoke','millennium'].includes(dispersal) && trialRange && !closed && base===2)
  if(['D','E'].includes(process.env.EVOSIM_BANKS)){
    assert.ok(mainland)
    startCorridor(w,[file.slice(0,-1)+'1',file].map(f=>JSON.parse(readFileSync(f+'.days'))),
      process.env.EVOSIM_BANKS==='D')
  }
  expansion={outsideDays:0,outsideShort:0,outsideNeed:0,outsideLanded:0,outerDays:0,outerQuarters:0,longest:0,run:new Map(),outerHunger:0,
    outerDeaths:0,outerBirths:0,outerIn:0,outerOut:0}
  if(dispersal==='millennium'){
    const policy=process.env.EVOSIM_MILLENNIUM
    assert.ok(['before','after','area','mobility','area1000'].includes(policy))
    assert.equal(+end,['area','mobility'].includes(policy)?200:1000)
    if(policy!=='before')startLandscape(w,policy==='area1000'?'area':policy)
    Object.assign(expansion,{intoCentre:0,underPressure:0,priorGap:0,viaUnion:0,
      unionPressure:0,localMoves:0,localPressure:0})
  }
  if(founders){
    assert.ok(w.weekly.landscape && w.weekly.rangeStudy.residence && w.weekly.clock.life)
    return w
  }
  const week=w.onWeek,death=w.onDeath
  w.onWeek=r=>{
    week(r)
    if(r.c.outside){
      expansion.outsideDays+=r.band.length
      if(r.balance < -1e-8)expansion.outsideShort+=r.band.length
      expansion.outsideNeed+=r.need
      expansion.outsideLanded+=r.production+r.fish
    }
    if(r.c.depth>4)expansion.outerDays+=r.band.length
  }
  w.onDeath=(p,hunger)=>{
    death?.(p,hunger)
    if(w.camps[p.tribe].depth>4){
      expansion.outerDeaths++
      if(hunger)expansion.outerHunger++
    }
  }
  w.onNewborn=p=>{if(w.camps[p.tribe].depth>4)expansion.outerBirths++}
  w.onUnionArrival=(from,to,n)=>countTransfer(from,to,n,true)
  w.onSettlement=(from,to,n)=>countTransfer(from,to,n)
  function countTransfer(from,to,n,union=false){
    // Count people at time of arrival using the last completed seasonal assessment.
    const dest=w.camps[to]
    if(dispersal==='millennium' && !dest.outside){
      if(w.camps[from].outside){
        expansion.intoCentre+=n
        if(union)expansion.viaUnion+=n
        if(dest.lastGap>0)expansion.priorGap+=n
        if(dest.pressure){
          expansion.underPressure+=n
          if(union)expansion.unionPressure+=n
        }
      }else{
        expansion.localMoves+=n
        if(dest.pressure)expansion.localPressure+=n
      }
    }
    const was=w.camps[from].depth>4,now=w.camps[to].depth>4
    if(was!==now)expansion[now?'outerIn':'outerOut']+=n
  }
}
if(kinArm)assert.ok(dispersal==='millennium' && !mainland && w.weekly.landscape && cadence==='B')
const kin=kinArm?observeKin(w,kinArm):null
const audit=!routes && panel && ['A','B'].includes(trial) && base===2?weeklyAudit(w,file):undefined
w.onCrossing=e=>events.push(e)
const backend=participants({...process.env,EVOSIM_ENTITIES:'native'})
try{
  for(let y=base;y<=+end;y++){
    if(y>base)for(let q=0;q<4;q++){
      if((cadence==='C' || paired) && q===1){
        yield w
        activate(layoutFor(w.setup))
      }
      await project(w,w.setup,backend)
      if(expansion){
        const occupied=new Set(w.people.map(p=>p.tribe).filter(i=>w.camps[i].depth>4))
        expansion.outerQuarters+=Number(occupied.size>0)
        const runs=new Map()
        for(const i of occupied){
          const n=(expansion.run.get(i)??0)+1
          expansion.longest=Math.max(expansion.longest,n)
          runs.set(i,n)
        }
        expansion.run=runs
      }
      observe?.finish()
      if(closed)seasons.push({end:(w.time-8)/24-base*365,people:w.people.length,
        hunger:w.counts.hungerDeaths-annual[0].hungerDeaths,...budget})
      if(legacy && y===base+1)for(const m of w.people.slice())if(m.due && m.due<=w.time){
        newborn(w,m,roster[m.mate])
        m.due=null
      }
    }
    const s=w.weekly?.stats??{}
    const sea=w.weekly?.strait
    const residents=w.people.filter(p=>inside(w,p))
    const row={year:y,people:residents.length,births:w.counts.births-(s.externalBirths??0),
      arrivals:arrivals+(s.arrivals??0)+(sea?.incoming??0),departures:(s.departures??0)+(sea?.outgoing??0),deaths:w.counts.deaths-(s.externalDeaths??0),
      hungerDeaths:w.counts.hungerDeaths-(s.externalHunger??0),outside:w.people.length-residents.length,
      externalBirths:s.externalBirths??0,externalDeaths:s.externalDeaths??0,
      kg:w.river.grams/1000,trout:stock(false)[0],grayling:stock(true)[0],
      troutLostRivers:stock(false)[2],graylingLostRivers:stock(true)[2],
      camps:new Set(residents.map(p=>p.tribe)).size,children:residents.filter(p=>age(w,p)<18).length}
    assert.equal(w.time,8+y*8760)
    assert.equal(row.people,72+row.births+row.arrivals-row.departures-row.deaths)
    assert.equal(row.outside,(w.weekly?.externalFounders??0)+row.externalBirths-row.externalDeaths+(s.departures??0)-(s.arrivals??0))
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
    if(cadence)Object.assign(row,{opportunities:sea?.opportunities??0,travelFood:sea?.paid??0,
      immigrantChildren:sea?.children??0,immigrants:residents.filter(p=>p.crossed).length})
    if(fieldArm){
      const ctx=w.weekly.field
      const {initial,grown,loss,picked,limited,stock}=ctx.field
      const viable=g=>w.fish.filter(r=>!!r.grayling===g &&
        (r.available || r.eggs || r.young.some(Boolean))).length
      Object.assign(row,{...ctx.totals,initial,grown,loss,picked,limited,standing:stock.reduce((s,x)=>s+x,0),
        troutReach:viable(false),graylingReach:viable(true),troutCaught:w.river.catch[0],graylingCaught:w.river.catch[1]})
      for(const f of ['pairedDays','unmatchedDays','kinBlockedDays','remoteDays','eligibleDays','unionMoves','intervals','infantHunger','toddlerHunger','childHunger','adultHunger','shortDays','campDays'])
        row[f]=s[f]??0
    }
    if(networkArm){
      const rescue=w.weekly.relief
      const promised=rescue?.trips.reduce((s,t)=>s+t.load,0)??0
      const {requests,heard,accepted,refused,missed,sent,delivered,lost,arrivals:returns,work,km,wait,preventive}=rescue?.stats??{}
      Object.assign(row,{requests,heard,accepted,refused,missed,sent,delivered,lost,returns,work,km,wait,preventive,promised,
        early:w.weekly.reunion?.early??0,spring:w.weekly.reunion?.spring??0,merges:w.social.stats.mergers,
        meetings:s.gatherings,teaching:s.knowledge,formed:s.assemblyUnions,
        deer:w.stocks[0],boar:w.stocks[1],wolves:w.stocks[7]})
    }
    if(trialRange){
      checkClock(w)
      assert.ok(Math.abs(row.initial+row.grown-row.loss-row.picked-row.standing)<.001)
      assert.ok(Math.abs(row.sent-row.delivered-row.lost-row.promised)<.001)
      assert.ok(Math.abs(row.processing-row.milk/4)<.001)
      Object.assign(row,rangeSnapshot(w))
      if(trialRange.residence)row.redirects=trialRange.redirects
      if(expansion){
        const {run,...metrics}=expansion
        Object.assign(row,metrics)
        assert.equal(row.outerPeople,row.outerIn-row.outerOut+row.outerBirths-row.outerDeaths)
        if(dispersal==='millennium'){
          const roster=new Map(w.people.map(p=>[p.id,p]))
          row.regionalPairs=w.people.filter(p=>{
            const f=roster.get(p.partner)
            return p.sex && f && f.partner===p.id && f.tribe===p.tribe && fertile(w,p) && fertile(w,f)
          }).length
          row.regionalChildren=w.people.filter(p=>age(w,p)<18).length
          row.map=[]
          for(const [i,c] of w.camps.entries())if(c.outside){
            const n=w.people.filter(p=>p.tribe===i).length
            if(n)row.map.push([Math.sign(c.x)*(c.column??c.depth),c.lateral??0,n])
          }
          assert.equal(row.map.reduce((s,p)=>s+p[2],0),row.outside)
          if(annual.length)assert.equal(row.intoCentre,row.arrivals-annual[0].arrivals-(sea?.incoming??0))
          kin?.census(row)
          row.millennium=process.env.EVOSIM_MILLENNIUM
          if(w.weekly.landscape)row.habitat=habitatCensus(w)
        }
        const banks=w.weekly.corridor
        if(banks)Object.assign(row,{bankPlants:banks.harvest[0],bankGame:banks.harvest[1],
          bankFish:banks.harvest[2],available:banks.available,unused:banks.unused,
          packed:banks.packed,foundings:banks.foundings,refusedSplits:banks.refused})
      }
      if([10,50,100,150,200,300,400,500,600,700,800,900,1000].includes(y) && process.env.EVOSIM_PROGRESS)
        console.error(JSON.stringify({year:y,people:row.people,outside:row.outside,hunger:row.hungerDeaths}))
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
  const model=w.weekly?.catchment
  const exposure=model?{area:model.area,woodland:model.woodland,hectares:model.hectares,
    game:model.game,effort:model.effort,productivity:model.productivity,plots:model.plots}:undefined
  return {seed,kind,kin:kin?.finish(),bankPolicy:w.weekly.corridor?.mobile,bankFit:w.weekly.corridor?.fit,moves,redirects:trialRange?.redirects,rangeArm,range:trialRange?{rep:trialRange.rep,weather:trialRange.weather.calendar,
    events:w.weekly.clock.events.calendar}:undefined,clockArm,clockAudit,clock:clockArm?{...checkClock(w),outbreaks:w.counts.outbreaks,clashes:w.counts.clashes}:undefined,scale,generation,cadence,provisioning,fieldArm,networkArm,settlement:w.weekly?.reunion?.sites,postponed:w.weekly?.reunion?.deferred,exposure,lossTrace,detail,childScale:w.weekly?.field?.childScale,adultKcal:w.weekly?.field?.adultKcal,fit:w.weekly?.provision?.stores,periods:observe?.periods,check:observe?.report,arm:supply??experiment??routes??trial??arm,annual,events:experiment?undefined:events,budget:experiment?budget:undefined,seasons:closed?seasons:undefined,audit,early:world.reliefStudy,stats:{...w.social.stats,...w.weekly?.stats}}
}finally{await backend.close()}
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
const args=process.argv.slice(2)
if(cadence==='C' || paired){
  const [index,kind,arm,file,end,trial,peer]=args
  assert.ok(kind==='i' && +index%2===0 && +end===(paired?1000:200) && peer)
  const i=+index
  const a=study(i,kind,arm,file,end,trial,studySite(i+1,false).seed)
  const b=study(i+1,kind,arm,peer,end,trial,studySite(i,false).seed)
  try{
    while(true){
      const x=await a.next(),y=await b.next()
      assert.equal(x.done,y.done)
      if(x.done){
        for(const [j,r] of x.value.annual.entries()){
          const t=y.value.annual[j]
          assert.equal(r.departures,t.arrivals)
          assert.equal(t.departures,r.arrivals)
          assert.equal(r.travelFood,2*r.departures)
          assert.equal(t.travelFood,2*t.departures)
        }
        console.log(JSON.stringify([x.value,y.value]))
        break
      }
      if(paired){
        const left=x.value,right=y.value
        const n=left.people.length+right.people.length
        crossing(left,right,.1)
        assert.equal(n,left.people.length+right.people.length)
        for(const z of [left,right])checkClock(z)
      }else crossing(x.value,y.value)
    }
  }finally{await a.return();await b.return()}
}else{
  const result=await study(...args).next()
  assert.ok(result.done)
  console.log(JSON.stringify(result.value))
}
}
