// Run each index (0..11) in a separate process, concatenate in seed order.
import {watchWorld,studySeeds} from '../src/annualPersistence.js'
import {simplify,project} from '../web/seasonal.mjs'
import {participants} from '../web/participants.mjs'
import assert from 'node:assert/strict'
const index=Number(process.argv[2])
const seed=studySeeds[index]
assert.ok(seed)
const backend=participants({...process.env,EVOSIM_ENTITIES:'native'})
async function run(arm){
  const w=simplify(watchWorld(seed,false,true,true,arm.startsWith('B'),false),true)
  w.river.noTake=arm.endsWith('0')
  const rows=[false,true].map(g=>{
    const reaches=w.fish.filter(r=>!!r.grayling===g)
    const rivers=Map.groupBy(reaches,r=>r.river)
    const bare=new Set(),lost=new Set(),returned=new Set(),gone=new Set()
    const empty=r=>!r.available&&!r.eggs&&!r.young.some(Boolean)
    let min=Infinity,first=0
    return {
      daily(day){
        let n=0
        for(const r of reaches){
          n+=r.available
          if(!r.available)bare.add(r)
          if(empty(r))lost.add(r)
          else if(lost.has(r))returned.add(r)
        }
        min=Math.min(min,n)
        if(!n && !first)first=day
        for(const [id,rs] of rivers)if(rs.every(empty))gone.add(id)
      },
      sample(){
        return [reaches.reduce((s,r)=>s+r.available,0),reaches.reduce((s,r)=>s+r.young.reduce((a,b)=>a+b,0),0),
          w.river.catch[+g],min,first,reaches.length,bare.size,lost.size,returned.size,
          reaches.filter(empty).length,rivers.size,gone.size]
      }
    }
  })
  let last=0
  w.onRiverDay=day=>{
    rows.forEach(r=>r.daily(day))
    if(day===3 || day===60)console.error(seed,arm,day,w.river.bank,w.river.grams)
    last=day
  }
  w.onRiverDay(0)
  if(index===0 && arm==='A')console.log(['seed','arm','year','people','births','deaths','hungerDeaths','bankHours','kg','kcal',
    ...['trout','grayling'].flatMap(s=>['Adults','Young','Catch','MinAdults','FirstZeroDay','Sites','EverBare','EverLost','EverBack','Empty','Rivers','LostRivers'].map(k=>s+k))].join(','))
  for(let y=0;y<=200;y++){
    if(y)for(let q=0;q<4;q++)await project(w,w.setup,backend)
    const {births,deaths,hungerDeaths}=w.counts
    assert.equal(last,y*365)
    assert.equal(w.people.length,72+births-deaths)
    if(w.river.noTake)assert.equal(w.river.kcal,0)
    const line=[seed,arm,y,w.people.length,births,deaths,hungerDeaths,w.river.bank,w.river.grams/1000,w.river.kcal,...rows.flatMap(r=>r.sample())]
    assert.ok(line.slice(2).every(v=>Number.isFinite(v)&&v>=0))
    console.log(line.join(','))
  }
}
try{for(const arm of ['A','B','A0','B0'])await run(arm)}finally{await backend.close()}
