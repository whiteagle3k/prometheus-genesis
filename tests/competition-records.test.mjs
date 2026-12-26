import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {studySeeds} from '../src/annualPersistence.js'

const read=name=>readFileSync(new URL('../docs/field-trial/'+name,import.meta.url),'utf8')
function records(name){
  const [header,...lines]=read(name+'.csv').trimEnd().split('\n')
  const keys=header.split(',')
  return lines.map(line=>{
    const values=line.split(',')
    assert.equal(values.length,keys.length)
    return Object.fromEntries(keys.map((k,i)=>[k,values[i]]))
  })
}
const {seeds,runs,panel}=runInNewContext(read('series.js')+'trial')
const annual=records('annual')
const pairs={package:'AA',hunting:'ZhuntOff',buffer:'ZbufferOff',carcasses:'Zprivate'}

test('The notebook matches each island and all 36 historical Z checksums',()=>{
  assert.deepEqual([...seeds],studySeeds)
  assert.equal(annual.length,660)
  assert.equal(new Set(annual.map(r=>[r.arm,r.seed,r.year].join('/'))).size,660)
  const prior=records('../winter-balance/annual').filter(r=>r.mode==='settled' && r.arm==='Z' && r.hash)
  assert.equal(prior.length,36)
  for(const old of prior){
    const row=annual.find(r=>r.arm==='Z' && r.seed===old.seed && r.year===old.year)
    assert.equal(row.hash,old.hash)
  }
  for(const r of annual){
    const line=runs['settled'+r.arm][r.seed][r.year]
    assert.equal(line.length,panel.length)
    panel.forEach((key,i)=>assert.equal(line[i],Number(r[key]),key))
    assert.equal(+r.people,72+Number(r.births)-Number(r.deaths))
    assert.ok(+r.infantDeaths<=+r.youngHunger && +r.youngHunger<=+r.hunger)
    assert.ok(+r.deer_human<=+r.deerAttempts && +r.boar_human<=+r.boarAttempts)
    if(r.arm==='ZhuntOff')assert.equal(+r.kills + Number(r.deerAttempts)+Number(r.boarAttempts),0)
    if(r.arm==='Zprivate')assert.equal(+r.wolfToHuman+Number(r.humanToWolf),0)
    if(r.arm==='AA'){
      assert.ok(+r.earlyKcal<=+r.aidKcal && +r.winterAid<=+r.aidKcal)
      assert.ok(+r.retryMilk<=+r.otherMilk && +r.otherMilk<=+r.allMilk)
      assert.equal(r.trapFish,r.trapCatch)
    }
  }
})

test('Every estimate pairs twelve islands in the expected direction',()=>{
  const data=records('paired')
  for(const [pair,right] of Object.entries(pairs))for(const year of [1,5,10]){
    for(const metric of ['people','hunger','youngHunger','wolves','deer','boar','caught']){
      const r=data.find(r=>r.pair===pair && +r.year===year && r.metric===metric)
      const get=(arm,s)=>runs['settled'+arm][s][year][panel.indexOf(metric)]
      const changes=seeds.map(s=>get(right,s)-get('Z',s))
      assert.equal(+r.mean,changes.reduce((a,b)=>a+b)/12)
      assert.equal(+r.higher,changes.filter(x=>x>0).length)
      assert.equal(+r.lower,changes.filter(x=>x<0).length)
      assert.equal(+r.equal,changes.filter(x=>!x).length)
      assert.ok(+r.low<=+r.high)
    }
  }
})

test('Animal stocks, nursing attempts and expected fishing returns reconcile',()=>{
  const herds=records('herds')
  assert.equal(herds.length,1200)
  for(const r of herds)
    assert.equal(+r.end,+r.start+Number(r.born)-r.food-r.orphan-r.age-r.wolf-r.human)
  const offers=records('offers'),milk=new Map()
  for(const r of offers){
    assert.ok(+r.amount<=+r.need)
    const key=r.arm+'/'+r.hour
    milk.set(key,(milk.get(key)||0)+Number(r.amount))
  }
  for(const r of records('vitals').filter(r=>r.arm!=='adaptive'))
    assert.equal(+r.milk,milk.get(r.arm+'/'+r.hour)??0)
  const effort=records('effort')
  assert.equal(effort.length,1728)
  for(const r of effort)assert.ok(+r.tries<=+r.stock && +r.expectedFish<=+r.tries)
})

test('Stocked case histories retain camp changes and infant diagnostics distinguish pre-move access',()=>{
  const {cases}=runInNewContext(read('series.js')+'trial')
  assert.equal(cases.length,9)
  const transfers=cases.filter(r=>r.arm==='AA')
  assert.equal(transfers.length,4)
  for(const {week} of transfers){
    assert.equal(week.length,7)
    assert.ok(week.slice(0,6).every(([camp,days])=>camp!==week[6][0] && days===0))
    assert.ok(week[6][1]>0 && week[6][2]>6)
  }
  const vitals=records('vitals')
  for(const arm of ['adaptive','priority','reunion']){
    const series=vitals.filter(r=>r.arm===arm)
    assert.ok(series.length>0)
    for(const [i,r] of series.entries()){
      assert.equal(+r.hour,48481+i)
      assert.ok(+r.retry<=+r.milk && +r.milk<=30)
    }
  }
  const reunion=vitals.filter(r=>r.arm==='reunion')
  assert.equal(+reunion.at(-1).hour,52568)
  assert.equal(+reunion.at(-1).fatal,0)
  assert.equal(reunion.slice(0,1877).reduce((sum,r)=>sum+Number(r.milk),0),43316)
  const missed=vitals.filter(r=>r.arm==='priority').slice(-168).filter(r=>+r.milk===0)
  assert.equal(missed.length,33)
  assert.ok(missed.every(r=>+r.before_count===0 && +r.before_distance>3 && +r.distance<=3))
})
