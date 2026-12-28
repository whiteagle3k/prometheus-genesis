import test from 'node:test'
import assert from 'node:assert/strict'
import {matrix,synthetic} from '../tools/kin-audit.mjs'
import {recentRelation,recentBarrier,kinBarrier} from '../web/pedigree.mjs'
import {excluded} from '../web/weeklyFamilies.mjs'

test('Tabular relationship matrix agrees through 20 and 40 generations after reload',()=>{
  for(const depth of [20,40])assert.ok(synthetic(depth).checks>60000)
  const phi=matrix([[2,3],[2,3],[],[]])
  assert.equal(phi(0,1),.25)
  assert.throws(()=>matrix([[1,2],[0,2],[]]),/cycle/)
})

test('Recent family links are symmetric and both cousins must wait a year',()=>{
  const families=[[],[],[],[],[0,1],[0,1],[4,2],[5,3],[0,3],[7,2]]
  const w={time:9000,lineage:families.map((parents,id)=>[id,id,parents])}
  const p=families.map((parents,id)=>({id,parents,unpairedSince:0}))
  for(const [i,j,tie] of [[0,9,'line'],[4,5,'sibling'],[4,8,'sibling'],[5,6,'avuncular'],
    [6,8,'avuncular'],[6,7,'cousin'],[0,3,'other']]){
    for(const [a,b] of [[p[i],p[j]],[p[j],p[i]]]){
      assert.equal(recentRelation(w,a,b),tie)
      assert.equal(recentBarrier(w,a,b),!['cousin','other'].includes(tie))
    }
  }
  p[7].unpairedSince=241
  assert.ok(recentBarrier(w,p[6],p[7]) && recentBarrier(w,p[7],p[6]))
  w.time++
  assert.equal(recentBarrier(w,p[6],p[7]),false)
})

test('Distant shared descent can exclude a pair only under the full pedigree screen',()=>{
  const families=[[],[],[0,1],[0,1],[0,1],[0,1],[2,3],[4,5],[2,3],[4,5],[6,8],[7,9]]
  const w={time:9000,weekly:{adaptiveKin:true},lineage:families.map((parents,id)=>[id,id,parents])}
  const [a,b]=[10,11].map(id=>({id,parents:families[id],unpairedSince:0}))
  assert.equal(recentRelation(w,a,b),'other')
  assert.ok(kinBarrier(w,a,b) && excluded(w,a,b))
  w.weekly.recentKin=true
  assert.equal(excluded(w,a,b),false)
})
