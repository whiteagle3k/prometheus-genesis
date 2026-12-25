import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {studySeeds} from '../src/annualPersistence.js'

const read=name=>readFileSync(new URL('../docs/shortfalls/'+name,import.meta.url),'utf8')
test('The casebook reconciles to each census and each inhabited replay',()=>{
  const {panel,runs,cases,seeds}=runInNewContext(read('series.js')+'\ntrial')
  assert.deepEqual([...seeds],studySeeds)
  let count=0,days=0
  for(const arm of ['K','V'])for(const seed of seeds){
    const records=cases.filter(r=>r[0]===arm && r[1]===seed)
    assert.equal(new Set(records.map(r=>r[3])).size,records.length)
    count+=records.length
    for(const r of records){
      const samples=r.at(-1)
      assert.ok(samples.length>0 && samples.length<=30)
      days+=samples.length
      for(const [food,cost,milk] of samples)assert.ok(food>=milk && milk>=0 && cost>=0)
    }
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
        for(const t of ['fish','meat','plant'])assert.ok(get(t+'_cost')>=0)
      })
    }
  }
  assert.equal(count,cases.length)
  for(const [file,n] of [['losses',count],['days',days],['last-wolves',24],['annual',528]])
    assert.equal(read(file+'.csv').trim().split('\n').length,n+1)
})
