// Re-run five years of A/B or ten of Q with a passive observer at the death callback,
// before the settlement's population changes. Check against every census.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {peers} from './range-peers.mjs'
import {rangeTrial} from '../src/annualPersistence.js'
import {tick} from '../src/world.js'
import {dist,returnSteps} from '../src/island.js'
import {season,month} from '../src/species.js'
import {totalKcal,energyBalance} from '../src/nutrition.js'
import {onSiteDays} from '../src/foodOutlook.js'
import {checksum} from './living-census.mjs'

const [out,arm,id]=process.argv.slice(2)
const seed=Number(id),file=join(out,arm+'-'+seed)
const w=rangeTrial(seed,arm),start=w.time,losses=[]
const peerAudit=process.argv[5]==='--peers'
const years=arm==='Q'?10:5
const opening=readFileSync(file+'.ndjson','utf8').trim().split('\n').slice(0,years+1).map(JSON.parse)
assert.equal(opening.length,years+1)
const n=x=>Math.round(x*1000)/1000
w.onLoss=(p,c)=>{
  if(p.reason!=='Hunger')return
  if(peerAudit)return losses.push(peers(w,p,c,arm,seed))
  const stores=w.region.caches.filter(a=>a.owner===c.id)
  const local=stores.filter(a=>a.x===c.x && a.z===c.z).reduce((v,a)=>v+totalKcal(a.stock),0)
  const elsewhere=stores.reduce((v,a)=>v+totalKcal(a.stock),0)-local
  const donors=w.tribes.filter(h=>h!==c && h.size && onSiteDays(w,h)>2)
  const known=donors.filter(h=>{
    const report=c.contacts?.[h.id]
    return report && report.x===h.x && report.z===h.z && w.time-report.at<=8760
  })
  const closest=list=>list.reduce((d,h)=>Math.min(d,returnSteps(h,c)),Infinity)
  const steps=closest(donors),familiar=closest(known)
  losses.push({arm,seed,elapsed:w.time-start,season:season(w),month:month(w.time,w),camp:c.id,person:p.id,
    age:n((w.time-p.born)/8760),child:Number(w.time-p.born<15*8760),distanceKm:n(dist(p,c)*w.region.km),
    home:Number(dist(p,c)<=6),task:p.action,sick:Number(!!p.ill),reserve:p.reserve,pantry:totalKcal(c.diet.stock),
    local,elsewhere,otherSurplus:donors.length,knownSurplus:known.length,
    nearestKm:Number.isFinite(steps)?n(steps*w.region.km):'',knownKm:Number.isFinite(familiar)?n(familiar*w.region.km):'',
    withinLimit:Number(familiar<=(c.food<=0?24:52)),inTransit:Number(!!c.relocation)})
}
for(const row of opening){
  while(w.time-start<row.elapsed)tick(w)
  if(row.hash)assert.equal(checksum(w),row.hash)
  assert.equal(energyBalance(w),0)
  assert.equal(losses.length,row.hunger)
  assert.equal(w.counts.deaths,row.deaths)
  assert.equal(w.counts.births,row.births)
  assert.equal(w.region.walkKm,row.walkKm)
  assert.equal(w.exchange.stats.delivered,row.delivered)
  if(peerAudit && row.hunger===opening.at(-1).hunger)break
}
writeFileSync(file+(peerAudit?'.peers':'.loss'),JSON.stringify(losses),{flag:'wx'})
