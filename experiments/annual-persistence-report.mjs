// Usage: node experiments/annual-persistence-report.mjs RAW_DIRECTORY DIAGNOSTICS_DIRECTORY OUTPUT_DIRECTORY
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {annualSeeds, annualVariants} from '../src/annualPersistence.js'

const [input,detail,output]=process.argv.slice(2)
assert.ok(input && detail && output,'Pass the annual, wolf diagnostic and output directories')
const read=(directory,name)=>readFileSync(join(directory,name),'utf8').trim()
const annual=[],history=[],controls=new Map()
const totalFields=['births','deaths','hunger','lastBirth','personHours','campDays','moves','moveKm',
  'spring','summer','autumn','winter','plants','meat','fish','hunts','wolfDays','pairDays','lastPairDay',
  'lastLitter','pups','litters','yearlings','starved','orphaned','early','aged','wolvesKcal','wolfKills','attempts']
const checks=[5,25,50,100,150,200]
const hours=8760
function numeric(r){
  for(const [key,val] of Object.entries(r))
    if(key!=='variant' && key!=='mark') assert.ok(Number.isFinite(val) && val>=0,key)
}
for(const variant of annualVariants) for(const seed of annualSeeds) {
  const name=variant+'-'+seed
  const rows=read(input,name+'.jsonl').split('\n').map(s=>JSON.parse(s))
  assert.equal(rows.length,201,name+' must include the opening census and 200 complete years')
  if(variant==='control')controls.set(seed,rows)
  const base=controls.get(seed)
  assert.deepEqual(rows[0],{...base[0],variant})
  for(const [year,r] of rows.entries()){
    numeric(r)
    assert.equal(r.variant,variant)
    assert.equal(r.seed,seed)
    assert.equal(r.year,year)
    assert.equal(r.hour,year*hours)
    assert.equal(r.climate,base[year].climate)
    assert.equal(r.people,72+r.births-r.deaths)
    assert.ok(r.hunger<=r.deaths && r.camps<=r.people)
    assert.equal(r.wolves,8+r.pups-r.starved-r.orphaned-r.early-r.aged)
    assert.ok(r.yearlings<=r.pups && r.adultPairs*2<=r.wolves && r.packs<=r.wolves)
    assert.equal(r.moves,r.spring+r.summer+r.autumn+r.winter)
    assert.ok(r.lastPairDay<=year*365 && r.pairDays<=r.lastPairDay)
    for (const [pop,end,last] of [['people','humanEnd','lastBirth'],['wolves','wolfEnd','lastLitter']]){
      assert.ok(r[last]<=r.hour)
      if(r[pop]) assert.equal(r[end],0)
      else assert.ok(r[end]>0 && r[end]<=r.hour && r[last]<=r[end])
    }
    const prev=rows[year-1]
    if(prev){
      for(const field of totalFields)assert.ok(r[field]>=prev[field],name+' '+year+' '+field)
      if(prev.wolfEnd) for(const k of ['wolfEnd','wolfDays','pairDays','pups','litters','wolfKills','wolvesKcal'])
        assert.equal(r[k],prev[k])
      if(prev.humanEnd) for(const k of ['humanEnd','births','deaths','personHours','moves'])
        assert.equal(r[k],prev[k])
    }
  }
  const snapshots=JSON.parse(read(detail,name+'.json'))
  const end=rows.at(-1)
  for(const r of snapshots){
    numeric(r)
    assert.equal(r.seed,seed)
    assert.equal(r.variant,variant)
    assert.ok(['census','beforeLoss','loss'].includes(r.mark))
    assert.ok(Math.abs(r.initial+r.eaten-r.removed-r.reserves-r.spent)<=2)
    if(r.mark==='beforeLoss')continue
    const a=r.mark==='loss'?end:rows[r.hour/hours]
    for(const key of ['wolves','adultPairs','pups','yearlings','starved','orphaned','early','aged'])
      assert.equal(r[key],a[key])
    assert.equal(r.eaten,a.wolvesKcal)
    assert.equal(r.attacks,a.attempts)
    assert.equal(r.ungulates+r.hares,a.wolfKills)
    if(r.mark==='census') for(const k of ['deer','boar','hare'])assert.equal(r[k],a[k])
  }
  if(end.wolfEnd){
    const first=snapshots.find(r=>r.mark==='beforeLoss'),last=snapshots.find(r=>r.mark==='loss')
    assert.equal(first.hour,Math.max(0,end.wolfEnd-720))
    assert.equal(last.hour,end.wolfEnd)
    assert.ok(first.wolves>0 && last.wolves===0)
  }
  history.push(...snapshots)
  annual.push(...rows)
  console.log(name,checks.map(y=>rows[y].people).join('/'),end.camps,end.possiblePairs,end.births,end.deaths,
    end.hunger,(end.hunger*1000*hours/end.personHours).toFixed(2),end.moves,
    (365*end.moves/end.campDays).toFixed(2),(end.moveKm/end.moves).toFixed(2),
    [end.spring,end.summer,end.autumn,end.winter].join('/'),end.deer,end.boar,end.hare)
}
function csv(rows){
  const keys=Object.keys(rows[0])
  for(const row of rows) assert.deepEqual(Object.keys(row),keys)
  return [keys,...rows.map(Object.values)].map(line=>line.join(',')+'\n').join('')
}
mkdirSync(output,{recursive:true})
const save=(name,data)=>writeFileSync(join(output,name),data)
save('annual.csv',csv(annual))
save('wolf-history.csv',csv(history))
// Keep all numeric fields without rounding. Both the offline and sandboxed
// viewers use these same rows, without a network request or eval.
save('series.js',[
  'const columns = '+JSON.stringify(Object.keys(annual[0])),
  'const rows = '+JSON.stringify(annual.map(Object.values)),
  'const annual = rows.map(row=>Object.fromEntries(columns.map((key,i)=>[key,row[i]])))',
  'const wolfHistory = '+JSON.stringify(history),
  '',
].join('\n'))

// A static counterpart for readers of the repository on GitHub.
const palette=['#465c6a','#a24723','#7147a7','#006b55']
const labels=['A   Control','B   Wolves','C   Mobility','D   Combined']
const dash=['6 3','11 3','2 3','none']
const ceiling=Math.ceil(Math.max(...annual.map(r=>r.people))/20)*20
const figure=[
  '<svg xmlns="http://www.w3.org/2000/svg" width="1040" height="744" viewBox="0 0 1040 744" role="img" aria-labelledby="title description">',
  '<title id="title">Two centuries of camp life and the loss of island wolves</title>',
  '<desc id="description">Yearly human population above, elapsed days to wolf extinction below. Open annual.csv for exact values.</desc>',
  '<rect width="1040" height="744" rx="18" fill="#faf9f3"/>',
  '<g font-family="Helvetica,Arial,sans-serif" font-size="15" fill="#153d38">',
]
const line=(x,y,x2,y2,stroke='#d2dcd5',width=1,pattern='none')=>
  figure.push(`<path d="M${x} ${y}L${x2} ${y2}" stroke="${stroke}" stroke-width="${width}" stroke-dasharray="${pattern}"/>`)
const label=(x,y,value,size=14,anchor='start',weight=400,color='#415f5b')=>
  figure.push(`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${color}">${value}</text>`)
label(40,47,'Two islands, four ways to live',29,'start',700,'#153d38')
label(1000,45,'EvoSim   /   365 days per year',15,'end',600)
for(let i=0;i<4;i++){
  const x=42+i*250
  line(x,87,x+38,87,palette[i],3,dash[i])
  label(x+48,92,labels[i],16,'start',600,palette[i])
}
line(38,114,1002,114)
for(const [column,seed] of annualSeeds.entries()){
  const x=74+column*500,width=410
  label(x-33,155,'Island '+seed,22,'start',700,'#153d38')
  label(x+width,155,'People by year',15,'end')
  for(let i=0;i<=4;i++){
    const y=390-50*i,left=x+width*i/4
    line(x,y,x+width,y)
    label(x-10,y+5,ceiling*i/4,13,'end')
    label(left,412,50*i,13,'middle')
  }
  label(x-33,462,'Last wolf',21,'start',700,'#153d38')
  label(x+width,462,'Days from start',15,'end')
  for(let i=0;i<=5;i++){
    const left=x+i*width/5
    line(left,483,left,637)
    label(left,659,365*i,13,'middle')
  }
  for(const [i,arm] of annualVariants.entries()){
    const run=annual.filter(r=>r.seed===seed && r.variant===arm)
    const points=run.map(r=>(x+width*r.year/200).toFixed(2)+','+(390-200*r.people/ceiling).toFixed(2))
    figure.push(`<polyline points="${points.join(' ')}" fill="none" stroke="${palette[i]}" stroke-width="2.2" stroke-linejoin="round" stroke-dasharray="${dash[i]}"/>`)
    const end=run.at(-1), y=502+i*40
    const toX=day=>x+width*day/1825
    const days=end.wolfEnd/24
    const loss=toX(Math.min(days||1825,1825))
    label(x-10,y+5,labels[i][0],15,'end',700,palette[i])
    line(x,y,loss,y,palette[i],5)
    if(end.lastPairDay && end.lastPairDay<=1825)
      figure.push(`<circle cx="${toX(end.lastPairDay)}" cy="${y}" r="5" stroke="${palette[i]}" stroke-width="2.5" fill="#faf9f3"/>`)
    label(loss+11,y+5,days && days<=1825 ? days.toFixed(1) : '≥1825',14,'start',600,palette[i])
  }
}
line(38,684,1002,684)
figure.push('<circle cx="48" cy="713" r="5" stroke="#24665c" stroke-width="2.5" fill="#faf9f3"/>')
label(64,718,'Last day with a confirmed adult pair')
label(1000,718,'Two matched seeds   /   Eight runs   /   Magic off',14,'end')
figure.push('</g></svg>','')
save('population.svg',figure.join('\n'))
