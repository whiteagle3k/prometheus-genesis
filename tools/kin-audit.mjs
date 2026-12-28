import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {kinship} from '../web/pedigree.mjs'

// Build the additive relationship matrix in parent-first order. Neither
// birth dates nor the production recursion/cache are used in this audit.
export function matrix(parents){
  const order=[],position=new Map(),visiting=new Set()
  function visit(id){
    if(position.has(id))return
    assert.ok(!visiting.has(id),'Pedigree cycle')
    visiting.add(id)
    const family=parents[id]
    assert.ok(family && (family.length===0 || (family.length===2 && family[0]!==family[1])))
    family.forEach(visit)
    visiting.delete(id)
    position.set(id,order.length)
    order.push(id)
  }
  parents.forEach((_,i)=>visit(i))
  const rows=[]
  const a=(i,j)=>rows[Math.max(i,j)][Math.min(i,j)]
  for(const [i,id] of order.entries()){
    const row=new Float64Array(i+1)
    row[i]=1
    if(parents[id].length){
      const [m,f]=parents[id].map(k=>position.get(k))
      for(let j=0;j<i;j++)row[j]=(a(m,j)+a(f,j))/2
      row[i]+=a(m,f)/2
    }
    rows.push(row)
  }
  return (i,j)=>a(position.get(i),position.get(j))/2
}

export function synthetic(depth){
  const w={lineage:[]},size=12
  for(let g=0;g<=depth;g++)for(let j=0;j<size;j++){
    const n=(g-1)*size
    w.lineage.push([n+size+j,g,g?[n+j,n+(j+1+2*(g%5))%size]:[]])
  }
  const phi=matrix(w.lineage.map(x=>x[2]))
  const reload=JSON.parse(JSON.stringify(w))
  let maxError=0,checks=0
  for(let i=0;i<w.lineage.length;i++)for(let j=0;j<=i;j++){
    const expected=phi(i,j)
    maxError=Math.max(maxError,Math.abs(kinship(w,i,j)-expected),Math.abs(kinship(reload,j,i)-expected))
    checks+=2
  }
  assert.ok(maxError<1e-12)
  return {depth,checks,maxError}
}

function verify(filename){
  const {kin:{parents,births},annual}=JSON.parse(readFileSync(filename))
  const phi=matrix(parents)
  let maxError=0,sum=0,high=0,count=0
  for(const row of annual){
    while(count<row.observedBirths){
      const [id,f]=births[count++]
      const expected=phi(...parents[id])
      maxError=Math.max(maxError,Math.abs(expected-f))
      sum+=expected
      high+=Number(expected>=.125)
    }
    assert.ok(Math.abs(sum-row.sumF)<1e-9)
    assert.equal(high,row.highF)
  }
  assert.equal(new Set(births.map(x=>x[0])).size,count)
  assert.equal(count,births.length)
  assert.ok(maxError<1e-12)
  return {count,maxError}
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const dir=process.argv[2]+'/kin'
  const results={}
  for(const file of readdirSync(dir).filter(s=>/^h\d+\.[12]\.[ABCD]$/.test(s)).sort()){
    results[file]=verify(dir+'/'+file)
    global.gc?.()
  }
  console.log(JSON.stringify({synthetic:[20,40].map(synthetic),results}))
}
