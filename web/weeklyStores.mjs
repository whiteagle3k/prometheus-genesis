import {transferMix} from './fieldDiet.mjs'
import {distributeDay} from './dailyFood.mjs'
// Three disjoint pools in rations. Preserve the seasonal interface used
// by the council, including its limit on what households can carry.
export function foodClasses(s){
  const dry=(s[6]??0)+(s[7]??0)+(s[8]??0)
  const durable=(s[3]??0)+(s[4]??0)+(s[5]??0)
  const fresh=s[0]+s[1]+s[2]-dry-durable
  if(Math.min(fresh,dry,durable)<0)throw Error('Nested food totals do not reconcile')
  return [fresh,dry,durable]
}

const sum=a=>a[0]+a[1]+a[2]
const blank=()=>[0,0,0]
const days=[92,92,91,90]
export function fitStores(history){
  if(history.length!==366 || history.some((d,i)=>d.day!==i || !d.inventory))
    throw Error('Missing hourly inventory')
  let start=0
  return days.map(n=>{
    const a=history[start].inventory,b=history[start+n].inventory
    const diff=k=>b[k].map((x,i)=>x-a[k][i])
    const risk=diff('risk'),lost=diff('loss'),incoming=diff('landed')
    // Unobserved classes fall back to the hourly scenario half-lives.
    const rates=risk.map((x,i)=>x?lost[i]/x:1-2**(-1/[3,35,18][i]))
    if(rates.some(r=>!(r>=0 && r<=1)) || incoming.some(x=>x<0))throw Error('Bad exposure')
    const mix=incoming.map(x=>x/(sum(incoming)||1))
    if(!sum(incoming))mix[0]=1
    const levels=[]
    for(const d of history.slice(start+1,start+n+1))for(const c of d.camps)
      if(c[0])levels.push((c[1]+c[2])/(2400*c[0]))
    levels.sort((a,b)=>a-b)
    start+=n
    return {rates,mix,capacity:levels[Math.floor(.95*levels.length)]??0,
      order:[0,1,2].sort((a,b)=>rates[b]-rates[a])}
  })
}

export function startStores(w,world,history){
  if(!w.weekly.scale?.storage || w.weekly.stores)throw Error('Invalid inventory study')
  w.weekly.stores=fitStores(history)
  for(const [i,t] of world.tribes.entries()){
    const c=w.camps[i]
    const stocks=[t.diet.stock,...world.region.caches.filter(a=>
      a.owner===t.id && a.x===t.x && a.z===t.z).map(a=>a.stock)]
    const lots=blank()
    for(const s of stocks)foodClasses(s).forEach((v,j)=>lots[j]+=v/2400)
    if(Math.abs(sum(lots)-c.store*92)>1e-6)throw Error('Opening inventory changed')
    c.lots=lots
    c.store=(lots[0]+lots[2])/92
    c.dried=lots[1]/92
  }
}

export function carryLots(c,d,fraction,whole){
  if(!c.lots)return
  if(d)d.lots??=blank()
  transferMix(c,d,fraction)
  for(let i=0;i<3;i++){
    if(d)d.lots[i]+=c.lots[i]*fraction
    c.lots[i]*=whole?0:d?1-fraction:fraction
  }
}

function take(lots,order,amount){
  for(const i of order){
    const part=Math.min(lots[i],amount)
    lots[i]-=part
    amount-=part
    if(amount<=0)break
  }
}

// Spread already landed food over the week. Eat the fastest-spoiling
// portions first, then process a limited fresh surplus before each night.
export function ageStores(w,r){
  const q=w.quarter%4
  const {mix,rates,order,capacity}=w.weekly.stores[q]
  const fitted=w.weekly.provision?.stores
  const dailyRates=fitted?r.decay:rates
  const drawOrder=fitted?[0,1,2].sort((a,b)=>dailyRates[b]-dailyRates[a]):order
  const {c,span,production,fish,need}=r
  const lots=c.lots??=blank()
  if(Math.abs(sum(lots)-c.stock-c.preserved)>1e-6)throw Error('Camp transfer mismatch')
  const lost=blank(), landed=mix.map(x=>x*production/span)
  landed[0]+=fish/span
  let drying=0
  const rack=Math.min(1,r.adults.length)*2
  for(let day=0;day<span;day++){
    if(r.arrival?.batches)distributeDay(r,drawOrder,take)
    else{
      for(let i=0;i<3;i++)lots[i]+=landed[i]
      take(lots,drawOrder,need)
    }
    const batch=Math.min(lots[0],rack,Math.max(0,sum(lots)-2*need))
    lots[0]-=batch
    lots[1]+=.9*batch
    drying+=.1*batch
    for(let i=0;i<3;i++){
      const n=lots[i]*dailyRates[i]
      lots[i]-=n
      lost[i]+=n
    }
  }
  // An autumn cache can remain in winter. Avoid discarding its contents
  // on the first cold day just because the typical winter level is lower.
  const ceiling=fitted?180+fitted.protectedLimit*r.band.length:Math.max(w.weekly.calibration.carryDays,capacity,
    q===3?w.weekly.stores[2].capacity:0)*r.band.length
  r.inventory={lost,drying,ceiling,order:drawOrder}
  return sum(lost)+drying
}

// Net late transfers have no type record. Treat net incoming parcels as
// fresh. Transfers out, refilling reserves and overflow all draw from lots.
export function closeStores(r,surplus){
  const {c,inventory:{ceiling,order}}=r
  const keep=Math.min(surplus,ceiling)
  const diff=keep-sum(c.lots)
  if(diff>0)c.lots[0]+=diff
  else take(c.lots,order,-diff)
  c.stock=c.lots[0]+c.lots[2]
  c.preserved=c.lots[1]
  return surplus-keep
}
