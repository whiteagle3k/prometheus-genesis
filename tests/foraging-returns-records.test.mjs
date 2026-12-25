import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {studySeeds} from '../src/annualPersistence.js'

const read=file=>readFileSync(new URL('../docs/foraging-returns/'+file,import.meta.url),'utf8')
const {panel,runs,seeds,cases,timing,calendar,windows}=runInNewContext(read('series.js')+'\ntrial')
const old=runInNewContext(read('../food-access/series.js')+'\ntrial')
const sum=(g,k)=>g.reduce((n,r)=>n+r[k],0)

test('Each X census still reproduces all comparable fields of the published experiment',()=>{
  assert.deepEqual([...seeds],studySeeds)
  for(const seed of seeds)for(const mode of ['settledX','wildX']){
    for(const [year,row] of runs[mode][seed].entries()){
      assert.equal(row.length,panel.length)
      for(const [i,key] of old.panel.entries())
        assert.equal(row[panel.indexOf(key)],old.runs[mode][seed][year][i],key)
    }
  }
})

test('All household losses and wild boar births agree with their respective annual cohorts',()=>{
  for(const seed of seeds)for(const arm of ['X','Y']){
    const people=runs['settled'+arm][seed],wild=runs['wild'+arm][seed]
    const records=cases.filter(r=>r[0]===arm && r[1]===seed)
    assert.equal(new Set(records.map(r=>r[3])).size,records.length)
    const months=calendar.filter(r=>r.arm===arm && r.seed===seed)
    assert.equal(months.length,120)
    assert.equal(sum(months,'days'),3650)
    for(const [y,row] of people.entries()){
      const get=k=>row[panel.indexOf(k)]
      const lost=records.filter(r=>r[2]<=y)
      assert.equal(lost.length,get('hunger'))
      assert.equal(lost.filter(r=>r[4]===0).length,get('infantDeaths'))
      assert.equal(lost.filter(r=>r[7]+r[8]>0).length,get('stockedDeaths'))
      assert.equal(get('people'),72+get('births')-get('deaths'))
      assert.equal(wild[y][panel.indexOf('piglets')],sum(months.filter(m=>m.year<=y),'born'))
    }
    const group=timing.filter(r=>r.seed===seed && r.arm===(arm==='X'?'Xtime':'Xbudget'))
    assert.deepEqual(group.map(r=>r.year).join(','),'0,1,2,3')
    assert.equal(group[0].people,72)
  }
  for(const [name,n] of [['timing',timing.length],['annual',528],['losses',cases.length],
      ['calendar',calendar.length],['comparison',windows.length]])
    assert.equal(read(name+'.csv').trim().split('\n').length,n+1)
})

test('In the matched feeding window the replay never exceeds the maternal limit',()=>{
  const [header,...lines]=read('nursing.csv').trim().split('\n')
  const keys=header.split(',')
  const rows=lines.map(line=>Object.fromEntries(line.split(',').map((v,i)=>[keys[i],i?Number(v):v])))
  const samples=arm=>rows.filter(r=>r.arm===arm && r.hour>=48494 && r.hour<=48780)
  for(const arm of ['Y','retry']){
    const g=samples(arm)
    assert.equal(g.length,287)
    assert.ok(g.every(r=>r.milkUsed<=30 && r.received<=30 && r.released<=r.received))
    assert.equal(sum(g,'received'),arm==='Y'?0:2268)
  }
  assert.equal(rows.at(-1).hour-rows.filter(r=>r.arm==='Y').at(-1).hour,101)
})
