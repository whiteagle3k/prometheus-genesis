// Passive replay of the held-out year. Record conditions on each victim's
// greatest risk increment in the week of the mortality draw, not the last
// day of that week (by then food may already have arrived).
import {linkDistance} from '../web/frontier.mjs'
import {age} from '../web/weeklyFamilies.mjs'

export function fieldLoss(w,details){
  const events=[],ledger=new Map(),risk=new Map(),offset=w.time
  const {onScale,onRation,onHungerLoss}=w
  const day=r=>(w.time-offset)/24+r.schedule.days.indexOf(r.arrival)+1
  w.onRation=(p,r,gap,start)=>{
    onRation(p,r,gap,start)
    const increment=Math.max(0,Math.min(0,p.reserveDays)**2-Math.min(0,start)**2)
    if(!increment)return
    const old=risk.get(p.id)
    if(!old || old.at!==w.time || old.increment<increment)
      risk.set(p.id,{at:w.time,day:day(r),i:r.i,increment,debt:-p.reserveDays,
        feeding:details?r.family.find(x=>x.p===p):null})
  }
  w.onScale=(r,flow)=>{
    onScale(r,flow)
    const d=day(r)
    if(!ledger.has(d))ledger.set(d,[])
    ledger.get(d).push({i:r.i,x:r.c.x,z:r.c.z,need:r.need,people:r.band.length,
      food:r.c.stock+r.c.preserved,delivered:r.production+r.fish,deficit:Math.max(0,-r.balance)})
  }
  w.onHungerLoss=p=>{
    onHungerLoss(p)
    const ref=risk.get(p.id)
    if(!ref || ref.at>=w.time || w.time-ref.at>8*24)throw Error('Missing mortality exposure')
    const camps=ledger.get(ref.day)
    const local=camps.find(r=>r.i===ref.i)
    const other=camps.filter(r=>r.i!==ref.i)
    const near=other.filter(r=>linkDistance(w,r,local)<=20)
    const days=rows=>rows.reduce((s,r)=>s+r.food,0)/local.need
    const excess=near.reduce((s,r)=>s+Math.max(0,r.food-7*r.need),0)
    if(details){
      const f=ref.feeding
      const week=[]
      for(let d=Math.max(1,ref.day-6);d<=ref.day;d++){
        const c=ledger.get(d).find(b=>b.i===ref.i)
        if(c)week.push(c)
      }
      const sum=k=>week.reduce((s,x)=>s+x[k],0)
      details.push({camp:ref.i,day:ref.day,days:week.length,personDays:sum('people'),
        landed:sum('delivered')*2400,need:sum('need')*2400,unmet:sum('deficit')*2400,
        stock:local.food*2400,short:local.deficit>1e-8,spare:excess>=local.need,
        milkOnly:f.a<.5,milkMissing:f.a<.5 && f.milk<f.base-1e-6})
    }
    events.push({day:ref.day,infant:age(w,p)<.5,people:local.people,debt:ref.debt,
      absent:local.delivered<1e-8,short:local.deficit>1e-8,stock:local.food>1e-8,
      elsewhere:days(other)>=1,near:days(near)>=1,spare:excess>=local.need})
  }
  return events
}
