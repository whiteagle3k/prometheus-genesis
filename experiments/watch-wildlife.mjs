// One observation per living animal per hour, including the opening census.
// Compare the previous Watch preset, the same annual Watch with minerals
// but no additional disturbance response, and the public Watch rules.
import { create, tick } from '../src/world.js'
import { studySeeds, watchWorld } from '../src/annualPersistence.js'
import { configureLimits } from '../src/bottlenecks.js'
import { Timeline } from '../src/timeline.js'
import { dist } from '../src/island.js'

function previous(seed) {
  return create(seed,12,{
    living:true, openCulture:true, adaptiveCulture:true, community:true, socialBands:'reports',
    avoidCamps:true, nightRest:true, deepRest:true, riverCare:true, fieldcraft:true, audit:true,
    magic:true, cooperation:true, exchange:true, crystalCulture:true, trace:true,
    demography:true, specialize:true, innovation:true, climate:true,
  })
}

function control(seed) {
  const {size, rules, limits} = Timeline.fresh(watchWorld(seed)).origin
  const w = create(seed, size, {...rules, wildlifeResponse:false})
  configureLimits(w,limits)
  return w
}

function observe(w) {
  const counts = {animalHours:0, hearth6:0, camp10:0, outpost4:0, people4:0,
    hunted:0, attacking:0, passing:0, notFleeing:0, consecutive:0, retreating:0}
  let previous = new Set()
  for (let hour=0; hour<72; hour++) {
    const active = w.tribes.filter(c=>c.size && c.closed==null)
    const camps = active.filter(c=>!c.relocation)
    const shelters = active.map(c=>c.outpost).filter(o=>o?.established && o.members.some(id=>{
      const p=w.people[id]
      return p && !p.died && p.expedition && !p.returning && dist(p,o)<5
    }))
    const people = w.people.filter(p=>!p.died && p.action!=='sleep')
    const hunted = new Set(people.filter(p=>p.action==='hunt').map(p=>p.hunting))
    const now = new Set()
    for (const a of w.animals) {
      if (a.dead) continue
      counts.animalHours++
      if (camps.some(c=>dist(a,c)<6)) counts.hearth6++
      if (camps.some(c=>dist(a,c)<10)) counts.camp10++
      if (shelters.some(c=>dist(a,c)<4)) counts.outpost4++
      if (a.humanFlight>w.time) counts.retreating++
      if (!people.some(p=>Math.abs(p.x-a.x)<4 && dist(a,p)<4)) continue
      counts.people4++
      if (hunted.has(a.uid)) { counts.hunted++; continue }
      if (a.pursuit) { counts.attacking++; continue }
      counts.passing++
      if (a.flee>w.time) continue
      counts.notFleeing++
      if (previous.has(a.uid)) counts.consecutive++
      now.add(a.uid)
    }
    previous=now
    tick(w)
  }
  return {...counts, kills:w.counts.hunts}
}

for (const [arm,start] of Object.entries({previous,control,watch:watchWorld})) {
  if (process.argv[2] && process.argv[2]!==arm) continue
  for (const seed of studySeeds) console.log(JSON.stringify({arm,seed,...observe(start(seed))}))
}
