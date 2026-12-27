// The weekly decision sets a finite budget. Only the day and composition
// of the land returns are resampled. Fish retain the actual catch dates.
import {rand} from '../src/island.js'

// tick() increments the clock before collecting. Each day includes its
// closing 08:00, so the final batch cannot serve the preceding night.
const elapsed=hour=>(hour+15)%24+1

export function startDaily(w,history,irregular){
  if(!w.weekly.stores || w.weekly.daily || history.length!==366)throw Error('Missing daily handoff')
  const seasons=[]
  let offset=0
  for(const length of [92,92,91,90]){
    const sites={}
    for(let i=0;i<length;i++){
      const before=history[offset+i],day=history[offset+i+1]
      if(day.day!==offset+i+1 || !day.inventory?.returns)throw Error('Missing return observations')
      const byCamp=day.camps.map(()=>[])
      for(const [id,h,f,d,p] of day.inventory.returns){
        if(!byCamp[id] || !(h>=0 && h<24) || Math.min(f,d,p)<0)throw Error('Invalid batch')
        const previous=byCamp[id].at(-1)
        if(previous && elapsed(h)<elapsed(previous[0]))throw Error('Out-of-order batch')
        byCamp[id].push([h,f,d,p])
      }
      for(const [id,c] of day.camps.entries()){
        const a=before.camps[id]
        const landed=c[3]+c[4]-(a?a[3]+a[4]:0)
        const total=byCamp[id].reduce((s,[,f,d,p])=>s+f+d+p,0)
        if(Math.abs(total-landed)>.001)throw Error('Return ledger mismatch')
        if(!a?.[0] && !c[0] && !total)continue
        const site=sites[id]??=Array(length).fill(null)
        site[i]={total,batches:byCamp[id]}
      }
    }
    const windows={}
    for(const n of new Set([7,length-84])){
      const pool=windows[n]={all:[],local:{}}
      for(const [id,site] of Object.entries(sites)){
        for(let i=0;i+n<=length;i++){
          const block=site.slice(i,i+n)
          if(block.includes(null))continue
          const total=block.reduce((s,d)=>s+d.total,0)
          if(!total)continue
          const sample={total,block}
          pool.all.push(sample)
          ;(pool.local[id]??=[]).push(sample)
        }
      }
    }
    seasons.push(windows)
    offset+=length
  }
  w.weekly.daily={irregular,seasons,seed:(w.origin^0x7f592cd)>>>0}
  if(irregular)w.weekly.stats.closingHour=8
  Object.assign(w.weekly.stats,{campDays:0,noReturn:0,deliveryFallback:0,shortDays:0})
}

export function planWeek(w,r,trip){
  const cfg=w.weekly.daily
  const {span,production,fish,grossLand}=r
  const samples=cfg.seasons[w.quarter%4][span]
  const local=samples.local[r.i]
  const pool=local?.length?local:samples.all
  const sample=cfg.irregular && production>0 && !r.c.outside && pool.length?
    pool[Math.floor(rand(cfg)*pool.length)]:null
  if(cfg.irregular && production>0 && !r.c.outside && !sample)w.weekly.stats.deliveryFallback++
  const days=[]
  let amount=0,caught=0
  for(let i=0;i<span;i++){
    const scale=sample?production/sample.total:0
    const land=sample?sample.block[i].total*scale:production/span
    const harvest=cfg.irregular?trip.daily[i]:fish/span
    days.push({land,harvest,batches:sample?.block[i].batches??(cfg.irregular && !land?[]:null),scale})
    amount+=land
    caught+=harvest
  }
  if(Math.abs(amount-production)+Math.abs(caught-fish)>1e-7)throw Error('Weekly food budget changed')
  r.schedule={days,production,grossLand:(grossLand??production)/span}
  for(const p of r.band)p.hungerRisk=0
}

export function openDay(w,r,i){
  const {days,grossLand}=r.schedule
  const x=days[i]
  r.span=1
  r.production=x.land
  r.grossLand=grossLand
  r.fish=x.harvest
  r.arrival=x
  if(!r.c.outside){
    const s=w.weekly.stats
    s.campDays++
    if(!r.production && !r.fish)s.noReturn++
  }
}

// Feed from the available lots between successive deliveries. Keep any
// unmet demand until the next arrival that day, never until a future week.
export function distributeDay(r,order,take){
  const {batches,scale}=r.arrival
  const lots=r.c.lots
  let served=0
  function eat(until){
    const amount=Math.min(lots[0]+lots[1]+lots[2],Math.max(0,until*r.need-served))
    take(lots,order,amount)
    served+=amount
  }
  let fish=r.fish
  for(const [hour,f,d,p] of batches){
    // The survey day runs from 08:00 to 08:00. Fish trips return at 18:00.
    const t=elapsed(hour)/24
    if(fish && t>=10/24){eat(10/24);lots[0]+=fish;fish=0}
    eat(t)
    lots[0]+=f*scale
    lots[1]+=d*scale
    lots[2]+=p*scale
  }
  if(fish){eat(10/24);lots[0]+=fish}
  eat(1)
}
