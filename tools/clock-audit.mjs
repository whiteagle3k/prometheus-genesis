// Private per-day trace. No effect on choices, random draws or schedules.
// Compare camp IDs present at the handoff only. Splits create new IDs.
export function observeClock(w){
  const at=w.time
  const {onScale,onDeath,onLocalBirth}=w
  const camps=[],deaths=[],births=[]
  const journeys=w.weekly.clock.arm==='V'?[]:undefined
  const returning=new Map()
  const start=w.people.length
  const pending=new Set(w.people.filter(p=>p.delivery).map(p=>p.id))
  const expecting=pending.size
  w.onScale=(r,flow)=>{
    onScale(r,flow)
    const day=(w.time-at)/24+r.schedule.days.indexOf(r.arrival)+1
    if(journeys){
      // A completed return sets retryAfter. A crew that missed its camp
      // does not deliver. Reconcile these passive observations to the
      // actual number of trips and delivered rations in the annual ledger.
      const today=Math.floor((at+8)/24)+day-1
      const prior=returning.get(r.i)
      if(prior?.due===today && r.c.retryAfter===today+1 && prior.load>0){
        const crew=r.adults.filter(p=>prior.crew.includes(p.id))
        journeys.push({id:r.i,day,kind:'delivery',rations:Math.min(prior.load,crew.length*5.64)})
      }
      const trip=w.weekly.relief.trips.find(t=>t.from===r.i)
      if(trip?.start===today)journeys.push({id:r.i,day,kind:'request'})
      if(trip?.returning)returning.set(r.i,trip)
      else returning.delete(r.i)
    }
    const landed=(r.production+r.fish)*2400
    const stock=(r.c.stock+r.c.preserved)*2400
    const opening=r.openingStock*2400
    const need=r.need*2400
    const loss=(r.spoiled+flow.drying+flow.excess)*2400
    const meals=(Math.min(r.need,Math.max(0,r.balance+r.need))+flow.paid)*2400
    const transfer=(r.balance-r.production-r.fish-r.openingStock+r.spoiled+r.need)*2400
    if(Math.abs(Math.max(0,opening+landed+transfer)-stock-loss-meals)>.001)
      throw Error('Inconsistent clock pantry')
    camps.push({day,id:r.i,people:r.band.length,landed,stock,opening,need,loss,meals,transfer,
      short:Math.max(0,-r.balance)*2400,x:r.c.x,z:r.c.z})
  }
  w.onDeath=(p,hunger)=>{
    onDeath(p,hunger)
    deaths.push({age:(w.time-p.born)/8760,hunger,day:(w.time-at)/24})
  }
  w.onLocalBirth=(m,child)=>{
    onLocalBirth(m,child)
    births.push({day:(w.time-at)/24,prior:pending.delete(m.id)})
  }
  return {start,expecting,camps,deaths,births,journeys}
}
