import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {studySeeds} from '../src/annualPersistence.js'
const read=name=>readFileSync(new URL('../docs/winter-balance/'+name,import.meta.url),'utf8')
const rows=file=>{
  const [head,...lines]=read(file+'.csv').trimEnd().split('\n')
  const keys=head.split(',')
  return lines.map(line=>{
    const values=line.split(',')
    return Object.fromEntries(keys.map((k,i)=>[k,values[i]]))
  })
}
const {seeds,runs,panel}=runInNewContext(read('series.js')+'trial')
const field=(row,name)=>row[panel.indexOf(name)]
test('Published annual pairs cover all islands and agree with the controls and paired estimates',()=>{
  assert.deepEqual([...seeds],studySeeds)
  const annual=rows('annual')
  assert.equal(annual.length,792)
  assert.equal(new Set(annual.map(r=>[r.mode,r.arm,r.seed,r.year].join('/'))).size,792)
  const old=readFileSync(new URL('../docs/foraging-returns/annual.csv',import.meta.url),'utf8').trim().split('\n')
  const keys=old.shift().split(',')
  for(const s of seeds)for(const mode of ['settled','wild']){
    for(const y of [0,1,10]){
      const prev=old.find(l=>l.startsWith(['Y',mode,s,y,''].join(','))).split(',')
      const row=annual.find(r=>r.arm==='Y'&&r.mode===mode&&+r.seed===s&&+r.year===y)
      assert.ok(row.hash)
      assert.equal(row.hash,prev[keys.indexOf('hash')])
    }
  }
  for(const [id,series] of Object.entries(runs))for(const seed of seeds){
    const sequence=series[seed]
    assert.equal(sequence.length,11)
    for(const [year,row] of sequence.entries()){
      assert.equal(row.length,panel.length)
      assert.equal(field(row,'year'),year)
      assert.equal(field(row,'people'),(id.startsWith('wild')?0:72)+field(row,'births')-field(row,'deaths'))
      assert.ok(field(row,'youngHunger')<=field(row,'hunger'))
      if(id.endsWith('Z')){
        assert.equal(field(row,'pups')+8-field(row,'wolves')>=0,true)
        assert.ok(field(row,'milkExtra')<=field(row,'allMilk'))
        assert.ok(field(row,'grayling')<=field(row,'caught'))
      }
    }
  }
  const comparisons=rows('paired')
  for(const [pair,a,b,k] of [['wild','wildY','wildZ','deer'],['settled','settledY','settledZ','people'],['energy','settledXtime','settledXbudget','hunger']]){
    const v=comparisons.find(r=>r.pair===pair && r.metric===k && r.year==='10')
    const diff=seeds.map(s=>field(runs[b][s][10],k)-field(runs[a][s][10],k))
    assert.equal(+v.mean,diff.reduce((s,n)=>s+n,0)/12)
    assert.equal(+v.higher,diff.filter(n=>n>0).length)
  }
})

test('Each ungulate ID is lost at most once and exactly accounts for the change in stock',()=>{
  const counts=new Map(),ids=new Set()
  for(const line of read('animals.csv').trimEnd().split('\n').slice(1)){
    const [mode,arm,seed,year,h,uid,kind,age,season,cause]=line.split(',')
    const id=[mode,arm,seed,uid].join('/')
    assert.ok(!ids.has(id))
    ids.add(id)
    assert.ok(+age>=0 && +season>=0 && +season<4)
    assert.equal(+year,Math.ceil(+h/8760))
    const key=[mode,arm,seed,year,kind,cause].join('/')
    counts.set(key,(counts.get(key)??0)+1)
  }
  const ledger=rows('herds')
  assert.equal(ledger.length,960)
  let sum=0
  for(const r of ledger){
    const timeline=runs[r.mode+r.arm][r.seed]
    assert.equal(+r.start,field(timeline[r.year-1],r.species))
    assert.equal(+r.end,field(timeline[r.year],r.species))
    let losses=0
    for(const cause of ['human','wolf','food','age','orphan']){
      const key=[r.mode,r.arm,r.seed,r.year,r.species,cause].join('/')
      assert.equal(+r[cause],counts.get(key)??0)
      losses+=+r[cause]
    }
    assert.equal(+r.start+Number(r.born)-losses,+r.end)
    sum+=losses
  }
  assert.equal(sum,ids.size)
})

test('The nursing replay reconciles individual deliveries through the final hour',()=>{
  const entries=rows('nursing').filter(r=>r.arm==='adaptive' && +r.hour>48480)
  const vitals=rows('vitals')
  assert.equal(vitals.length,entries.length+1)
  for(const [i,r] of entries.entries()){
    assert.equal(r.received,vitals[i].milk)
    assert.equal(r.released,vitals[i].retry)
    assert.ok(+r.milkUsed<=56 && +r.received<=30)
  }
  assert.equal(vitals.at(-1).fatal,'1')
})
