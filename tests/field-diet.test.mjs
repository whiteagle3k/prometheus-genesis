import test from 'node:test'
import assert from 'node:assert/strict'
import {trackFieldBalance,fitField,mealGrams,harvestWeek,recordDiet,transferMix,appetite} from '../web/fieldDiet.mjs'
import {accessiblePasses} from '../web/seasonalRiver.mjs'
import {familyWeek} from '../web/weeklyFamilies.mjs'

const crop=n=>Array.from({length:15},(_,j)=>j===3?n:0)
const history=()=>Array.from({length:366},(_,day)=>({day,crops:crop(2400*day),work:2,
  camps:[[2,0,0,2400*day]],standing:crop(1),limit:crop(10)}))
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)

test('Only retained plants enter estimates and year three is excluded',()=>{
  const h=history()
  assert.throws(()=>fitField([h,h,h]))
  const field=fitField([h,h])
  close(field.seasons[3].rate,.5)
  close(field.seasons[0].weeks[0].net[3],7)
  h[31].crops[3]++
  assert.throws(()=>fitField([h,h]),/Unclassified/)
})

test('Two camps divide a single depleted resource proportionally, without a population floor',()=>{
  const field=fitField([history(),history()])
  const w={quarter:0,weekly:{field:{field,arm:'B',totals:{root:0,plant:0,game:0,nut:0}}}}
  const a={c:{},request:20,game:0,span:7},b={...a,request:40}
  harvestWeek(w,[b,a],0)
  close(b.plants,a.plants*2)
  close(field.initial+field.grown,a.plants+b.plants)
  close(field.stock[3],0)
  assert.ok(field.limited>0)
  const next=JSON.parse(JSON.stringify(w))
  harvestWeek(next,[a,b],1)
  close(a.plants+b.plants,7)
  close(next.weekly.field.field.stock[3],0)
})

test('Nursing and personal intake conserve energy without solid food for a milk-only infant',()=>{
  const totals={adultDays:0,proteinLow:0,proteinG:0,fatG:0,carbG:0,dietDays:0,milk:0,oral:0,processing:0}
  const w={weekly:{field:{totals,masses:[68,55]}}}
  const mother={sex:1},baby={sex:0}
  const r={need:3000/2400,balance:0,c:{composition:[.04,.02]},family:[
    {p:mother,food:3000,base:2375,milk:0,production:500},
    {p:baby,food:0,base:500,milk:500,production:0}]}
  const account={unit:1,beforeRelief:0,gap:0,gain:0}
  recordDiet(w,r,[{...account,p:mother,a:30},{...account,p:baby,a:0}],0)
  close(totals.oral,3500)
  close(totals.processing,125)
  close(totals.milk,500)
  close(totals.oral-500,3000)
  close(totals.oral,(totals.proteinG+totals.carbG)*4+totals.fatG*9)
  assert.ok(baby.diet7.fat>mother.diet7.fat)
  assert.equal(totals.proteinLow,1)
  assert.ok(appetite(mother)>0)
  assert.throws(()=>mealGrams(100,[.9,.2]))
})

test('A migrating group takes its share of the existing pantry composition',()=>{
  const a={lots:[2,0,0],composition:[.4,.6]},b={lots:[1,0,0],composition:[.1,.2]}
  transferMix(a,b,.5)
  close(b.composition[0],.25)
  close(b.composition[1],.4)
})

test('Exposure changes opportunities and never adds fish or makes low stock immune',()=>{
  const r={available:100,capacity:100},n=1000
  const passes=day=>accessiblePasses(r,day,n,{seed:12})
  assert.equal(passes(3),1000)
  r.lastApproach=3
  assert.ok(passes(4)<passes(6))
  r.grayling=true
  assert.ok(passes(240)<passes(120))
  r.available=1
  assert.ok(passes(240)>0 && passes(240)<500)
  assert.equal(r.available,1)
})

test('Small hearths distinguish age structure, absent partners, kin and missing contact',()=>{
  function observe(men,children=0){
    const totals={smallDays:0,smallEmpty:0,smallEligible:0,smallPaired:0,smallFree:0,smallKin:0,smallRemote:0}
    const stats={eligibleDays:0,unmatchedDays:0,kinBlockedDays:0,remoteDays:0}
    const adult={born:-42*8760,tribe:0,parents:[],sex:1,id:0}
    const people=[adult,...men.map((m,i)=>({...adult,id:i+1,sex:0,...m}))]
    while(children--)people.push({...adult,id:people.length,born:-8760})
    const w={people,lineage:people.map(p=>[p.id,p.born,p.parents]),camps:[{},{}],weekly:{stats,ageSchedule:true,seed:34,field:{totals}},time:0}
    familyWeek(w,new Set(),7,()=>assert.fail('Unexpected birth'))
    return totals
  }
  assert.equal(observe([]).smallFree,7)
  assert.equal(observe([{parents:[0],born:-21*8760}]).smallKin,7)
  const other=observe([{tribe:1}])
  assert.equal(other.smallRemote,7)
  assert.equal(other.smallDays,14)
  assert.equal(other.smallEmpty,7)
  assert.equal(observe([],7).smallEligible,7)
  assert.equal(observe([],8).smallDays,0)
})

test('Fractional plant flows retain mass over five millennia, with a live corruption check',()=>{
  const field=fitField([history(),history()])
  field.initial=0
  field.stock.fill(0)
  field.capacity.fill(1000)
  // One growth event and three losses per cycle. The true net is
  // zero but ordinary sums of flows drift in different directions.
  for(const [j,row] of field.seasons[0].weeks.entries())
    row.net.fill(j===12?0:[120.3,-40.1,-40.1,-40.1][j%4])
  const w={quarter:0,weekly:{field:{field,arm:'B',totals:{}}}}
  trackFieldBalance(field)
  for(let season=0;season<5000*4;season++)
    for(let i=0;i<13;i++)harvestWeek(w,[],i)
  assert.ok(field.stock.reduce((s,n)=>s+n)<1e-6)
  assert.ok(field.compensated.naivePeak>1e-4)
  assert.ok(field.compensated.peak<=1e-4)
  field.stock[0]+=.001
  assert.throws(()=>harvestWeek(w,[],12),/Unbalanced plant bank/)
})
