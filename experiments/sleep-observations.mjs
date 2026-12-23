// Observe hourly decisions after tick(). No draws or changes to the actors.
// Run from the project root and redirect stdout to docs/resilience-trials/sleep.json.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { annualIsland, studySeeds } from '../src/annualPersistence.js'
import { create, tick, age } from '../src/world.js'
import { DAY, yearHours } from '../src/species.js'
import { sleeping } from '../src/staging.js'

const days = 14, hours = days * DAY
const young = 'age3to17', adult = 'age18plus'
const run = promisify(execFile)

function start(scenario, seed, nightRest, deepRest) {
  // Mirror src/app.js newWorld(6648, 'combined', null, true) for Watch.
  const w = scenario === 'watch' ? create(seed, 12, {
    avoidCamps:true, fieldcraft:true, audit:true, magic:true, crystalCulture:true,
    cooperation:true, exchange:true, trace:true, demography:true, specialize:true,
    innovation:true, climate:true, nightRest, deepRest,
  }) : annualIsland(seed, 'resilient', { nightRest, deepRest })
  assert.equal(!!w.nightRest, nightRest)
  assert.equal(!!w.deepRest, deepRest)
  assert.equal(!!w.magic, scenario === 'watch')
  assert.equal(yearHours(w)/DAY, scenario === 'watch' ? 48 : 365)
  assert.equal(w.time, 8)
  return w
}
function counters() {
  return {
    personNights:0, noVisibleSleep:0, trailOnlyNights:0, fullBoutNights:0,
    multipleBouts:0, shortAwakeGaps:0, visibleHours:0, nightHours:0, longestHours:0,
    shelterBouts:0, fullBouts:0, oneHourBouts:0, twoHourBouts:0,
    earlyWakeActions:{}, earlyBreaks:{}, shortBreaks:{},
    trailBouts:0, shortTrailBouts:0, trailHours:0,
    omittedNights:0, censoredBouts:0, unshownSleepHours:0,
  }
}
function merge(dest, src) {
  for (const [k,v] of Object.entries(src)) {
    if (typeof v === 'object') merge(dest[k] ??= {}, v)
    else dest[k] = (dest[k] ?? 0) + v
  }
  return dest
}
const round = n => Number(n.toFixed(3))
function summarize(c) {
  const ratio = (x,n) => n ? round(x/n) : null
  return {
    ...c, meanNight:ratio(c.nightHours,c.personNights),
    mean24h:ratio(c.visibleHours,c.personNights),
    meanLongest:ratio(c.longestHours,c.personNights),
    shortBouts:c.oneHourBouts+c.twoHourBouts,
    fullBoutPct:ratio(100*c.fullBouts,c.shelterBouts),
    fullNightPct:ratio(100*c.fullBoutNights,c.personNights),
  }
}

function inspect(trace, counts) {
  // t=0 is the opening state. The first 24 samples are 09:00 through 08:00.
  const bouts=[]
  for (let t=1;t<=hours;) {
    if (!trace[t]?.kind) { t++; continue }
    const start=t, {kind,band} = trace[t]
    while (t<=hours && trace[t]?.kind===kind) t++
    const censored=!trace[t] || !trace[start-1] || (start===1 && trace[0].kind===kind)
    const length=t-start, full=length >= (band===young?8:6)
    const bout={start, end:t, kind, length, full, censored}
    bouts.push(bout)
    const c=counts[band]
    if (censored) { c.censoredBouts++; continue }
    if (kind==='trail') {
      c.trailBouts++
      c.shortTrailBouts+=Number(length<=2)
      continue
    }
    if (!trace.slice(start,t).some(h=>h.night)) continue
    c.shelterBouts++
    c.fullBouts+=Number(full)
    c.oneHourBouts+=Number(length===1)
    c.twoHourBouts+=Number(length===2)
    if (!full) {
      const wake=trace[t].action
      c.earlyWakeActions[wake]=(c.earlyWakeActions[wake]??0)+1
      const cause=trace[t].interruption??'unmarked'
      c.earlyBreaks[cause]=(c.earlyBreaks[cause]??0)+1
      if (length<=2) c.shortBreaks[cause]=(c.shortBreaks[cause]??0)+1
    }
  }
  for (let day=0;day<days;day++) {
    const row=trace.slice(1+day*DAY,1+(day+1)*DAY)
    const dusk=13+day*DAY, dawn=dusk+9
    if (!trace[dusk]) continue
    const c=counts[trace[dusk].band]
    const overlap=bouts.filter(b=>b.start<dawn && b.end>dusk)
    if (row.filter(Boolean).length!==DAY || overlap.some(b=>b.censored)) {
      c.omittedNights++
      continue
    }
    const overnight=row.filter(o=>o.night)
    assert.equal(overnight.length,9)
    const visible=overnight.filter(o=>o.kind).length
    const beds=overlap.filter(b=>b.kind==='shelter')
    c.personNights++
    c.noVisibleSleep+=Number(visible===0)
    c.trailOnlyNights+=Number(visible>0 && !beds.length)
    c.fullBoutNights+=Number(beds.some(b=>b.full))
    c.multipleBouts+=Number(beds.length>1)
    c.visibleHours+=row.filter(o=>o.kind).length
    c.unshownSleepHours+=row.filter(o=>!o.kind && o.action==='sleep').length
    c.trailHours+=row.filter(o=>o.kind==='trail').length
    c.nightHours+=visible
    c.longestHours+=Math.max(0,...beds.map(b=>b.length))
    for (let i=1;i<overlap.length;i++) {
      const prev=overlap[i-1], next=overlap[i]
      const gap=next.start-prev.end
      if (prev.kind==='shelter' && next.kind==='shelter' && gap>=1 && gap<=2) c.shortAwakeGaps++
    }
  }
}

function observe(scenario,seed,nightRest,deepRest=false) {
  const w=start(scenario,seed,nightRest,deepRest)
  const traces=new Map()
  for (let t=0;t<=hours;t++) {
    if (t) tick(w)
    assert.equal(w.time,t+8)
    const h=w.time%DAY
    for (const p of w.people) {
      if (p.died || age(w,p)<3) continue
      if (!traces.has(p.id)) traces.set(p.id,new Array(hours+1))
      const kind=sleeping(p) ? (p.reason==='Resting on the trail'?'trail':'shelter') : null
      const interruption=p.restBreakAt===w.time ? p.restBreak : undefined
      traces.get(p.id)[t]={kind,action:p.action,interruption,night:h>=21 || h<6,band:age(w,p)<18?young:adult}
    }
  }
  const counts={[young]:counters(),[adult]:counters()}
  for (const trace of traces.values()) inspect(trace,counts)
  return {...counts, commitments:w.restStats??{}}
}
function report(rows) {
  const raw=rows.reduce(merge,{})
  const all=merge(merge({},raw[young]),raw[adult])
  for (const c of [all,raw[young],raw[adult]]) {
    assert.equal(c.fullBouts+Object.values(c.earlyWakeActions).reduce((s,n)=>s+n,0),c.shelterBouts)
    assert.equal(c.fullBouts+Object.values(c.earlyBreaks).reduce((s,n)=>s+n,0),c.shelterBouts)
    assert.equal(c.oneHourBouts+c.twoHourBouts,Object.values(c.shortBreaks).reduce((s,n)=>s+n,0))
    assert.ok(c.nightHours<=9*c.personNights && c.visibleHours<=DAY*c.personNights)
    assert.ok(c.noVisibleSleep+c.trailOnlyNights+c.fullBoutNights<=c.personNights)
  }
  return {all:summarize(all),[young]:summarize(raw[young]),[adult]:summarize(raw[adult]),
    commitments:raw.commitments}
}

async function audit() {
  const scenarios=[['watch',6648],...studySeeds.map(seed=>['annual',seed])]
  const rows=[]
  let next=0
  async function worker() {
    while (next<scenarios.length) {
      const index=next++
      const [scenario,seed]=scenarios[index]
      const {stdout}=await run(process.execPath,[fileURLToPath(import.meta.url),'--pair',scenario,String(seed)])
      rows[index]=JSON.parse(stdout)
    }
  }
  await Promise.all(Array.from({length:3},worker))
  const combine=group=>Object.fromEntries(['hourly','nightRest','deepRest'].map(arm=>[arm,report(group.map(r=>r[arm]))]))
  const annual=rows.slice(1)
  return {
    method:{
      days,hours,watch:'Combined Watch, seed 6648, magic on, 48-day calendar',
      annual:'Main resilient, twelve seeds, magic off, 365-day calendar',
      arms:'hourly reconsiders sleep each hour. nightRest protects ordinary shelter sleep. deepRest also measures continuous waking and schedules recovery after 48 waking hours.',
      samples:'Hourly after tick. Eligible from age three. Person-days span 09:00 through 08:00 with night hours 21:00 through 05:00 inclusive.',
      sleep:'Visible sleep uses staging.sleeping. Night and 24-hour totals include trail rest. Unshown sleep actions do not count.',
      bouts:'Continuous shelter sleep overlapping the night includes any extension past dawn. Full means at least 8 h at ages 3–17 or 6 h at 18+, measured from onset. Trail bouts are separate and cover all hours.',
      denominators:'Bout ages at onset, night ages at 21:00. Exclude missing endpoints, deaths and right-censored bouts. Exclude incomplete person-days and nights overlapping censored bouts from night rates.',
      gaps:'Short bouts end after one or two hours. Short awake gaps are one or two awake hours between consecutive shelter bouts on the same night.',
      longest:'Mean longest complete shelter bout touching each night, including zero when absent.',
      interruptions:'Early wake actions follow observed below-target shelter bouts. Breaks use explicit engine causes on the waking hour only. Unmarked includes all old decisions. Commitments are separate engine counters over the full sample, including emergencies and commitments still open at the end.',
    },
    watch:combine(rows.slice(0,1)), annual:combine(annual),
    annualBySeed:annual.map(({seed,hourly,nightRest,deepRest})=>({seed,
      hourly:report([hourly]).all,nightRest:report([nightRest]).all,deepRest:report([deepRest]).all})),
  }
}

if (process.argv[2]==='--pair') {
  const scenario=process.argv[3], seed=Number(process.argv[4])
  assert.ok(scenario==='watch' ? seed===6648 : scenario==='annual' && studySeeds.includes(seed))
  console.log(JSON.stringify({seed,hourly:observe(scenario,seed,false),nightRest:observe(scenario,seed,true),
    deepRest:observe(scenario,seed,true,true)}))
} else {
  console.log(JSON.stringify(await audit(),null,2))
}
