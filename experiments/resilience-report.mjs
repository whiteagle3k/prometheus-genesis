// Build the matched trial archive from unmodified hourly-engine census output.
// See docs/resilience-trials/README.md for the run layout and definitions.
import assert from 'node:assert/strict'
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { studySeeds,hourlyVariants,riverVariants } from '../src/annualPersistence.js'
import { mouseKcal } from '../src/woodMice.js'

const [input,dest='docs/resilience-trials']=process.argv.slice(2)
if(!input) throw Error('Expected raw result directory or --check')
const check=input==='--check'
const hours=365*24, width=201
const pairs=[['seasonal','resilient'],['seasonalCold','resilientCold']]
const arms=pairs.flat(), revised=pairs.map(p=>p[1])
const years=[1,2,3,5,10,25,50,100,150,200]
const read=name=>readFileSync(name,'utf8')
function table(name) {
  const [header,...lines]=read(name).trimEnd().split('\n')
  const keys=header.split(',')
  return lines.map(line=>{
    const values=line.split(',')
    assert.equal(values.length,keys.length)
    const row={}
    for(const [i,k] of keys.entries()) {
      if(values[i]!=='')row[k]=['variant','omit','strain','cause','outcome','policy'].includes(k)?values[i]:Number(values[i])
    }
    return row
  })
}
const csv=(rows,keys=Object.keys(rows[0]))=>[keys.join(','),...rows.map(r=>keys.map(k=>r[k]??'').join(','))].join('\n')+'\n'
function save(name,content) {
  const path=join(dest,name)
  if(check)assert.ok(read(path)===content,'Stale '+path)
  else writeFileSync(path,content)
}
function raw(folder,name,n=width) {
  const path=join(input,folder,name+'.jsonl')
  const data=read(path)
  assert.ok(data.endsWith('\n'),path)
  const rows=data.trimEnd().split('\n').map(line=>JSON.parse(line))
  assert.equal(rows.length,n,path)
  return rows
}
const archive=table('docs/seasonal-trials/annual.csv').filter(r=>pairs.some(([a])=>r.variant===a))
const losses=table('docs/seasonal-trials/losses.csv').filter(r=>r.variant==='seasonal')
const rows=check?table(join(dest,'annual.csv')):studySeeds.flatMap(seed=>
  arms.flatMap(a=>raw(revised.includes(a)?'rested/'+a:a,seed)))
const rivers=check?table(join(dest,'river.csv')):studySeeds.flatMap(seed=>
  Object.entries(riverVariants).flatMap(([variant,arm])=>
    raw('river/'+arm,seed).map(r=>{assert.equal(r.variant,arm);return {...r,variant}})))
const unbounded=check?table(join(dest,'unbounded.csv')):studySeeds.flatMap(seed=>
  revised.flatMap(a=>raw('recovery/'+a,seed)))
const overnight=check?table(join(dest,'overnight.csv')):studySeeds.flatMap(seed=>
  revised.flatMap(a=>raw('overnight/'+a,seed)))
const hourly=check?table(join(dest,'hourly.csv')):studySeeds.flatMap(seed=>
  Object.entries(hourlyVariants).flatMap(([variant,arm])=>
    raw('balanced/'+arm,seed).map(r=>{assert.equal(r.variant,arm);return {...r,variant}})))
const pilot=check?table(join(dest,'high-strain.csv')):studySeeds.flatMap(seed=>
  revised.flatMap(a=>raw(a,seed)))
// Removing stamina or the entire human treatment gives identical rules
// under both strain settings. The other two switches need both versions.
const switches=[
  ['independent','humanChanges'],['independent','physiology'],['independent','stamina'],
  ['high','hunting'],['high','logistics'],['standard','hunting'],['standard','logistics'],
  ['standard','ageDamage'],['standard','addMemory']
]
const short=check?table(join(dest,'sensitivity.csv')):studySeeds.flatMap(seed=>
  switches.flatMap(([strain,omit])=>raw(strain==='standard'?'balanced/omissions':'omissions',seed+'-'+omit,6)
    .map(r=>omit==='addMemory'?{strain,omit,...r}:{strain,...r})))
const n=studySeeds.length
assert.equal(rows.length,n*4*width)
assert.equal(archive.length,n*2*width)
assert.equal(pilot.length,n*2*width)
assert.equal(hourly.length,pilot.length)
assert.equal(overnight.length,pilot.length)
assert.equal(unbounded.length,pilot.length)
assert.equal(short.length,n*switches.length*6)
const keys=Object.keys(rows[width])
assert.equal(rivers.length,pilot.length)
const drinkKeys='drink_bank drink_hearth drink_flask drink_load'
const waterKeys=Object.keys(rivers[0])
assert.deepEqual(waterKeys.filter(k=>!keys.includes(k)),drinkKeys.split(' '))
const shortKeys=Object.keys(pilot[0])
const sleepFields='sleep_started sleep_completed sleep_food sleep_water sleep_danger sleep_displaced sleepActive sleepDied'
const recoveryFields='recoveryDue recoveryFinished recoveryInterrupted recoveryOwed recoveryDied'
const nightKeys=Object.keys(overnight[0])
assert.deepEqual(nightKeys.filter(k=>!shortKeys.includes(k)),sleepFields.split(' '))
assert.deepEqual(keys.filter(k=>!nightKeys.includes(k)),recoveryFields.split(' '))
assert.ok(keys.includes('fatiguedHours') && keys.includes('cacheCargo') && keys.includes('recoveredKg'))

function validate(h,variant,seed,base,omit,strain,protectedSleep=false,deepRest=false) {
  for(const [y,r] of h.entries()) {
    const id=[seed,variant,strain,omit,y].join('/')
    assert.deepEqual([r.seed,r.variant,r.omit,r.strain,r.year,r.hour,r.climate],
      [seed,variant,omit,strain,y,y*hours,base[y].climate],id)
    for(const [k,v] of Object.entries(r))if(!['variant','omit','strain'].includes(k))
      assert.ok(Number.isFinite(v) && v>=0,id+' '+k)
    if(!y) for(const key of Object.keys(base[0])) if(key!=='variant')assert.equal(r[key],base[0][key],id+' '+key)
    assert.equal(r.people,72+r.births-r.deaths,id)
    assert.ok(!r.arrivals && r.hunger<=r.deaths,id)
    assert.equal(r.wolves,8+r.pups-r.starved-r.early-r.orphaned-r.aged,id)
    assert.equal(r.mouseStock,h[0].mouseStock+r.miceBorn-r.miceLost-r.miceCaught,id)
    assert.equal(r.mouseEnergy,r.miceCaught*mouseKcal,id)
    assert.equal(r.moves,r.spring+r.summer+r.autumn+r.winter,id)
    assert.ok(r.cacheSaved>=r.cacheRot+r.cacheUsed,id)
    assert.equal(!!r.humanEnd,!r.people,id)
    assert.equal(!!r.wolfEnd,!r.wolves,id)
    assert.ok(r.humanEnd<=r.hour && r.wolfEnd<=r.hour && r.lastBirth<=r.hour,id)
    if(revised.includes(variant) || Object.hasOwn(hourlyVariants,variant) || Object.hasOwn(riverVariants,variant)){
      assert.deepEqual(Object.keys(r).filter(k=>k!=='strain'&&k!=='omit'&&k!=='memoryRoutes'),Object.hasOwn(riverVariants,variant)?waterKeys:deepRest?keys:protectedSleep?nightKeys:shortKeys,id)
      if(deepRest) {
        assert.equal(r.recoveryDue,r.recoveryFinished+r.recoveryOwed+r.recoveryDied,id)
        assert.ok(r.recoveryOwed<=r.people && r.recoveryDied<=r.deaths,id)
      }
      if(protectedSleep) {
        assert.equal(r.sleep_started,r.sleep_completed+r.sleep_food+r.sleep_water+r.sleep_danger+
          r.sleep_displaced+r.sleepActive+r.sleepDied,id)
        assert.ok(r.sleepActive<=r.people && r.sleepDied<=r.deaths,id)
      }
      assert.equal('memoryRoutes' in r,omit==='addMemory',id)
      assert.equal(r.initialKcal+r.neonatalKcal+r.stored,r.bodyKcal+r.used+r.lostBodyKcal,id)
      assert.equal(r.cachePickedKcal,r.cacheDeliveredKcal+r.cacheEatenKcal+r.cacheLostKcal+r.cacheCargo,id)
      assert.ok(r.cacheTrips>=r.cacheDeliveries && r.supportAttempts>=r.supportArrivals,id)
      assert.ok(r.memoryWarnings<=r.warningDays && r.fusions<=r.fusionAttempts,id)
      assert.ok(r.fatiguedHours<=r.personHours && r.collapseHours<=r.fatiguedHours,id)
      assert.equal(r.firstThree,h[Math.min(y,3)].hunger,id)
      assert.ok(r.childHunger<=r.hunger && r.underThree<=r.underTwelve && r.underTwelve<=r.childHunger,id)
      assert.ok(r.remoteDay<=r.remoteFood && r.remoteFood<=r.noLocalFood && r.noLocalFood<=r.firstThree,id)
      if(omit==='hunting')assert.equal(r.hunts,0,id)
      if(['humanChanges','stamina','physiology'].includes(omit))assert.equal(r.fatiguedHours+r.restHours,0,id)
      if(['humanChanges','logistics'].includes(omit))assert.equal(r.cacheTrips+r.supportAttempts+r.fusions+r.warningDays,0,id)
    }
    if(!y)continue
    for(const key of ['humanEnd','wolfEnd']) if(h[y-1][key])assert.equal(r[key],h[y-1][key],id)
    for(const key of ['births','deaths','personHours','hunger','hunts','wolfDays','pups','starved','cacheSaved'])
      assert.ok(r[key]>=h[y-1][key],id+' '+key)
  }
}
let matched=0,off=0,p=0,s=0
const diffs=[],deltaFields=('people camps births deaths hunger possiblePairs personHours moves hunts plants meat fish '+
  'wolves pups yearlings starved wolfDays pairDays deer boar hare cacheUsed cacheRot').split(' ')
const duration=(r,k)=>(r[k]||r.hour)/hours
const round=x=>Number(x.toFixed(4))
for(const seed of studySeeds) {
  const data={}
  for(const arm of arms) {
    const h=data[arm]=rows.slice(off,off+=width)
    validate(h,arm,seed,data.seasonal,undefined,undefined,revised.includes(arm),revised.includes(arm))
    if(!revised.includes(arm)) {
      for(const row of h)assert.deepEqual(row,archive[matched++])
    } else {
      const river=rivers.slice(p,p+width)
      validate(river,arm==='resilient'?'river':'riverCold',seed,data.seasonal,undefined,undefined,true,true)
      for(const field of keys)if(field!=='variant')assert.equal(river[0][field],h[0][field])
      data[arm+'River']=river
      const previous=hourly.slice(p,p+width)
      const deferred=unbounded.slice(p,p+width)
      validate(deferred,arm,seed,data.seasonal,undefined,undefined,true,true)
      assert.deepEqual(deferred[0],h[0])
      data[arm+'Unbounded']=deferred
      const night=overnight.slice(p,p+width)
      validate(night,arm,seed,data.seasonal,undefined,undefined,true)
      data[arm+'Night']=night
      for(const field of nightKeys)assert.equal(night[0][field],h[0][field])
      const name=arm==='resilient'?'hourly':'hourlyCold'
      validate(previous,name,seed,data.seasonal)
      data[name]=previous
      const high=pilot.slice(p,p+=width)
      validate(high,arm,seed,data.seasonal)
      assert.deepEqual({...previous[0],variant:arm},high[0])
      for(const field of shortKeys)assert.equal(high[0][field],h[0][field])
    }
  }
  for(const [strain,omit] of switches) {
    const a=short.slice(s,s+=6)
    validate(a,'resilient',seed,data.seasonal,omit,strain)
  }
  for(const [control,variant] of pairs)for(const [year,b] of data[variant].entries()){
    const a=data[control][year]
    const hourly=data[control==='seasonal'?'hourly':'hourlyCold'][year]
    const night=data[variant+'Night'][year]
    const deferred=data[variant+'Unbounded'][year]
    const river=data[variant+'River'][year]
    diffs.push({variant,seed,year,
      inhabitedHours:(b.humanEnd||b.hour)-(a.humanEnd||a.hour),
      occupiedWolfHours:(b.wolfEnd||b.hour)-(a.wolfEnd||a.hour),
      sleepEffectHours:(b.humanEnd||b.hour)-(hourly.humanEnd||hourly.hour),
      sleepEffectPersonHours:b.personHours-hourly.personHours,
      sleepEffectPeople:b.people-hourly.people,
      sleepEffectHunger:b.hunger-hourly.hunger,
      recoveryEffectHours:(b.humanEnd||b.hour)-(night.humanEnd||night.hour),
      recoveryEffectPersonHours:b.personHours-night.personHours,
      recoveryEffectPeople:b.people-night.people,
      recoveryEffectHunger:b.hunger-night.hunger,
      delayLimitHours:(b.humanEnd||b.hour)-(deferred.humanEnd||deferred.hour),
      delayLimitPersonHours:b.personHours-deferred.personHours,
      delayLimitPeople:b.people-deferred.people,
      delayLimitHunger:b.hunger-deferred.hunger,
      riverEffectHours:(river.humanEnd||river.hour)-(b.humanEnd||b.hour),
      riverEffectPersonHours:river.personHours-b.personHours,
      riverEffectPeople:river.people-b.people,
      riverEffectThirst:river.thirst-b.thirst,
      riverEffectHunger:river.hunger-b.hunger,
      ...Object.fromEntries(deltaFields.map(k=>[k,b[k]-a[k]]))})
  }
}
assert.equal(matched,archive.length)
const yearOne=table('docs/resilience-trials/recovery-year.csv')
let casesChecked=0
for(const [policy,source] of [['limited',rows],['unbounded',unbounded]])
for(const r of source.filter(r=>r.year===1 && revised.includes(r.variant))) {
  const cases=yearOne.filter(c=>c.policy===policy && c.seed===r.seed && c.variant===r.variant)
  casesChecked+=cases.length
  assert.equal(cases.length,r.recoveryDue)
  for(const [outcome,key] of [['died','recoveryDied'],['finished','recoveryFinished'],['pending','recoveryOwed']])
    assert.equal(cases.filter(c=>c.outcome===outcome).length,r[key])
  for(const c of cases) {
    assert.equal(c.end-c.start,c.awakeHours+c.sleepHours)
    assert.equal(c.sleepHours===12,c.outcome==='finished')
    assert.equal(!!c.cause,c.outcome==='died')
    assert.ok(c.start>=48 && c.end<=hours && c.sleepHours>=0 && c.sleepHours<=12)
  }
}
assert.equal(casesChecked,yearOne.length)
const thirstCases=JSON.parse(read('docs/resilience-trials/water-losses.json')).cases
const waterEvents=new Map()
for(const c of thirstCases) {
  const key=[c.seed,c.variant,Math.ceil(c.hour/hours)].join('/')
  waterEvents.set(key,(waterEvents.get(key)??0)+1)
}
for(const [i,r] of rivers.entries()) {
  const key=[r.seed,riverVariants[r.variant],r.year].join('/')
  assert.equal(r.thirst-(r.year?rivers[i-1].thirst:0),waterEvents.get(key)??0,key)
  waterEvents.delete(key)
}
assert.equal(waterEvents.size,0)
const median=values=>{
  const v=values.toSorted((a,b)=>a-b)
  return (v[Math.floor(v.length/2)]+v[Math.floor((v.length-1)/2)])/2
}
const totals=(h,fields)=>Object.fromEntries(fields.split(' ').filter(k=>k in h[0]).map(k=>
  [k,round(h.reduce((a,b)=>a+b[k],0))]))
function stats(h) {
  assert.equal(h.length,n)
  const year=h[0].year
  const living=h.filter(r=>r.people)
  const sum=totals(h,'people births deaths hunger personHours hunts moves plants meat fish cacheSaved cacheRot cacheUsed '+
    'intercampTrips crossBirths sharedKcal wolves wolfDays pairDays pups yearlings starved early aged orphaned wolfKills '+
    'wolfEatKg wolfKillKg wolfSpoiledKg wolvesKcal deer deerBorn boar boarBorn youngWolf youngHuman pupMice pupHares '+
    'restHours fatiguedHours collapseHours runHours exhaustion thirst childHunger firstThree underTwelve underThree '+
    'winterHunger noLocalFood remoteFood remoteDay used stored cacheTrips cacheDeliveries cacheDeaths cacheDistanceKm '+
    'cacheDeliveredKcal cacheDestinations supportAttempts supportArrivals supportDelivered fusionAttempts fusions '+
    'fusionPeople warningDays memoryWarnings revisits recoveredKg memoryRoutes '+sleepFields+' '+recoveryFields+' '+drinkKeys)
  const humans=h.map(r=>duration(r,'humanEnd')),wolves=h.map(r=>duration(r,'wolfEnd'))
  return {
    year,inhabited:living.length,pairs:living.filter(r=>r.possiblePairs).length,
    recentBirths:living.filter(r=>r.lastBirth>hours*Math.max(0,year-10)).length,
    activeIslands:living.filter(r=>r.possiblePairs && r.lastBirth>hours*Math.max(0,year-10)).map(r=>r.seed),
    peopleMedian:median(h.map(r=>r.people)),inhabitedMedian:round(median(humans)),
    inhabitedMean:round(humans.reduce((a,b)=>a+b,0)/n),personYears:round(sum.personHours/hours),
    hungerPer1000:round(sum.hunger*1000*hours/sum.personHours),
    ...(sum.fatiguedHours!=null?{lowStaminaPercent:round(100*sum.fatiguedHours/sum.personHours)}:{}),
    withWolves:h.filter(r=>r.wolves).length,wolfYearsMedian:round(median(wolves)),wolfYearsMax:round(Math.max(...wolves)),
    eatenPercent:sum.wolfKillKg?round(100*sum.wolfEatKg/sum.wolfKillKg):null,sum,
  }
}
function compare(values) {
  return {higher:values.filter(x=>x>0).length,tied:values.filter(x=>!x).length,lower:values.filter(x=>x<0).length,
    median:round(median(values)),mean:round(values.reduce((a,b)=>a+b,0)/n)}
}
const summary={hoursPerYear:hours,years:200,matched,seeds:studySeeds,main:{},hourly:{},overnight:{},unbounded:{},river:{},highStrain:{},paired:{},sensitivity:{}}
for(const [label,source,variants] of [['main',rows,arms],['hourly',hourly,Object.keys(hourlyVariants)],['overnight',overnight,revised],['unbounded',unbounded,revised],['river',rivers,Object.keys(riverVariants)],['highStrain',pilot,revised]]){
  for(const variant of variants)summary[label][variant]=Object.fromEntries(years.map(year=>
    [year,stats(source.filter(r=>r.variant===variant && r.year===year))]))
}
for(const variant of revised){
  const final=diffs.filter(r=>r.variant===variant && r.year===200)
  summary.paired[variant]={
    inhabitedYears:compare(final.map(r=>r.inhabitedHours/hours)),
    personYears:compare(final.map(r=>r.personHours/hours)),
    people:compare(final.map(r=>r.people)),
    wolfYears:compare(final.map(r=>r.occupiedWolfHours/hours)),
    earlyHunger:compare(diffs.filter(r=>r.variant===variant && r.year===3).map(r=>r.hunger)),
    sleepEffectYears:compare(final.map(r=>r.sleepEffectHours/hours)),
    sleepEffectPersonYears:compare(final.map(r=>r.sleepEffectPersonHours/hours)),
    sleepEffectPeople:compare(final.map(r=>r.sleepEffectPeople)),
    recoveryEffectYears:compare(final.map(r=>r.recoveryEffectHours/hours)),
    recoveryEffectPersonYears:compare(final.map(r=>r.recoveryEffectPersonHours/hours)),
    recoveryEffectPeople:compare(final.map(r=>r.recoveryEffectPeople)),
    delayLimitYears:compare(final.map(r=>r.delayLimitHours/hours)),
    riverEffectPersonYears:compare(final.map(r=>r.riverEffectPersonHours/hours)),
    riverEffectYears:compare(final.map(r=>r.riverEffectHours/hours)),
    riverEffectThirst:compare(final.map(r=>r.riverEffectThirst)),
    delayLimitPersonYears:compare(final.map(r=>r.delayLimitPersonHours/hours)),
  }
}
for(const [strain,omit] of switches) {
  const filtered=short.filter(r=>r.omit===omit && r.strain===strain)
  summary.sensitivity[strain+'-'+omit]=Object.fromEntries([1,3,5].map(year=>[year,stats(filtered.filter(r=>r.year===year))]))
}
const empty=losses.filter(r=>!r.hearth && !r.localCache)
summary.mildControlFirstThree={hunger:losses.length,underTwelve:losses.filter(r=>r.age<12).length,
  underThree:losses.filter(r=>r.age<3).length,noLocalFood:empty.length,remoteFood:empty.filter(r=>r.awayCache>0).length,
  remoteDay:empty.filter(r=>r.awayCache>=2400*r.size).length}
assert.equal(losses.length,summary.main.seasonal[3].sum.hunger)
const plot=('variant seed year people camps possiblePairs births deaths hunger personHours humanEnd wolfEnd moves hunts plants meat fish '+
  'cacheSaved cacheRot cacheUsed wolves adultPairs pups yearlings starved early orphaned wolfKills wolfKillKg wolfEatKg wolfSpoiledKg '+
  'pupMice pupHares youngWolf youngHuman deer boar hare mouseStock bodyKcal fatiguedHours restHours used stored exhaustion thirst '+
  'childHunger firstThree underThree underTwelve noLocalFood remoteFood warningDays memoryWarnings cacheDestinations cacheTrips cacheDeliveries cacheDistanceKm '+
  'cachePickedKcal cacheDeliveredKcal cacheEatenKcal cacheLostKcal cacheCargo supportDelivered supportArrivals fusions fusionPeople revisits recoveredKg '+sleepFields+' '+recoveryFields+' '+drinkKeys).split(' ')
for(const k of plot)assert.ok(waterKeys.includes(k),k)
const js='window.resilienceTrials = '+JSON.stringify([...rows,...hourly,...rivers].map(r=>plot.map(k=>r[k]??null)))+
  '.map(r=>Object.fromEntries('+JSON.stringify(plot)+'.map((k,i)=>[k,r[i]])))\n'
if(!check)mkdirSync(dest,{recursive:true})
save('annual.csv',csv(rows,keys))
save('paired.csv',csv(diffs))
save('high-strain.csv',csv(pilot))
save('hourly.csv',csv(hourly))
save('overnight.csv',csv(overnight))
save('river.csv',csv(rivers))
save('unbounded.csv',csv(unbounded))
save('sensitivity.csv',csv(short,[...Object.keys(short[0]),'memoryRoutes']))
save('summary.json',JSON.stringify(summary,null,2)+'\n')
const journey=JSON.parse(read('docs/resilience-trials/river-case.json'))
assert.equal(journey.before.at(-1).reason,'Thirst')
assert.equal(journey.revised.at(-1).reason,'Hunger')
assert.deepEqual(journey.before[0],journey.revised[0])
save('series.js',js+'window.riverCase = '+JSON.stringify(journey)+'\n')
console.log({annual:rows.length,matched,paired:diffs.length,hourly:hourly.length,overnight:overnight.length,
  unbounded:unbounded.length,river:rivers.length,highStrain:pilot.length,sensitivity:short.length,casesChecked})
