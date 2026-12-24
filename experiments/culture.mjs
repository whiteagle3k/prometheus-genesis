// Offline development check. Same cohort as decision-islands, fresh rules,
// no teacher and no decisions taken from incompatible histories.
import { annualIsland, studySeeds } from '../src/annualPersistence.js'
import { livingState } from '../src/living.js'
import { tick } from '../src/world.js'
import { energyBalance } from '../src/nutrition.js'
import assert from 'node:assert/strict'
const seed=Number(process.argv[2])
assert.ok(studySeeds.includes(seed))
const w=annualIsland(seed,'resilient',{nightRest:true,deepRest:true,riverCare:true,openCulture:true})
w.living=livingState(seed)
for(let i=1;i<=8760;i++) {
  tick(w)
  if (![30,90,180,365].includes(i/24)) continue
  const lab=w.innovation, living=w.people.filter(p=>!p.died)
  const speakers=new Map()
  for (const p of living) for (const [cue,v] of Object.entries(p.words)) {
    const key=cue+' · '+v.form
    speakers.set(key,1+(speakers.get(key)??0))
  }
  const designs=Object.values(lab.designs)
  const retained=new Set(living.flatMap(p=>Object.keys(p.know??{})))
  assert.equal(energyBalance(w),0)
  assert.equal(lab.attempts,lab.failures+lab.discoveries)
  assert.ok(designs.every(d=>lab.first[d.id] && d.needs.every(parent=>lab.first[parent])))
  assert.ok([...retained].every(id=>lab.designs[id]))
  const {seed:stream,...signals}=w.openCulture
  console.log(JSON.stringify({seed,day:i/24,population:living.length,
    designs:designs.length,derived:designs.filter(s=>s.needs.length>0).length,
    retained:retained.size,used:designs.filter(d=>lab.stats[d.id].uses>0).length,
    attempts:lab.attempts,failed:lab.failures,lessons:lab.lessons,uses:lab.uses,
    ...signals,shared:[...speakers.values()].filter(n=>n>=3).length,
    sharedCompounds:[...speakers].filter(([key,n])=>n>=3 && key.includes(' + ')).length,
    examples:designs.filter(s=>s.needs.length>0&&lab.stats[s.id].uses).slice(-3).map(s=>s.id)}))
}
