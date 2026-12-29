import {fieldEnergy} from '../web/fieldDiet.mjs'

// A removal experiment, not an extra simulated population. Repeat the
// reference year's daily demand once on the same living plants. Unfilled
// claims expire daily. Carry only the rounding fraction of one field unit.
export function pressure(reference){
  if(reference.length!==366)throw Error('Missing reference year')
  const fractions=Array(15).fill(0)
  let removed=0,requested=0
  return (w,day)=>{
    if(day){
      const plots=Array.from({length:15},()=>[])
      for(const g of w.groves)if(g.available>0)plots[g.kind].push(g)
      for(const [k,list] of plots.entries()){
        const need=(reference[day].crops[k]-reference[day-1].crops[k])/2400
        if(!(need>=0))throw Error('Negative demand')
        requested+=need
        const unit=fieldEnergy(k)
        const units=need/unit+fractions[k]
        let remaining=Math.floor(units)
        fractions[k]=units-remaining
        const offset=(day*31+k*17)%Math.max(1,list.length)
        for(let i=0;i<list.length && remaining>=1;i++){
          const g=list[(i+offset)%list.length]
          const got=g.harvest(w,remaining)
          remaining-=got
          removed+=got*unit
        }
      }
    }
    return {removed,requested}
  }
}
