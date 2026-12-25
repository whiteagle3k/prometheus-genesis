import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {studySeeds} from '../src/annualPersistence.js'

const read=name=>readFileSync(new URL('../docs/food-access/'+name,import.meta.url),'utf8')
test('Food access histories and matched months reconcile to the V and X censuses',()=>{
  const {panel,runs,cases,seeds,windows}=runInNewContext(read('series.js')+'\ntrial')
  assert.deepEqual([...seeds],studySeeds)
  let count=0
  for(const arm of ['V','X'])for(const seed of seeds){
    const records=cases.filter(r=>r[0]===arm && r[1]===seed)
    assert.equal(new Set(records.map(r=>r[3])).size,records.length)
    count+=records.length
    for(const mode of ['settled','wild']){
      const rows=runs[mode+arm][seed]
      assert.equal(rows.length,11)
      rows.forEach((row,y)=>{
        assert.equal(row.length,panel.length)
        const get=k=>row[panel.indexOf(k)]
        const seen=mode==='settled'?records.filter(r=>r[2]<=y):[]
        assert.equal(seen.length,get('hunger'))
        assert.equal(seen.filter(r=>r[4]<15).length,get('youngHunger'))
        assert.equal(get('people'),(mode==='settled'?72:0)+get('births')-get('deaths'))
      })
      const months=windows.filter(r=>r.mode===mode && r.arm===arm && r.seed===seed)
      assert.equal(months.length,3)
      const [prior,good,last]=months
      assert.ok(Math.abs(last.end-prior.end-8760)<=360)
      assert.ok(good.coverage>=100 && good.end<=last.end-720)
      assert.equal(last.end,rows.at(-1)[panel.indexOf('wolfEndHour')])
    }
  }
  assert.equal(count,cases.length)
  for(const [file,n] of [['losses',count],['comparison',windows.length],['annual',528],['roots',48]])
    assert.equal(read(file+'.csv').trim().split('\n').length,n+1)
})
