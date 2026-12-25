// Occupancy at the time of daily decay, before the next departure.
// The ledger is external to the world, so no additional input to decisions.
import {totalKcal} from '../src/nutrition.js'

export function storeObserver(w){
  const n={homeRot:0,awayRot:0,closedRot:0,movingRot:0,rootRot:0,nutRot:0,seedRot:0,
    meatRot:0,fruitRot:0,fishRot:0,homeStockDays:0,awayStockDays:0,closedStockDays:0,movingStockDays:0}
  w.onCacheWeather=(cache,before)=>{
    const c=w.tribes[cache.owner],s=cache.stock
    const site=!c || c.closed!=null?'closed':c.relocation?'moving':
      c.x===cache.x && c.z===cache.z?'home':'away'
    n[site+'Rot']+=totalKcal(before)-totalKcal(s)
    n[site+'StockDays']+=totalKcal(before)
    for(const [k,i] of [['root',3],['nut',4],['seed',5],['meat',6],['fruit',7],['fish',8]])
      n[k+'Rot']+=before[i]-s[i]
  }
  return ()=>{
    const sum=k=>w.tribes.reduce((v,c)=>v+c.diet.eaten[k],0)
    return {...n,eatenPlants:sum(0),eatenMeat:sum(1),eatenFish:sum(2),
      processing:w.region.processed,cacheTrips:w.range.stats.cacheDepartures,
      cacheDelivery:w.range.stats.cacheDelivered,packed:w.range.stats.packedKcal,
      cacheRemaining:w.region.caches.reduce((a,b)=>a+totalKcal(b.stock),0),
      emptyReaches:w.fish.filter(r=>!r.available).length,
      game:w.animals.filter(a=>!a.dead && a.kind<=5).length,
      wolves:w.animals.filter(a=>!a.dead && a.kind===7).length,
      patches:w.groves.filter(g=>g.available).length,
      founded:w.tribes.length-6,closed:w.tribes.filter(c=>c.closed!=null).length,
      ...w.steward?.stats}
  }
}
