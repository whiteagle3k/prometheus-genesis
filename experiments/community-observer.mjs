import { mature, relatives } from '../src/networks.js'
import { dist } from '../src/island.js'
import { onSiteDays } from '../src/foodOutlook.js'

// Read-only, sampled at the same hour every seven days, outside world state.
export function observer(w){
  const n={weeks:0,residentWeeks:0,emptyWeeks:0,separatedWeeks:0,women:0,waiting:0,
    strained:0,noMatch:0,awayOnly:0,noBond:0,far:0,near:0}
  function weekly(){
    n.weeks++
    const alive=w.people.filter(p=>!p.died)
    const men=alive.filter(p=>!p.sex && mature(w,p) && p.hp>60)
    const stores=w.tribes.map(c=>c.size?onSiteDays(w,c):0)
    const spare=stores.some(days=>days>2)
    for(const p of alive){
      n.residentWeeks++
      if(!stores[p.tribe]){
        n.emptyWeeks++
        if(spare)n.separatedWeeks++
      }
      if(!p.sex || !mature(w,p))continue
      n.women++
      if(p.due || p.nextChild>w.time){n.waiting++;continue}
      if(p.hp<75 || p.hunger>55){n.strained++;continue}
      const pool=men.filter(q=>!relatives(w.people,p,q))
      const familiar=pool.filter(q=>p.bonds[q.id]>5)
      if(!pool.length)n.noMatch++
      else if(familiar.some(q=>dist(p,q)<6))n.near++
      else if(familiar.length)n.far++
      else if(!pool.some(q=>q.tribe===p.tribe))n.awayOnly++
      else n.noBond++
    }
  }
  function report(){
    const x=w.exchange.stats
    const birth=new Map()
    let intervals=0,months=0
    for(const p of w.people.slice(72)){
      const mother=p.parents[0]
      if(mother==null) continue
      if(birth.has(mother)){intervals++;months+=(p.born-birth.get(mother))*12/8760}
      birth.set(mother,p.born)
    }
    return {...n,intervals,months,aidTrips:x.trips,delivered:x.delivered,refused:x.refused,
      deliveries:x.deliveries,gifts:x.gifts,trades:x.trades,cacheAid:x.cacheKcal??0,
      raids:w.relations?.raids??0,visits:w.links?.trips??w.provisioning?.trips??0,
      ...w.community?.stats}
  }
  return {weekly,report}
}
