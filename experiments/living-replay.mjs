// A single deterministic island, offline. Compare every annual state to its
// recorded hash when supplied, without importing provider credentials.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { census, checksum } from './living-census.mjs'
import { decisionsFor } from '../src/living.js'
import { tick } from '../src/world.js'

const [directory, arm, seedText, yearsText='20', evidence=fileURLToPath(new URL('../docs/decision-islands',import.meta.url))]=process.argv.slice(2)
const seed=Number(seedText), years=Number(yearsText)
const lines=name=>readFileSync(join(evidence,name),'utf8').trim().split('\n').map(line=>JSON.parse(line))
const history=lines('accepted.ndjson').find(row=>row.seed===seed)
const expected=lines('checkpoints.ndjson').find(row=>row.seed===seed && row.arm===arm)
assert.ok(history && expected, 'Missing island evidence')
const {w, step}=census(directory,seed,arm,years)
assert.equal(checksum(w),expected.hashes[0])
if(arm!=='A')decisionsFor(w,{history:history.record})
for(let year=1;year<=years;year++){
  for(let i=0;i<8760;i++) {tick(w);step()}
  assert.equal(checksum(w),expected.hashes[year],arm+' seed '+seed+' year '+year)
  if(year===1 && arm!=='A'){
    assert.equal(checksum(w),history.hash)
    const {version,student}=w.living
    const examples=Object.values(student).flatMap(Object.values).reduce((a,b)=>a+b,0)
    assert.equal(examples,w.living.teacher)
    writeFileSync(join(directory,arm+'-'+seed+'-student.json'),JSON.stringify({
      seed,version,examples,student
    })+'\n',{flag:'wx'})
    decisionsFor(w,{})
    if(arm==='C')w.living.student={}
  }
}
console.log('Verified',arm,seed,years,'years')
