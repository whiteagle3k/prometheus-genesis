// Run from the project root. Redirect stdout to docs/resilience-trials/recovery.json.
// Take samples before tick() because stamina is charged for the preceding hour.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { annualIsland, studySeeds } from '../src/annualPersistence.js'
import { create, tick, age } from '../src/world.js'
import { DAY, yearHours } from '../src/species.js'
import { sleeping } from '../src/staging.js'

const days=30, hours=days*DAY
const arms=['nightRest','deepRest']
const run=promisify(execFile)
const band=years=>years<18 ? 'age3to17' : 'age18plus'

function world(scenario, seed, deepRest) {
  // src/app.js combined Watch preset, with the same initial conditions in both arms.
  const w=scenario==='watch' ? create(seed,12,{
    avoidCamps:true,fieldcraft:true,audit:true,magic:true,crystalCulture:true,
    cooperation:true,exchange:true,trace:true,demography:true,specialize:true,
    innovation:true,climate:true,nightRest:true,deepRest,
  }) : annualIsland(seed,'resilient',{nightRest:true,deepRest})
  assert.equal(!!w.nightRest,true)
  assert.equal(!!w.deepRest,deepRest)
  assert.equal(!!w.magic,scenario==='watch')
  assert.equal(yearHours(w)/DAY,scenario==='watch'?48:365)
  return w
}
function census(w) {
  const people=w.people.filter(p=>!p.died)
  const animals=w.animals.filter(a=>!a.dead)
  const n=k=>animals.filter(a=>a.kind===k).length
  return {people:people.length,under3:people.filter(p=>age(w,p)<3).length,
    age3to17:people.filter(p=>age(w,p)>=3 && age(w,p)<18).length,
    age18plus:people.filter(p=>age(w,p)>=18).length,
    animals:animals.length,deer:n(0),boar:n(1),hare:n(2),wolves:n(7)}
}
function empty() {
  return {
    residents:0, personHours:0, sleepHours:0, trailHours:0,
    huntHours:0, staminaHours:0, lowStaminaHours:0, huntHoursAfter48:0,
    maxWakeHours:0, streaks24:0, streaks48:0, people48:0, wakeHoursBeyond48:0,
    firstSleepAfter48:0, firstSleepAtLeast12:0, firstSleepBroken:0,
    firstSleepCensored:0, waitingForFirstSleep:0, diedBeforeFirstSleep:0,
    recoveryDue:0, recoveryEntered:0, recoveryPaidHours:0, recoveryFinished:0,
    recoveryTrailHours:0, recoveryInterruptions:0, breakReasons:{},
    clockDisagreements:0, maxEngineWakeHours:0,
    recoveryFinishedUnbroken:0, recoveryPauses:0, recoveryOwing:0, hoursOwed:0, diedOwing:0,
  }
}
function merge(dest,src) {
  for (const [k,v] of Object.entries(src)) {
    if (typeof v==='object') merge(dest[k]??={},v)
    else if (k.startsWith('max')) dest[k]=Math.max(dest[k]??0,v)
    else dest[k]=(dest[k]??0)+v
  }
  return dest
}
function add(groups,key,n=1) {
  for (const g of groups) g[key]+=n
}

function observe(w) {
  const groups={all:empty(),age3to17:empty(),age18plus:empty()}
  const states=new Map()
  const at=w.time
  for (let t=0;t<hours;t++) {
    for (const p of w.people) {
      const years=Math.floor((w.time+1-p.born)/yearHours(w))
      if (p.died || years<3) continue
      if (!states.has(p.id)) states.set(p.id,{p,awake:0,asleep:0,seen:new Set(),crossed:new Set()})
      const s=states.get(p.id)
      s.band=band(years)
      const current=[groups.all,groups[s.band]]
      const sleep=!!sleeping(p)
      for (const c of current) {
        if (!s.seen.has(c)) { c.residents++; s.seen.add(c) }
        c.personHours++
        if (p.action==='hunt') {
          c.huntHours++
          if (s.awake>=48) c.huntHoursAfter48++
        }
        if (p.stamina!=null) {
          c.staminaHours++
          if (p.stamina<25) c.lowStaminaHours++
        }
        if (sleep) {
          c.sleepHours++
          if (p.reason==='Resting on the trail') c.trailHours++
        }
      }
      s.awake=sleep?0:s.awake+1
      s.asleep=sleep?s.asleep+1:0
      for (const c of current) {
        c.maxWakeHours=Math.max(c.maxWakeHours,s.awake)
        if (s.awake===24) c.streaks24++
        if (s.awake===48) {
          c.streaks48++
          if (!s.crossed.has(c)) { c.people48++; s.crossed.add(c) }
        }
        if (s.awake>48) c.wakeHoursBeyond48++
      }
      // Track the first observed bout after every 48 h crossing independently
      // of the model's recovery balance. Later sleep may also pay that balance.
      if (s.awake===48) s.follow=current
      if (s.follow) {
        if (s.asleep===1) add(s.follow,'firstSleepAfter48')
        if (s.asleep===12 || s.awake===1) {
          add(s.follow,s.asleep===12?'firstSleepAtLeast12':'firstSleepBroken')
          delete s.follow
        }
      }
      if (s.debt) {
        if (s.asleep) {
          if (!s.debt.paid) add(s.debt.groups,'recoveryEntered')
          s.debt.paid++
          add(s.debt.groups,'recoveryPaidHours')
          if (p.reason==='Resting on the trail') add(s.debt.groups,'recoveryTrailHours')
        } else if (s.awake===1) {
          s.debt.paused=true
          add(s.debt.groups,'recoveryPauses')
        }
      }
    }
    tick(w)
    assert.equal(w.time,at+t+1)
    if (!w.deepRest) continue
    for (const s of states.values()) {
      if (s.p.died && s.p.died!==w.time) continue
      for (const c of [groups.all,groups[s.band]]) {
        c.clockDisagreements+=Number(s.p.awakeHours!==s.awake)
        c.maxEngineWakeHours=Math.max(c.maxEngineWakeHours,s.p.awakeHours)
      }
      const left=s.p.recoveryLeft??0
      if (left>0 && !s.debt) {
        const scope=[groups.all,groups[s.band]]
        s.debt={groups:scope,paid:0,paused:false}
        add(scope,'recoveryDue')
      } else if (!left && s.debt) {
        add(s.debt.groups,'recoveryFinished')
        if (!s.debt.paused) add(s.debt.groups,'recoveryFinishedUnbroken')
        delete s.debt
      }
      if (s.debt && s.p.restBreakAt===w.time) {
        add(s.debt.groups,'recoveryInterruptions')
        for (const c of s.debt.groups) {
          const reason=s.p.restBreak
          c.breakReasons[reason]=(c.breakReasons[reason]??0)+1
        }
      }
    }
  }
  for (const s of states.values()) {
    if (s.follow) add(s.follow,s.asleep?'firstSleepCensored':s.p.died?'diedBeforeFirstSleep':'waitingForFirstSleep')
    if (s.debt) {
      add(s.debt.groups,s.p.died?'diedOwing':'recoveryOwing')
      if (!s.p.died) add(s.debt.groups,'hoursOwed',s.p.recoveryLeft)
    }
  }
  for (const c of Object.values(groups)) {
    assert.equal(c.streaks48,c.firstSleepAfter48+c.waitingForFirstSleep+c.diedBeforeFirstSleep)
    assert.equal(c.firstSleepAfter48,c.firstSleepAtLeast12+c.firstSleepBroken+c.firstSleepCensored)
    assert.equal(c.recoveryDue,c.recoveryFinished+c.recoveryOwing+c.diedOwing)
    assert.ok(c.trailHours<=c.sleepHours && c.sleepHours<=c.personHours)
  }
  const closing=census(w)
  assert.equal(closing.people,w.people.length-w.counts.deaths)
  if (w.deepRest) {
    assert.equal(groups.all.clockDisagreements,0)
    assert.equal(groups.all.recoveryDue,w.recoveryStats.due)
    assert.equal(groups.all.recoveryFinished,w.recoveryStats.finished)
    assert.equal(groups.all.recoveryInterruptions,w.recoveryStats.interrupted)
    if (!groups.all.diedOwing)
      assert.equal(groups.all.recoveryPaidHours+groups.all.hoursOwed,12*groups.all.recoveryDue)
  }
  return {...groups,closing,successfulHunts:w.counts.hunts,deaths:w.counts.deaths,
    engine:{...w.recoveryStats}}
}
// Follow only the unresolved cases at the cutoff. The thirty-day records
// above contain scalar snapshots and never include these additional hours.
function followOutstanding(w,seed) {
  const limit=2*DAY
  const people=w.people.filter(p=>!p.died && p.recoveryLeft>0)
  const cases=people.map(p=>({
    id:p.id, age:age(w,p), sleepingAtCutoff:!!sleeping(p),
    owedAtCutoff:p.recoveryLeft, observedHours:0, sleptHours:0,
    breaks:[], owedAtEnd:p.recoveryLeft, outcome:'pending',
  }))
  let elapsed=0
  while (elapsed<limit && cases.some(c=>c.outcome==='pending')) {
    for (const [i,c] of cases.entries()) {
      if (c.outcome!=='pending') continue
      c.observedHours++
      c.sleptHours+=Number(!!sleeping(people[i]))
    }
    tick(w)
    elapsed++
    for (const [i,c] of cases.entries()) {
      if (c.outcome!=='pending') continue
      const p=people[i]
      if (p.restBreakAt===w.time) c.breaks.push({afterHours:elapsed,cause:p.restBreak})
      c.owedAtEnd=p.recoveryLeft??0
      assert.equal(c.sleptHours+c.owedAtEnd,c.owedAtCutoff)
      if (!c.owedAtEnd) c.outcome='finished'
      else if (p.died) c.outcome='died'
      else if (elapsed===limit) c.outcome='censored'
    }
  }
  return {seed,scenario:'annual',arm:'deepRest',afterHours:hours,limit,elapsed,cases}
}
function pair(scenario,seed) {
  const a=world(scenario,seed,false), b=world(scenario,seed,true)
  const opening=census(a)
  assert.deepEqual(opening,census(b))
  const founders=w=>w.people.map(p=>[p.id,p.tribe,p.sex,p.born,p.x,p.z])
  const wildlife=w=>w.animals.map(a=>[a.uid,a.kind,a.born,a.x,a.z])
  assert.deepEqual(founders(a),founders(b))
  assert.deepEqual(wildlife(a),wildlife(b))
  const result={seed,opening,nightRest:observe(a),deepRest:observe(b)}
  if (scenario==='annual' && seed===6648) result.followUp=followOutstanding(b,seed)
  return result
}
function summarize(rows) {
  const result={opening:rows.map(r=>r.opening).reduce(merge,{})}
  for (const arm of arms) {
    const total=rows.map(r=>r[arm]).reduce(merge,{})
    for (const c of [total.all,total.age3to17,total.age18plus])
      c.meanSleep24h=c.personHours ? Number((DAY*c.sleepHours/c.personHours).toFixed(3)) : null
    result[arm]=total
  }
  return result
}
async function audit() {
  const tasks=[['watch',6648],...studySeeds.map(seed=>['annual',seed])]
  const rows=[]
  let next=0
  async function worker() {
    while (next<tasks.length) {
      const i=next++
      const [scenario,seed]=tasks[i]
      const {stdout}=await run(process.execPath,[fileURLToPath(import.meta.url),'--pair',scenario,String(seed)])
      rows[i]=JSON.parse(stdout)
    }
  }
  await Promise.all(Array.from({length:5},worker))
  return {
    method:{
      days,hours,watch:'Combined Watch, seed 6648, magic on, 48-day calendar',
      annual:'Main resilient, twelve fixed seeds, magic off, 365-day calendar',
      comparison:'Both arms use nightRest. Only deepRest adds wake pressure and a twelve-hour recovery requirement. Watch also gains stamina in that arm. Annual islands have stamina in both.',
      time:'Completed hourly intervals from 08:00, before each tick. No prehistory assumed. Maxima include the observed portions of ongoing streaks.',
      ages:'Ages three and above at each interval end. Follow-up and debt use age at crossing and activation respectively. Residents ageing into the next band may occur in both age counts.',
      sleep:'Continuous staging.sleeping observations, including trail rest and excluding travel to bed. Mean sleep per day equals 24 times sleep hours divided by eligible person-hours.',
      streaks:'One 48 h crossing per uninterrupted waking span. First sleep after each crossing may break, reach twelve hours uninterrupted, or be censored at death or at the end of observation.',
      clocks:'In deepRest, compare independently counted wake hours with awakeHours after each tick. A single divergence can persist until sleep resumes. The baseline has no engine wake counter.',
      debt:'A positive recoveryLeft opens one debt. Entry is its first completed sleep hour. Pauses count returns to waking while still owing sleep. Separate engine counters describe model events.',
      activity:'Successful hunts count human kills. Hunt hours count individual activity, including unsuccessful pursuits. Low stamina is below 25 where stamina is present.',
      matching:'Each pair starts with matching founder and animal IDs, ages and positions. Closing counts include all ages. Animal totals exclude grouped mice.',
    },
    watch:summarize(rows.slice(0,1)),annual:summarize(rows.slice(1)),
    annualBySeed:rows.slice(1).map(({seed,opening,nightRest,deepRest})=>{
      const compact=({all,closing,successfulHunts,deaths,engine})=>({all,closing,successfulHunts,deaths,engine})
      return {seed,opening,nightRest:compact(nightRest),deepRest:compact(deepRest)}
    }),
    followUp:rows.find(r=>r.followUp).followUp,
  }
}
if (process.argv[2]==='--pair') {
  const scenario=process.argv[3], seed=Number(process.argv[4])
  assert.ok(scenario==='watch' ? seed===6648 : scenario==='annual' && studySeeds.includes(seed))
  console.log(JSON.stringify(pair(scenario,seed)))
} else console.log(JSON.stringify(await audit(),null,2))
