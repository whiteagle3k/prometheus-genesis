import {readFileSync} from 'node:fs'
import {inside} from '../web/weeklyFamilies.mjs'

// Preserve the resolution of the projection. No sub-week action reconstruction.
export function weeklyAudit(w,file){
  const histories=new Map(), deaths=[]
  let lastHourly
  const n=x=>Math.round(x*100)/100
  w.onRation=(p,r,gap,start)=>{
    const history=histories.get(p.id)??[]
    const end=w.time-8+r.span*24
    while(history.length && history[0].end<=end-720)history.shift()
    history.push({end,span:r.span,camp:r.i,outside:+!!r.c.outside,goal:p.agent.goal,
      people:r.band.length,demand:n(r.need*r.span),production:n(r.production),
      fish:n(r.fish),balance:n(r.balance),gap:n(gap),initial:n(start),remaining:n(p.reserveDays),
      risk:+p.hungerRisk.toFixed(6)})
    histories.set(p.id,history)
  }
  w.onHungerLoss=p=>{
    const hour=w.time-8,history=histories.get(p.id)
    const first=history[0].end-history[0].span*24
    const cut=Math.max(p.born-8,hour-720)
    const bridge=[]
    if(first>cut && first===w.weekly.start-8){
      lastHourly??=JSON.parse(readFileSync(file+'.ring'))
      for(const row of lastHourly[p.id]??[])if(row[0]>cut)
        bridge.push([row[0],row[1],row[7],row[8],row[13]])
    }
    deaths.push({id:p.id,hour,inside:inside(w,p),cut,bridge,history:history.slice()})
    histories.delete(p.id)
  }
  return deaths
}
