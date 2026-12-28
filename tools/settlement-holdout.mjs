// Feed the observed week-by-week plant deliveries in hourly year 3 to
// each allocation rule. Keep the end-of-fit map fixed, without refitting
// from the holdout. This tests feasible deliveries, not population fit.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {sites} from './archipelago.mjs'
import {fitField,harvestWeek,trackFieldBalance} from '../web/fieldDiet.mjs'
import {territory} from './territory.mjs'

const read=f=>JSON.parse(readFileSync(f))
const output=['seed,mode,days,requested,fulfilled,shortWeeks,movedSites,extraCamps']
const sums={}
for(const i of sites){
  const prefix=process.argv[2]+'/hourly/h'+i+'.'
  const source=read(prefix+'2'),end=read(prefix+'3')
  const history=[1,2].map(n=>read(prefix+n+'.days'))
  const sample=read(prefix+'3.days')
  assert.equal(sample.length,366)
  const patches=source.groves.map(g=>[g.x,g.z,g.kind]),plots=Array(15).fill(0)
  for(const [,,k] of patches)plots[k]++
  const camps=source.tribes
  const moved=camps.filter((c,i)=>c.x!==end.tribes[i]?.x || c.z!==end.tribes[i]?.z).length
  for(const mode of ['A','pooled','patches','land','B']){
    const field=fitField(history)
    trackFieldBalance(field)
    const catchment={area:source.region.area,plots,patches}
    const w={camps,region:source.region,setup:source.setup,social:{sites:source.sites.filter(s=>s.spring)},
      weekly:{catchment,field:{field,arm:'B',totals:{nut:0,root:0,plant:0,game:0}}}}
    if(mode!=='A')catchment.grounds=territory(w,mode)
    let t=0,requested=0,fulfilled=0,short=0
    for(w.quarter=0;w.quarter<4;w.quarter++)for(let week=0;week<13;week++){
      const span=week<12?7:[8,8,7,6][w.quarter]
      const rows=camps.map((c,i)=>{
        const request=(sample[t+span].camps[i][3]-sample[t].camps[i][3])/2400
        assert.ok(request>=0)
        return {c,i,request,span,game:0}
      })
      harvestWeek(w,rows,week)
      if(rows.some(r=>r.request>r.plants+1e-6))short++
      for(const row of rows){
        assert.ok(row.plants>=0 && row.plants<=row.request+1e-6)
        requested+=row.request
        fulfilled+=row.plants
      }
      t+=span
    }
    assert.equal(t,365)
    output.push([source.origin,mode,t,requested,fulfilled,short,moved,end.tribes.length-camps.length].join(','))
    const s=sums[mode]??={requested:0,fulfilled:0,short:0}
    s.requested+=requested
    s.fulfilled+=fulfilled
    s.short+=short
  }
}
for(const [mode,s] of Object.entries(sums))console.log(mode,s.fulfilled/s.requested,s.short)
writeFileSync(new URL('../docs/river-food/settlement-holdout.csv',import.meta.url),output.join('\n')+'\n')
