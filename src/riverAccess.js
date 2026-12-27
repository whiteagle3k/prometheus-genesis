// Access experiment. Distances are route proxies in km, not grid radii.
// Movement and food parameters are documented in docs/river-food.
import {clearPath,dist,rand,returnSteps} from './island.js'
import {DAY,month,season,yearHours} from './species.js'

export const riverAccess=()=>({moved:0,returned:0,searches:0,switches:0,dried:0,smoked:0})
export const walkKm=(w,r,c)=>Math.max(dist(r,c),returnSteps(r,c))*w.region.km

// Leave the sedentary majority in place. Exchange happens before spawning.
// Simultaneous departures cannot donate the arrivals a second time.
export function riverMovement(w){
  const m=month(w.time,w)
  if(![1,4,5,11].includes(m))return
  const returning=m===1||m===5, gray=m===4||m===5
  const pools=w.fish.filter(r=>!!r.grayling===gray)
  const space=new Map(pools.map(r=>[r,r.capacity-r.available]))
  const moves=[]
  for(const r of pools){
    const clock={seed:(w.origin^Math.imul(w.time/DAY,0x9e3779b1)^Math.imul(r.uid,0xc2b2ae35))>>>0}
    const book=(to,n)=>{
      const count=Math.min(n,space.get(to)??0)
      if(!count)return
      space.set(to,space.get(to)-count)
      moves.push({from:r,to,count})
    }
    if(returning){
      let left=r.available
      for(const {id,count,stock} of r.visitors??[]){
        const to=pools.find(t=>t.uid===id && t.river===r.river)
        const n=Math.min(left,count,Math.floor(count*.8*r.available/stock+rand(clock)))
        book(to,n)
        left-=n
      }
      delete r.visitors
      continue
    }
    if(r.available<2)continue
    const sites=pools.filter(t=>t!==r&&t.river===r.river&&space.get(t)>0)
      .map(t=>({t,km:dist(r,t)*w.region.km})).filter(s=>s.km<=(gray?12:7))
      .sort((a,b)=>a.km-b.km)
    if(!sites.length)continue
    const {t,km}=sites[rand(clock)<.75?0:Math.min(1,sites.length-1)]
    const fraction=gray?.35*Math.exp(-km/3.5):.18*Math.exp(-km/1.5)
    book(t,Math.floor(r.available*fraction+rand(clock)))
  }
  for(const {from,count} of moves)from.take(count)
  for(const {to,count} of moves)to.replenish(count)
  for(const {from,to,count} of moves){
    w.riverAccess[returning?'returned':'moved']+=count
    if(!returning)(to.visitors??=[]).push({id:from.uid,count,stock:to.available})
  }
}

export function recordBank(w,p,r){
  const book=p.banks??={}
  const density=r.available/(r.referenceCapacity??r.capacity)
  book[r.uid]={at:w.time,density}
  if(p.lastBank!=null && p.lastBank!==r.uid)w.riverAccess.switches++
  p.lastBank=r.uid
  p.bankTrail=null
}

// A scout can follow the watercourse to a new bank. No remote abundance
// lookup. Returnees bring dated observations, including empty sites.
export function bankChoice(w,p,c,options,visible){
  const home=dist(p,c)*w.region.km<.25
  const seen=c.bankReports??={}
  if(home)for(const [id,n] of Object.entries(p.banks??{}))
    if(!seen[id] || seen[id].at<n.at)seen[id]=n
  const trip=p.bankTrail
  if(trip && (trip.until<w.time||trip.camp!==p.tribe))p.bankTrail=null
  if(!p.bankTrail && (!home || c.food>c.size*1.5 || w.time%24>13 || p.energy<35))return
  if(p.trek||p.returning||p.expedition||p.thirst>70||p.stamina<25||p.hunger>85)return
  const current=options.find(o=>o[0]==='fish'&&!o[3].marine)
  if(current && current[3].available>.18*(current[3].referenceCapacity??current[3].capacity)){
    p.bankTrail=null
    return
  }
  if(!p.bankTrail){
    const others=w.people.filter(a=>a.tribe===p.tribe&&!a.died&&a!==p&&a.bankTrail?.until>=w.time)
    if(others.length>=2)return
    let best,value=0
    for(const r of w.fish){
      const straight=dist(c,r)*w.region.km
      if(straight<.5||straight>7||others.some(a=>a.bankTrail.uid===r.uid))continue
      const km=walkKm(w,r,c)
      if(km>7)continue
      const memory=seen[r.uid]
      const fresh=memory && w.time-memory.at<14*DAY
      if(fresh && memory.density<.12)continue
      const story=w.campNetwork && !fresh && memory && w.time-memory.at<2*yearHours(w) &&
        season({time:memory.at,yearDays:w.yearDays})===season(w)
      const score=(fresh ? memory.density : story ? .16+.5*memory.density : .32)/(1+2*km/3.5)
      if(score>value){best=r;value=score}
    }
    if(!best)return
    if(w.campNetwork && seen[best.uid] && w.time-seen[best.uid].at>=14*DAY &&
       w.time-seen[best.uid].at<2*yearHours(w) &&
       season({time:seen[best.uid].at,yearDays:w.yearDays})===season(w))w.campNetwork.recalls++
    p.bankTrail={uid:best.uid,camp:p.tribe,until:w.time+6}
    w.riverAccess.searches++
  }
  const r=w.fish.find(t=>t.uid===p.bankTrail.uid)
  if(!r){p.bankTrail=null;return}
  if(dist(r,p)<visible&&clearPath(p,r)){
    if(!r.available){recordBank(w,p,r);p.returning=true;return}
    if(current?.[3]===r)current[1]=Math.max(current[1],1.45)
    return
  }
  options.push(['explore',1.25,'Checking another stretch of river',{x:r.x,z:r.z,bank:true}])
}
